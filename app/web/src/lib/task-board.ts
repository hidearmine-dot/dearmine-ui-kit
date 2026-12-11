// Hàm thuần cho Bảng việc (/board): cột, thứ tự khi kéo thả, nhãn hạn. Có test trong tests/task-board.test.ts.
import { shortDay } from "./dates";

export const TASK_COLUMNS = ["todo", "doing", "done"] as const;
export type TaskColumn = (typeof TASK_COLUMNS)[number];
export const TASK_COLUMN_NAME: Record<TaskColumn, string> = { todo: "Cần học", doing: "Đang học", done: "Đã xong" };

/** Mỗi người tối đa chừng này việc (chặn bấm "Thêm việc" vô hạn). */
export const MAX_TASKS_PER_USER = 200;
export const NEW_TASK_TITLE = "Việc mới — bấm để đặt tên";

export type TaskPos = { id: string; col: TaskColumn; sort: number };

/**
 * Kéo một việc sang cột `toCol`, vị trí `toIndex` (tính trong cột đích, không kể chính nó).
 * Trả về các dòng cần ghi (chỉ dòng đổi): cột đích được đánh số lại 0..n. Không tìm thấy việc → null.
 * `tasks` là MỌI việc của một người, đã xếp theo thứ tự đang hiện.
 */
export function planTaskMove(tasks: readonly TaskPos[], taskId: string, toCol: TaskColumn, toIndex: number): TaskPos[] | null {
  const moved = tasks.find((t) => t.id === taskId);
  if (!moved) return null;
  const target = tasks.filter((t) => t.col === toCol && t.id !== taskId);
  const index = Math.min(Math.max(0, Math.trunc(toIndex) || 0), target.length);
  const next = [...target.slice(0, index), moved, ...target.slice(index)];
  return next.flatMap((t, sort) => (t.col === toCol && t.sort === sort ? [] : [{ id: t.id, col: toCol, sort }]));
}

/** Cột ban đầu của việc gắn khoá, theo tiến độ đã có: chưa học → Cần học; học dở → Đang học; xong cả khoá → Đã xong. */
export function columnForProgress(doneLessons: number, totalLessons: number): TaskColumn {
  if (totalLessons > 0 && doneLessons >= totalLessons) return "done";
  return doneLessons > 0 ? "doing" : "todo";
}

/**
 * Việc gắn khoá sau khi tôi vừa xong một bài: xong cả khoá → "Đã xong"; chưa thì việc đang ở "Cần học" sang "Đang học".
 * Không kéo ngược việc tôi đã tự đưa sang cột sau.
 */
export function columnAfterLesson(current: TaskColumn, courseDone: boolean): TaskColumn {
  if (courseDone) return "done";
  return current === "todo" ? "doing" : current;
}

/**
 * Việc được giao sau khi Admin đổi cấu trúc khoá (thêm / xoá bài, chương, câu hỏi; đăng lại khoá): cột theo tiến độ thật.
 * Xong đủ bài → "Đã xong"; đang ở "Đã xong" mà khoá có thêm bài → về "Đang học" (chưa xong bài nào thì "Cần học").
 * Còn lại như `columnAfterLesson`: không kéo ngược việc tôi đã tự đưa sang "Đang học".
 */
export function columnAfterSync(current: TaskColumn, doneLessons: number, totalLessons: number): TaskColumn {
  const real = columnForProgress(doneLessons, totalLessons);
  if (real === "done" || current === "done") return real;
  return current === "todo" ? real : current;
}

export type DueTag = { text: string; tone: "" | "rose" | "sage" };

/** Nhãn trên thẻ việc: cột Đã xong → xanh; hạn hôm nay hoặc đã quá → hồng; còn lại hiện ngày. Không có hạn → null. */
export function dueTag(dueDate: string | null, col: TaskColumn, today: string): DueTag | null {
  if (col === "done") return { text: "Đã xong", tone: "sage" };
  if (!dueDate) return null;
  if (dueDate === today) return { text: "Hôm nay", tone: "rose" };
  const day = dueDate.slice(0, 4) === today.slice(0, 4) ? shortDay(dueDate) : `${shortDay(dueDate)}/${dueDate.slice(0, 4)}`;
  return dueDate < today ? { text: `Quá hạn ${day}`, tone: "rose" } : { text: day, tone: "" };
}

/**
 * Phía trình duyệt, lúc đang kéo: đưa việc `id` sang cột `toCol`, đứng sau `index` việc khác của cột đó.
 * Trả danh sách mới (thứ tự mảng = thứ tự hiện trong từng cột). Không tìm thấy việc → danh sách cũ.
 */
export function placeTask<T extends { id: string; col: TaskColumn }>(list: readonly T[], id: string, toCol: TaskColumn, index: number): T[] {
  const moved = list.find((t) => t.id === id);
  if (!moved) return [...list];
  const rest = list.filter((t) => t.id !== id);
  const column = rest.filter((t) => t.col === toCol);
  const before = column[Math.min(Math.max(0, Math.trunc(index) || 0), column.length)];
  const item = { ...moved, col: toCol };
  if (!before) return [...rest, item];
  const at = rest.indexOf(before);
  return [...rest.slice(0, at), item, ...rest.slice(at)];
}

/** Vị trí của một việc trong cột của nó (đếm các việc cùng cột đứng trước); -1 nếu không có. */
export function indexInColumn<T extends { id: string; col: TaskColumn }>(list: readonly T[], id: string): number {
  const task = list.find((t) => t.id === id);
  if (!task) return -1;
  return list.filter((t) => t.col === task.col).findIndex((t) => t.id === id);
}
