import { and, asc, desc, eq, gte, inArray, isNotNull, isNull, lte, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { courseAssignments, courses, focusSessions, lessonProgress, lessons, tasks } from "@/db/schema";
import type { CurrentUser } from "@/lib/auth";
import { vnDay, vnDayStart } from "@/lib/dates";
import { dueTag } from "@/lib/task-board";
import { getCourseForUser } from "./courses";
import { LEARNABLE_LESSON } from "./learnable";
import { VISIBLE_TASK } from "./work";

// Hàm ĐỌC cho trang chủ (Không gian): "Học tiếp", "Việc hôm nay", số phiên tập trung hôm nay. Mọi truy vấn lọc theo người của phiên.

export type ResumeTarget = {
  /** resume = khoá đang học dở gần nhất; required = gợi ý khoá được giao; newest = gợi ý khoá mới nhất */
  kind: "resume" | "required" | "newest";
  course: { slug: string; title: string; coverHue: number; percent: number; lessonCount: number };
  lesson: { id: string; title: string; minutes: number; number: number };
};

/** Id các khoá được giao cho tôi (cả công ty, phòng ban của tôi, hoặc riêng tôi). */
async function assignedCourseIds(user: CurrentUser): Promise<Set<string>> {
  const a = courseAssignments;
  const mine = [eq(a.scope, "all"), eq(a.userId, user.id)];
  if (user.departmentId) mine.push(eq(a.departmentId, user.departmentId));
  const rows = await db.selectDistinct({ courseId: a.courseId }).from(a).where(or(...mine));
  return new Set(rows.map((r) => r.courseId));
}

/**
 * "Học tiếp": bài chưa xong đầu tiên của khoá tôi học gần nhất (khoá đã xong hết thì xét khoá gần nhất kế đó).
 * Chưa học dở khoá nào → gợi ý khoá được giao chưa xong, không có thì khoá mới nhất chưa xong. Không còn gì → null.
 */
export async function getResumeTarget(user: CurrentUser): Promise<ResumeTarget | null> {
  const lastDone = sql`max(${lessonProgress.completedAt})`;
  const [rows, assigned] = await Promise.all([
    db
      .select({
        id: courses.id,
        slug: courses.slug,
        total: sql<number>`count(${lessons.id})::int`,
        done: sql<number>`count(${lessonProgress.lessonId})::int`,
      })
      .from(courses)
      .innerJoin(lessons, and(eq(lessons.courseId, courses.id), LEARNABLE_LESSON))
      .leftJoin(lessonProgress, and(eq(lessonProgress.lessonId, lessons.id), eq(lessonProgress.userId, user.id)))
      .where(and(eq(courses.status, "published"), isNull(courses.deletedAt)))
      .groupBy(courses.id)
      .orderBy(sql`${lastDone} desc nulls last`, desc(courses.publishedAt), asc(courses.title)),
    assignedCourseIds(user),
  ]);

  // Hàng đã xếp: khoá có bài xong gần nhất lên đầu, khoá chưa đụng tới xếp sau theo ngày đăng mới nhất.
  const unfinished = rows.filter((r) => r.done < r.total);
  const started = unfinished[0] && unfinished[0].done > 0 ? unfinished[0] : null;
  const required = unfinished.find((r) => assigned.has(r.id));
  const row = started ?? required ?? unfinished[0];
  if (!row) return null;
  const kind: ResumeTarget["kind"] = started ? "resume" : required ? "required" : "newest";

  const course = await getCourseForUser(row.slug, user);
  const lesson = course?.resume;
  if (!course || !lesson) return null;
  return {
    kind,
    course: { slug: course.slug, title: course.title, coverHue: course.coverHue, percent: course.percent, lessonCount: course.lessonCount },
    lesson: { id: lesson.id, title: lesson.title, minutes: lesson.minutes, number: course.lessons.findIndex((l) => l.id === lesson.id) + 1 },
  };
}

export type TodayTask = { id: string; title: string; due: string; overdue: boolean };

export const TODAY_TASK_LIMIT = 3;

/**
 * "Việc hôm nay": việc Cần học / Đang học có hạn hôm nay hoặc đã quá hạn (giờ VN), tối đa 3, hạn sớm nhất trước.
 * Như Bảng việc: việc gắn khoá đang nháp / đã xoá không hiện (VISIBLE_TASK).
 */
export async function getTodayTasks(user: CurrentUser, now: Date = new Date()): Promise<TodayTask[]> {
  const today = vnDay(now);
  const rows = await db
    .select({ id: tasks.id, title: tasks.title, col: tasks.col, dueDate: tasks.dueDate })
    .from(tasks)
    .where(and(eq(tasks.userId, user.id), inArray(tasks.col, ["todo", "doing"]), isNotNull(tasks.dueDate), lte(tasks.dueDate, today), VISIBLE_TASK))
    .orderBy(asc(tasks.dueDate), desc(tasks.col), asc(tasks.sort), asc(tasks.id))
    .limit(TODAY_TASK_LIMIT);
  return rows.map((t) => ({
    id: t.id,
    title: t.title,
    due: dueTag(t.dueDate, t.col, today)?.text ?? "",
    overdue: t.dueDate !== null && t.dueDate < today,
  }));
}

/** Số phiên tập trung tôi đã xong hôm nay (giờ VN). */
export async function countFocusToday(userId: string, now: Date = new Date()): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(focusSessions)
    .where(and(eq(focusSessions.userId, userId), eq(focusSessions.kind, "focus"), gte(focusSessions.endedAt, vnDayStart(vnDay(now)))));
  return row?.n ?? 0;
}
