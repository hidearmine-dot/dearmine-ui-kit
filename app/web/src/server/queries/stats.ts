import { and, eq, gte, isNotNull, isNull, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { courses, focusSessions, lessonProgress, lessons, resources } from "@/db/schema";
import { vnDay, vnDayStart, vnMonthStart, VN_TIME_ZONE, weekdayShort } from "@/lib/dates";
import { computeBadges, lastDays, minutesByDay, type Badge, type DayMinutes } from "@/lib/stats-rules";
import { countStreak, longestStreak } from "@/lib/streak";
import { getMyBreathRoundsTotal } from "@/server/queries/healing";
import { LEARNABLE_LESSON } from "./learnable";

// Hàm ĐỌC số liệu học tập của MỘT người (docs/database-schema.md "Công thức tính"). Mọi hàm nhận `userId` của phiên.
// Giờ học = tổng `lessons.minutes` của các bài đã xong; phiên tập trung chỉ tính vào chuỗi ngày, không tính vào giờ học.

/** Ngày giờ Việt Nam của một cột thời gian, dạng "YYYY-MM-DD". */
const vnDayOf = (col: typeof lessonProgress.completedAt | typeof focusSessions.endedAt) =>
  sql<string>`to_char(${col} at time zone ${VN_TIME_ZONE}::text, 'YYYY-MM-DD')`;

/**
 * Mọi ngày (giờ VN) tôi xong ≥ 1 bài hoặc xong ≥ 1 phiên tập trung.
 * Bọc `cache()`: trong một lần dựng trang, chuỗi ngày ở cụm trên, vòng tuần ở trang chủ và số liệu "Của tôi" dùng chung một lần đọc.
 * Kết quả dùng chung nên chỉ đọc, không sửa.
 */
export const getActiveDays = cache(async (userId: string): Promise<ReadonlySet<string>> => {
  const [lessonDays, focusDays] = await Promise.all([
    db.selectDistinct({ day: vnDayOf(lessonProgress.completedAt) }).from(lessonProgress).where(eq(lessonProgress.userId, userId)),
    db
      .selectDistinct({ day: vnDayOf(focusSessions.endedAt) })
      .from(focusSessions)
      .where(and(eq(focusSessions.userId, userId), eq(focusSessions.kind, "focus"))),
  ]);
  return new Set([...lessonDays, ...focusDays].map((r) => r.day));
});

/** Chuỗi ngày hiện tại (cụm trên phải). */
export async function getStreak(userId: string): Promise<number> {
  return countStreak(await getActiveDays(userId), vnDay());
}

/** Từng bài tôi đã xong kể từ `from`: mốc xong + số phút của bài. */
async function studyRowsSince(userId: string, from: Date): Promise<{ at: Date; minutes: number }[]> {
  return db
    .select({ at: lessonProgress.completedAt, minutes: lessons.minutes })
    .from(lessonProgress)
    .innerJoin(lessons, eq(lessons.id, lessonProgress.lessonId))
    .where(and(eq(lessonProgress.userId, userId), gte(lessonProgress.completedAt, from)));
}

/**
 * Khoá đã xong theo từng người: khoá đã xuất bản, chưa xoá, có bài, và người đó xong đủ số bài.
 * `userId` → chỉ tính cho người đó. Trả một truy vấn con (gọi `.as(...)` để nối).
 */
export function coursesDoneByUser(userId?: string) {
  const lessonCounts = db
    .select({ courseId: lessons.courseId, total: sql<number>`count(*)::int`.as("total") })
    .from(lessons)
    .innerJoin(courses, and(eq(courses.id, lessons.courseId), eq(courses.status, "published"), isNull(courses.deletedAt)))
    .where(LEARNABLE_LESSON)
    .groupBy(lessons.courseId)
    .as("lesson_counts");
  const doneLessons = db
    .select({ userId: lessonProgress.userId, courseId: lessonProgress.courseId, done: sql<number>`count(*)::int`.as("done") })
    .from(lessonProgress)
    .innerJoin(lessons, eq(lessons.id, lessonProgress.lessonId))
    .where(and(userId ? eq(lessonProgress.userId, userId) : undefined, LEARNABLE_LESSON))
    .groupBy(lessonProgress.userId, lessonProgress.courseId)
    .as("done_lessons");
  return db
    .select({ userId: doneLessons.userId, coursesDone: sql<number>`count(*)::int`.as("courses_done") })
    .from(doneLessons)
    .innerJoin(lessonCounts, and(eq(lessonCounts.courseId, doneLessons.courseId), gte(doneLessons.done, lessonCounts.total)))
    .groupBy(doneLessons.userId);
}

export async function countCoursesDone(userId: string): Promise<number> {
  const [row] = await coursesDoneByUser(userId);
  return row?.coursesDone ?? 0;
}

/** Điểm bài tập trung bình (các `quiz_score` khác rỗng của tôi), làm tròn; chưa làm bài nào → null. */
async function averageQuizScore(userId: string): Promise<number | null> {
  const [row] = await db
    .select({ avg: sql<string | null>`avg(${lessonProgress.quizScore})` })
    .from(lessonProgress)
    .where(and(eq(lessonProgress.userId, userId), isNotNull(lessonProgress.quizScore)));
  return row?.avg == null ? null : Math.round(Number(row.avg));
}

/** Học liệu tôi đã đăng (chưa xoá) — cho huy hiệu "Người chia sẻ". */
async function countSharedResources(userId: string): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(resources)
    .where(and(eq(resources.createdBy, userId), isNull(resources.deletedAt)));
  return row?.n ?? 0;
}

