import { and, asc, count, desc, eq, isNull, sql } from "drizzle-orm";
import { db, type DbOrTx } from "@/db";
import { courseAssignments, courses, departments, lessonProgress, lessons, tasks, users } from "@/db/schema";
import { latestReminder, type AssignScope } from "@/lib/assignment-rules";
import { progressPercent } from "@/lib/course-progress";
import { LEARNABLE_LESSON } from "./learnable";

// Hàm ĐỌC cho giao khoá và theo dõi tiến độ. CHỈ gọi sau requireAdmin(): có tên, email, tiến độ của mọi người.
// Không đụng dữ liệu tịnh tâm, ghi chú, việc riêng của ai.

export type Assignee = {
  userId: string;
  name: string;
  email: string;
  departmentId: string | null;
  departmentName: string | null;
  /** số bài đã xong trong khoá */
  done: number;
  /** hạn gần nhất trong các lần giao áp dụng cho người này */
  dueDate: string | null;
};

/**
 * Người đang hoạt động được giao một khoá: giao cả công ty, giao phòng ban của họ, hoặc giao riêng họ
 * (docs/database-schema.md "Khoá được giao cho tôi"). Dùng cho bảng tiến độ và "Nhắc người chưa học".
 */
export async function listAssignees(courseId: string, executor: DbOrTx = db): Promise<Assignee[]> {
  const a = courseAssignments;
  const applies = sql`${a.courseId} = ${courseId} and (${a.scope} = 'all' or ${a.userId} = ${users.id} or ${a.departmentId} = ${users.departmentId})`;
  // Có nối bảng nên Drizzle ghi đủ tên bảng trước cột — truy vấn con so với users.id mới đúng.
  return executor
    .select({
      userId: users.id,
      name: users.name,
      email: users.email,
      departmentId: users.departmentId,
      departmentName: departments.name,
      done: sql<number>`(select count(*) from ${lessonProgress} inner join ${lessons} on ${lessons.id} = ${lessonProgress.lessonId}
        where ${lessonProgress.courseId} = ${courseId} and ${lessonProgress.userId} = ${users.id} and ${LEARNABLE_LESSON})::int`,
      dueDate: sql<string | null>`(select min(${a.dueDate})::text from ${a} where ${applies})`,
    })
    .from(users)
    .leftJoin(departments, eq(departments.id, users.departmentId))
    .where(and(eq(users.status, "active"), sql`exists (select 1 from ${a} where ${applies})`))
    .orderBy(asc(users.name), asc(users.email));
}

export type AssignmentRow = {
  id: string;
  scope: AssignScope;
  departmentId: string | null;
  userId: string | null;
  /** "Cả công ty", tên phòng ban, hoặc tên người */
  target: string;
  dueDate: string | null;
  lastRemindedAt: Date | null;
  /** số người đã nhận việc từ lần giao này */
  taskCount: number;
};

/** Các lần giao của một khoá, mới nhất trước. */
export async function listAssignments(courseId: string, executor: DbOrTx = db): Promise<AssignmentRow[]> {
  const a = courseAssignments;
  const rows = await executor
    .select({
      id: a.id,
      scope: a.scope,
      departmentId: a.departmentId,
      userId: a.userId,
      departmentName: departments.name,
      userName: users.name,
      userEmail: users.email,
      dueDate: a.dueDate,
      lastRemindedAt: a.lastRemindedAt,
      taskCount: count(tasks.id),
    })
    .from(a)
    .leftJoin(departments, eq(departments.id, a.departmentId))
    .leftJoin(users, eq(users.id, a.userId))
    .leftJoin(tasks, eq(tasks.assignmentId, a.id))
    .where(eq(a.courseId, courseId))
    .groupBy(a.id, departments.name, users.name, users.email)
    .orderBy(desc(a.createdAt));
  return rows.map(({ departmentName, userName, userEmail, ...r }) => ({
    ...r,
    target: r.scope === "all" ? "Cả công ty" : r.scope === "department" ? (departmentName ?? "Phòng ban") : userName || userEmail || "Một người",
  }));
}

export type ProgressCourseOption = { id: string; title: string; status: "draft" | "published"; assignmentCount: number };

/** Khoá để chọn ở /admin/progress: khoá đã giao lên đầu, rồi theo tên. */
export async function listCoursesForProgress(): Promise<ProgressCourseOption[]> {
  const n = count(courseAssignments.id);
  return db
    .select({ id: courses.id, title: courses.title, status: courses.status, assignmentCount: n })
    .from(courses)
    .leftJoin(courseAssignments, eq(courseAssignments.courseId, courses.id))
    .where(isNull(courses.deletedAt))
    .groupBy(courses.id)
    .orderBy(desc(n), asc(courses.title));
}

export type ProgressPerson = Assignee & { percent: number };
export type CourseProgress = {
  course: { id: string; title: string; slug: string; status: "draft" | "published" };
  lessonCount: number;
  assignments: AssignmentRow[];
  people: ProgressPerson[];
  /** lần nhắc gần nhất của khoá (mới nhất trong mọi lần giao) */
  lastRemindedAt: Date | null;
};

/** Bảng tiến độ một khoá: người được giao × % × hạn. null nếu khoá không có hoặc đã xoá. */
export async function getCourseProgress(courseId: string): Promise<CourseProgress | null> {
  const [course] = await db
    .select({ id: courses.id, title: courses.title, slug: courses.slug, status: courses.status })
    .from(courses)
    .where(and(eq(courses.id, courseId), isNull(courses.deletedAt)))
    .limit(1);
  if (!course) return null;
  const [[{ lessonCount }], assignments, assignees] = await Promise.all([
    db.select({ lessonCount: count() }).from(lessons).where(and(eq(lessons.courseId, courseId), LEARNABLE_LESSON)),
    listAssignments(courseId),
    listAssignees(courseId),
  ]);
  return {
    course,
    lessonCount,
    assignments,
    people: assignees.map((p) => ({ ...p, percent: progressPercent(p.done, lessonCount) })),
    lastRemindedAt: latestReminder(assignments.map((x) => x.lastRemindedAt)),
  };
}
