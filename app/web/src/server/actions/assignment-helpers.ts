import { and, asc, count, eq, inArray, isNotNull, isNull, max, ne, or, sql } from "drizzle-orm";
import { courseAssignments, courses, lessonProgress, lessons, notifications, tasks, users } from "@/db/schema";
import { assignedNotification, assignedTaskTitle, assignmentApplies, earliestDue } from "@/lib/assignment-rules";
import { columnForProgress, type TaskColumn } from "@/lib/task-board";
import { LEARNABLE_LESSON } from "@/server/queries/learnable";
import type { Tx } from "./admin-helpers";

// Sinh việc + thông báo khi giao khoá. KHÔNG có "use server": chỉ gọi từ action đã kiểm quyền (assignCourse, đăng khoá, đổi phòng ban, mở khoá)
// và từ sự kiện tạo người dùng của Auth.js. Mọi hàm chạy trong giao dịch của nơi gọi: lỗi giữa chừng thì không còn lại gì.

export type AssignedCourse = { assignmentId: string; courseId: string; title: string; slug: string; dueDate: string | null };

/** Số thứ tự kế tiếp ở cuối mỗi cột của từng người: khoá "userId:col" → số. */
export async function nextSortByColumn(tx: Tx, userIds: string[]): Promise<Map<string, number>> {
  const rows = await tx
    .select({ userId: tasks.userId, col: tasks.col, top: max(tasks.sort) })
    .from(tasks)
    .where(inArray(tasks.userId, userIds))
    .groupBy(tasks.userId, tasks.col);
  return new Map(rows.map((r) => [`${r.userId}:${r.col}`, (r.top ?? -1) + 1]));
}

/** Tiến độ thật của một khoá như học viên thấy (bỏ bài tập chưa có câu hỏi): tổng số bài, và số bài đã xong của từng người trong `userIds`. */
export async function courseProgressByUser(tx: Tx, courseId: string, userIds: string[]): Promise<{ total: number; doneBy: Map<string, number> }> {
  const [[{ total }], doneRows] = await Promise.all([
    tx.select({ total: count() }).from(lessons).where(and(eq(lessons.courseId, courseId), LEARNABLE_LESSON)),
    tx
      .select({ userId: lessonProgress.userId, done: count() })
      .from(lessonProgress)
      .innerJoin(lessons, eq(lessons.id, lessonProgress.lessonId))
      .where(and(eq(lessonProgress.courseId, courseId), inArray(lessonProgress.userId, userIds), LEARNABLE_LESSON))
      .groupBy(lessonProgress.userId),
  ]);
  return { total, doneBy: new Map(doneRows.map((r) => [r.userId, r.done])) };
}

/**
 * Tạo một việc + một thông báo cho từng người trong `userIds` CHƯA có việc được giao của khoá này
 * (một việc cho mỗi khoá — giao lại, hoặc giao chồng "cả công ty" lên "phòng ban", không sinh việc trùng).
 * Cột ban đầu theo tiến độ đã có. Trả về số người vừa nhận việc.
 */
export async function createAssignedWork(tx: Tx, course: AssignedCourse, userIds: string[]): Promise<number> {
  if (userIds.length === 0) return 0;
  const already = await tx
    .select({ userId: tasks.userId })
    .from(tasks)
    .where(and(eq(tasks.courseId, course.courseId), isNotNull(tasks.assignmentId), inArray(tasks.userId, userIds)));
  const skip = new Set(already.map((r) => r.userId));
  const fresh = [...new Set(userIds)].filter((id) => !skip.has(id));
  if (fresh.length === 0) return 0;

  const [{ total, doneBy }, nextSort] = await Promise.all([courseProgressByUser(tx, course.courseId, fresh), nextSortByColumn(tx, fresh)]);

  const created = await tx
    .insert(tasks)
    .values(
      fresh.map((userId) => {
        const col: TaskColumn = columnForProgress(doneBy.get(userId) ?? 0, total);
        return {
          userId,
          title: assignedTaskTitle(course.title),
          col,
          sort: nextSort.get(`${userId}:${col}`) ?? 0,
          dueDate: course.dueDate,
          courseId: course.courseId,
          assignmentId: course.assignmentId,
        };
      }),
    )
    // Chỉ mục duy nhất (user_id, assignment_id): hai yêu cầu chạy cùng lúc cũng không sinh hai việc.
    .onConflictDoNothing()
    .returning({ userId: tasks.userId });
  if (created.length === 0) return 0;

  const draft = assignedNotification(course, course.dueDate);
  await tx.insert(notifications).values(created.map(({ userId }) => ({ userId, ...draft })));
  return created.length;
}

/**
 * Hạn trên việc được giao = hạn gần nhất trong các lần giao của khoá đang áp dụng cho người đó (khớp cột "Hạn" ở bảng tiến độ).
 * Gọi sau mỗi lần giao / đổi hạn / đổi phòng ban. Việc đã xong, và việc của người không còn lần giao nào áp dụng, giữ nguyên.
 */
