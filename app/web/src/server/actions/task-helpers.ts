import { and, asc, eq, isNotNull } from "drizzle-orm";
import { tasks } from "@/db/schema";
import { columnAfterLesson, columnAfterSync } from "@/lib/task-board";
import type { Tx } from "./admin-helpers";
import { courseProgressByUser, nextSortByColumn } from "./assignment-helpers";

// Hàm dùng chung cho việc trên bảng. KHÔNG có "use server": chỉ gọi từ action đã kiểm quyền.

/**
 * Nối tiến độ vào bảng việc: sau khi tôi xong một bài, việc gắn khoá đó sang "Đang học";
 * xong cả khoá thì sang "Đã xong" (xếp cuối cột mới). Trả về số việc đã chuyển cột. `userId` luôn là người của phiên.
 */
export async function advanceCourseTasks(tx: Tx, userId: string, courseId: string, courseDone: boolean): Promise<number> {
  const mine = await tx
    .select({ id: tasks.id, col: tasks.col })
    .from(tasks)
    .where(and(eq(tasks.userId, userId), eq(tasks.courseId, courseId)))
    .orderBy(asc(tasks.sort), asc(tasks.createdAt));
  const moving = mine.map((t) => ({ id: t.id, to: columnAfterLesson(t.col, courseDone), from: t.col })).filter((t) => t.to !== t.from);
  if (moving.length === 0) return 0;

  const nextSort = await nextSortByColumn(tx, [userId]);
  for (const t of moving) {
    const key = `${userId}:${t.to}`;
    const sort = nextSort.get(key) ?? 0;
    nextSort.set(key, sort + 1);
    await tx
      .update(tasks)
      .set({ col: t.to, sort })
      .where(and(eq(tasks.id, t.id), eq(tasks.userId, userId)));
  }
  return moving.length;
}

/**
 * Đặt lại cột của MỌI việc được giao của một khoá theo tiến độ thật (`columnAfterSync`), sau khi Admin đổi thứ học viên phải học:
 * thêm / xoá bài, xoá chương, thêm / xoá câu hỏi của bài tập, đăng lại khoá. Ví dụ: học viên đã xong hết các bài còn lại → "Đã xong";
 * đã xong mà khoá có thêm bài → về "Đang học". Việc chuyển cột xếp cuối cột mới. Trả về số việc đã chuyển.
 * Chỉ gọi từ action của Admin, trong giao dịch đã khoá dòng khoá (`lockCourse`).
 */
export async function syncCourseTasks(tx: Tx, courseId: string): Promise<number> {
  // Khoá các dòng việc theo thứ tự id — cùng thứ tự với moveTask của học viên, để hai bên không ôm chéo dòng của nhau.
  const rows = await tx
    .select({ id: tasks.id, userId: tasks.userId, col: tasks.col })
    .from(tasks)
    .where(and(eq(tasks.courseId, courseId), isNotNull(tasks.assignmentId)))
    .orderBy(asc(tasks.id))
    .for("update");
  if (rows.length === 0) return 0;

  const { total, doneBy } = await courseProgressByUser(tx, courseId, [...new Set(rows.map((r) => r.userId))]);
  const moving = rows.map((r) => ({ ...r, to: columnAfterSync(r.col, doneBy.get(r.userId) ?? 0, total) })).filter((r) => r.to !== r.col);
  if (moving.length === 0) return 0;

  const nextSort = await nextSortByColumn(tx, [...new Set(moving.map((r) => r.userId))]);
  for (const t of moving) {
    const key = `${t.userId}:${t.to}`;
    const sort = nextSort.get(key) ?? 0;
    nextSort.set(key, sort + 1);
    await tx.update(tasks).set({ col: t.to, sort }).where(eq(tasks.id, t.id));
  }
  return moving.length;
}
