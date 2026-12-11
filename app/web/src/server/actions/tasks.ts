"use server";

import { and, asc, count, eq, isNull, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { resources, tasks } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { safeErrorInfo } from "@/lib/safe-error";
import { MAX_TASKS_PER_USER, NEW_TASK_TITLE, planTaskMove } from "@/lib/task-board";
import { MAX_NAME_LENGTH } from "@/lib/validation/admin-courses";
import { moveTaskInput, renameTaskInput, resourceTaskInput, taskIdInput } from "@/lib/validation/work";
import { VISIBLE_TASK } from "@/server/queries/work";
import { fail, SAVE_FAILED, type Fail, type Tx } from "./admin-helpers";
import { nextSortByColumn } from "./assignment-helpers";

// Action GHI của Bảng việc. Khuôn: requireUser → Zod → kiểm việc là CỦA TÔI → ghi → revalidate → { ok }.
// Mọi câu ghi đều kèm `user_id = người của phiên`; id việc của người khác coi như không tồn tại.

type Ok = { ok: true };
const OK: Ok = { ok: true };
const TASK_GONE = fail("Không tìm thấy việc này trên bảng của bạn. Tải lại trang nhé.");
const BOARD_FULL = fail(`Bảng việc đã có ${MAX_TASKS_PER_USER} việc. Xoá bớt việc cũ rồi thêm nhé.`);

/** Thêm một việc vào cuối cột "Cần học" của tôi (trong giao dịch đang mở); null khi bảng đã đầy. */
async function insertTodo(tx: Tx, userId: string, values: { title: string; resourceId?: string }): Promise<string | null> {
  const [{ n }] = await tx.select({ n: count() }).from(tasks).where(eq(tasks.userId, userId));
  if (n >= MAX_TASKS_PER_USER) return null;
  const sort = (await nextSortByColumn(tx, [userId])).get(`${userId}:todo`) ?? 0;
  const [row] = await tx
    .insert(tasks)
    .values({ userId, col: "todo", sort, ...values })
    .returning({ id: tasks.id });
  return row.id;
}

/** "Thêm việc": việc riêng mới ở cuối cột "Cần học", tên mặc định — người dùng bấm vào để đặt tên. */
export async function createTask(): Promise<{ ok: true; taskId: string } | Fail> {
  const user = await requireUser();
  try {
    const taskId = await db.transaction((tx) => insertTodo(tx, user.id, { title: NEW_TASK_TITLE }));
    if (!taskId) return BOARD_FULL;
    revalidatePath("/board");
    return { ok: true, taskId };
  } catch (error) {
    console.error("createTask: lỗi thêm việc", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

export async function renameTask(raw: unknown): Promise<Ok | Fail> {
  const user = await requireUser();
  const input = renameTaskInput.safeParse(raw);
  if (!input.success) return fail("Tên việc cần từ 1 đến 200 ký tự.");
  try {
    const [row] = await db
      .update(tasks)
      .set({ title: input.data.title })
      .where(and(eq(tasks.id, input.data.taskId), eq(tasks.userId, user.id)))
      .returning({ id: tasks.id });
    if (!row) return TASK_GONE;
    revalidatePath("/board");
    return OK;
  } catch (error) {
    console.error("renameTask: lỗi đổi tên việc", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/** Kéo thả: đưa việc sang cột `col`, vị trí `index`; cột đích được đánh số lại. */
export async function moveTask(raw: unknown): Promise<Ok | Fail> {
  const user = await requireUser();
  const input = moveTaskInput.safeParse(raw);
  if (!input.success) return TASK_GONE;
  const { taskId, col, index } = input.data;
  try {
    const moved = await db.transaction(async (tx) => {
      // Khoá các dòng việc của tôi: hai lần kéo liền nhau (hai tab) ghi lần lượt, không đè số thứ tự của nhau.
      // Khoá theo thứ tự id (cùng thứ tự với lúc bù việc khi Admin đổi phòng ban / mở khoá), rồi mới đọc theo thứ tự hiển thị.
      await tx.select({ id: tasks.id }).from(tasks).where(eq(tasks.userId, user.id)).orderBy(asc(tasks.id)).for("update");
      // Chỉ xếp trên những việc đang hiện trên bảng (VISIBLE_TASK): `index` trình duyệt gửi lên đếm theo danh sách người dùng thấy,
      // việc ẩn (gắn khoá đang nháp) mà lẫn vào thì thả sai chỗ.
      const mine = await tx
        .select({ id: tasks.id, col: tasks.col, sort: tasks.sort })
        .from(tasks)
        .where(and(eq(tasks.userId, user.id), VISIBLE_TASK))
        .orderBy(asc(tasks.sort), asc(tasks.createdAt), asc(tasks.id));
      const updates = planTaskMove(mine, taskId, col, index);
      if (!updates) return false;
      for (const u of updates) {
        await tx
          .update(tasks)
          .set({ col: u.col, sort: u.sort })
          .where(and(eq(tasks.id, u.id), eq(tasks.userId, user.id)));
      }
      return true;
    });
    if (!moved) return TASK_GONE;
    revalidatePath("/board");
    return OK;
  } catch (error) {
    console.error("moveTask: lỗi chuyển việc", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/** Xoá một việc của tôi. Việc do Admin giao khoá sinh ra thì không xoá được (học xong khoá nó tự sang "Đã xong"). */
export async function deleteTask(raw: unknown): Promise<Ok | Fail> {
  const user = await requireUser();
  const input = taskIdInput.safeParse(raw);
  if (!input.success) return TASK_GONE;
  try {
    const mine = and(eq(tasks.id, input.data.taskId), eq(tasks.userId, user.id));
    const [task] = await db.select({ assignmentId: tasks.assignmentId }).from(tasks).where(mine).limit(1);
    if (!task) return TASK_GONE;
    if (task.assignmentId) return fail("Việc này đi kèm khoá bạn được giao nên không xoá được. Học xong khoá, nó sẽ tự sang “Đã xong”.");
    const [row] = await db
      .delete(tasks)
      .where(and(mine, isNull(tasks.assignmentId)))
      .returning({ id: tasks.id });
    if (!row) return TASK_GONE;
    revalidatePath("/board");
    return OK;
  } catch (error) {
    console.error("deleteTask: lỗi xoá việc", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/** "Thêm vào việc cần học" ở Kho học liệu: một việc "Đọc: <tên tài liệu>" ở cột "Cần học" của tôi. */
export async function addResourceTask(raw: unknown): Promise<Ok | Fail> {
  const user = await requireUser();
  const input = resourceTaskInput.safeParse(raw);
  if (!input.success) return fail("Không tìm thấy tài liệu này. Tải lại trang nhé.");
  const { resourceId } = input.data;
  try {
    const result = await db.transaction(async (tx): Promise<Ok | Fail> => {
      const [resource] = await tx
        .select({ title: resources.title })
        .from(resources)
        .where(and(eq(resources.id, resourceId), isNull(resources.deletedAt)))
        .limit(1);
      if (!resource) return fail("Tài liệu này không còn nữa. Tải lại trang nhé.");
      const [open] = await tx
        .select({ id: tasks.id })
        .from(tasks)
        .where(and(eq(tasks.userId, user.id), eq(tasks.resourceId, resourceId), ne(tasks.col, "done")))
        .limit(1);
      if (open) return fail("Tài liệu này đã nằm trong Bảng việc của bạn rồi.");
      const taskId = await insertTodo(tx, user.id, { title: `Đọc: ${resource.title}`.slice(0, MAX_NAME_LENGTH), resourceId });
      return taskId ? OK : BOARD_FULL;
    });
    if (result.ok) revalidatePath("/board");
    return result;
  } catch (error) {
    console.error("addResourceTask: lỗi thêm việc từ kho học liệu", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}