export async function refreshAssignedDueDates(tx: Tx, courseId: string, userIds?: string[]): Promise<void> {
  if (userIds && userIds.length === 0) return;
  const a = courseAssignments;
  const [assignments, rows] = await Promise.all([
    tx.select({ scope: a.scope, departmentId: a.departmentId, userId: a.userId, dueDate: a.dueDate }).from(a).where(eq(a.courseId, courseId)),
    tx
      .select({ id: tasks.id, dueDate: tasks.dueDate, userId: tasks.userId, departmentId: users.departmentId })
      .from(tasks)
      .innerJoin(users, eq(users.id, tasks.userId))
      .where(and(eq(tasks.courseId, courseId), isNotNull(tasks.assignmentId), ne(tasks.col, "done"), userIds ? inArray(tasks.userId, userIds) : undefined))
      // Ghi theo thứ tự id — cùng thứ tự khoá dòng với moveTask, để hai bên không ôm chéo dòng của nhau.
      .orderBy(asc(tasks.id)),
  ]);
  for (const task of rows) {
    const mine = assignments.filter((x) => assignmentApplies(x, { id: task.userId, departmentId: task.departmentId }));
    if (mine.length === 0) continue;
    const dueDate = earliestDue(mine.map((x) => x.dueDate));
    if (dueDate !== task.dueDate) await tx.update(tasks).set({ dueDate }).where(eq(tasks.id, task.id));
  }
}

/**
 * Sinh việc còn thiếu cho MỌI người đang hoạt động thuộc các lần giao hiện có của một khoá, rồi tính lại hạn.
 * Gọi khi đăng (lại) khoá: người vào công ty / đổi phòng ban / được mở khoá lúc khoá còn ở nháp chưa nhận được việc
 * (`syncAssignedWorkForUser` bỏ qua khoá chưa đăng). Nơi gọi đã khoá dòng khoá. Chạy lại nhiều lần không sinh trùng.
 */
export async function backfillAssignedWork(tx: Tx, course: { id: string; title: string; slug: string }): Promise<number> {
  const a = courseAssignments;
  const assignments = await tx
    .select({ assignmentId: a.id, scope: a.scope, departmentId: a.departmentId, userId: a.userId, dueDate: a.dueDate })
    .from(a)
    .where(eq(a.courseId, course.id))
    // Người thuộc nhiều lần giao: việc gắn lần giao có hạn gần nhất (như syncAssignedWorkForUser).
    .orderBy(sql`${a.dueDate} asc nulls last`, asc(a.createdAt));
  if (assignments.length === 0) return 0;

  const people = await tx.select({ id: users.id, departmentId: users.departmentId }).from(users).where(eq(users.status, "active"));
  let created = 0;
  for (const x of assignments) {
    const recipients = people.filter((p) => assignmentApplies(x, p)).map((p) => p.id);
    created += await createAssignedWork(tx, { assignmentId: x.assignmentId, courseId: course.id, title: course.title, slug: course.slug, dueDate: x.dueDate }, recipients);
  }
  await refreshAssignedDueDates(tx, course.id);
  return created;
}

/**
 * Sinh việc còn thiếu cho MỘT người theo các lần giao đang áp dụng cho họ: cả công ty, phòng ban của họ, giao riêng họ.
 * Gọi khi: đăng nhập lần đầu, Admin đổi phòng ban, Admin mở khoá. Chạy lại nhiều lần không sinh trùng.
 * Bỏ qua người đang bị khoá và khoá chưa đăng / đã xoá (học viên chưa mở được).
 */
export async function syncAssignedWorkForUser(tx: Tx, userId: string): Promise<number> {
  const [user] = await tx.select({ id: users.id, departmentId: users.departmentId, status: users.status }).from(users).where(eq(users.id, userId)).limit(1);
  if (!user || user.status !== "active") return 0;

  const a = courseAssignments;
  const mine = or(eq(a.scope, "all"), eq(a.userId, user.id), user.departmentId ? eq(a.departmentId, user.departmentId) : undefined);
  const rows = await tx
    .select({ assignmentId: a.id, courseId: a.courseId, dueDate: a.dueDate, title: courses.title, slug: courses.slug })
    .from(a)
    .innerJoin(courses, and(eq(courses.id, a.courseId), eq(courses.status, "published"), isNull(courses.deletedAt)))
    .where(mine)
    // Một khoá có nhiều lần giao cho tôi → việc lấy hạn gần nhất.
    .orderBy(sql`${a.dueDate} asc nulls last`, asc(a.createdAt));
  if (rows.length === 0) return 0;

  // Khoá các khoá liên quan (theo thứ tự id, cùng mức NO KEY UPDATE với assignCourse) để không chạy chồng với một lần "Giao khoá".
  const courseIds = [...new Set(rows.map((r) => r.courseId))].sort();
  await tx.select({ id: courses.id }).from(courses).where(inArray(courses.id, courseIds)).orderBy(asc(courses.id)).for("no key update");
  // Rồi khoá các dòng việc của người này theo thứ tự id — cùng thứ tự với moveTask, để hai bên không ôm chéo dòng của nhau.
  await tx.select({ id: tasks.id }).from(tasks).where(eq(tasks.userId, user.id)).orderBy(asc(tasks.id)).for("update");

  let created = 0;
  for (const row of rows) created += await createAssignedWork(tx, row, [user.id]);
  // Việc đã có từ trước (ví dụ giao cả công ty) lấy lại hạn theo các lần giao đang áp dụng (ví dụ phòng ban mới có hạn sớm hơn).
  for (const courseId of courseIds) await refreshAssignedDueDates(tx, courseId, [user.id]);
  return created;
}
