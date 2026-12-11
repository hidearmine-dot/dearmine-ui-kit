import { eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { departments, lessonProgress, lessons, users } from "@/db/schema";
import type { CurrentUser } from "@/lib/auth";
import { vnMonthStart } from "@/lib/dates";
import { buildLeaderboard, displayName, type RankEntry } from "@/lib/stats-rules";
import { coursesDoneByUser } from "./stats";

// Bảng xếp hạng tháng (docs/database-schema.md "Xếp hạng tháng"): giờ học tháng hiện tại (giờ VN) giảm dần,
// rồi số khoá đã xong giảm dần; chỉ người `active`. Không đọc gì từ dữ liệu tịnh tâm.

/**
 * Một dòng gửi xuống giao diện: KHÔNG có id người dùng (khoá React, kể cả của Server Component, nằm trong dữ liệu RSC
 * gửi về trình duyệt). `key` chỉ để React phân biệt dòng; `isMe` thay cho so id.
 */
export type LeaderRow = Omit<RankEntry, "userId"> & { key: string; isMe: boolean; rank: number | null };

export type Leaderboard = {
  top: (LeaderRow & { rank: number })[];
  /** dòng "Bạn" khi tôi ngoài top 10; `rank` rỗng = tháng này tôi chưa có giờ học */
  me: LeaderRow | null;
  /** hạng của tôi trong tháng (kể cả khi nằm trong top 10); null = chưa có giờ học */
  myRank: number | null;
};

function toRow<T extends RankEntry & { rank: number | null }>({ userId, ...r }: T, meId: string, key: string): Omit<T, "userId"> & { key: string; isMe: boolean } {
  return { ...r, key, isMe: userId === meId };
}

export async function getMonthlyLeaderboard(user: CurrentUser, now: Date = new Date()): Promise<Leaderboard> {
  const monthStart = vnMonthStart(now);
  const monthMinutes = db
    .select({ userId: lessonProgress.userId, minutes: sql<number>`sum(${lessons.minutes})::int`.as("minutes") })
    .from(lessonProgress)
    .innerJoin(lessons, eq(lessons.id, lessonProgress.lessonId))
    .where(gte(lessonProgress.completedAt, monthStart))
    .groupBy(lessonProgress.userId)
    .as("month_minutes");
  const done = coursesDoneByUser().as("done_courses");

  const rows = await db
    .select({
      userId: users.id,
      name: users.name,
      email: users.email,
      department: departments.name,
      minutes: sql<number>`coalesce(${monthMinutes.minutes}, 0)::int`,
      coursesDone: sql<number>`coalesce(${done.coursesDone}, 0)::int`,
    })
    .from(users)
    .leftJoin(monthMinutes, eq(monthMinutes.userId, users.id))
    .leftJoin(done, eq(done.userId, users.id))
    .leftJoin(departments, eq(departments.id, users.departmentId))
    .where(eq(users.status, "active"));

  const entries: RankEntry[] = rows.map((r) => ({
    userId: r.userId,
    name: displayName(r.name, r.email),
    department: r.department,
    minutes: r.minutes,
    coursesDone: r.coursesDone,
  }));
  const meEntry = entries.find((e) => e.userId === user.id) ?? {
    userId: user.id,
    name: displayName(user.name, user.email),
    department: null,
    minutes: 0,
    coursesDone: 0,
  };
  const board = buildLeaderboard(entries, meEntry);
  const myRank = board.top.find((r) => r.userId === user.id)?.rank ?? board.me?.rank ?? null;
  return {
    top: board.top.map((r) => toRow(r, user.id, `hang-${r.rank}`)),
    me: board.me ? toRow(board.me, user.id, "ban") : null,
    myRank,
  };
}