export type MyStats = {
  week: DayMinutes[];
  todayMinutes: number;
  monthMinutes: number;
  coursesDone: number;
  streak: number;
  avgQuizScore: number | null;
  badges: Badge[];
};

/**
 * Số liệu "Của tôi" trên màn Xếp hạng. `userId` phải là người của phiên: vòng thở (huy hiệu "Tĩnh tâm") lấy qua
 * `getMyBreathRoundsTotal` của `queries/healing.ts`, hàm tự đọc người của phiên và chỉ đụng `healing_logs` của họ.
 */
export async function getMyStats(userId: string, now: Date = new Date()): Promise<MyStats> {
  const today = vnDay(now);
  const days = lastDays(today);
  const monthStart = vnMonthStart(now);
  const weekStart = vnDayStart(days[0]);
  const since = weekStart < monthStart ? weekStart : monthStart;

  const [rows, activeDays, coursesDone, avgQuizScore, sharedResources, breathRounds] = await Promise.all([
    studyRowsSince(userId, since),
    getActiveDays(userId),
    countCoursesDone(userId),
    averageQuizScore(userId),
    countSharedResources(userId),
    getMyBreathRoundsTotal(),
  ]);

  const week = minutesByDay(rows, days);
  const monthMinutes = rows.filter((r) => r.at >= monthStart).reduce((s, r) => s + r.minutes, 0);
  return {
    week,
    todayMinutes: week[week.length - 1].minutes,
    monthMinutes,
    coursesDone,
    streak: countStreak(activeDays, today),
    avgQuizScore,
    badges: computeBadges({ coursesDone, bestStreak: longestStreak(activeDays), sharedResources, breathRounds, monthMinutes }),
  };
}

/** 7 ngày gần nhất cho vòng tuần ở trang chủ: ngày nào có học (bài hoặc phiên tập trung), ngày nào là hôm nay. */
export async function getWeekRing(userId: string, now: Date = new Date()): Promise<{ day: string; label: string; hit: boolean; today: boolean }[]> {
  const today = vnDay(now);
  const active = await getActiveDays(userId);
  return lastDays(today).map((day) => ({ day, label: weekdayShort(day), hit: active.has(day), today: day === today }));
}
