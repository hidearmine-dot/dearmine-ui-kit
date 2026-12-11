"use server";

import { and, asc, count, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { courseAssignments, departments, invites, tasks, users } from "@/db/schema";
import { replacementAssignment } from "@/lib/assignment-rules";
import { requireAdmin } from "@/lib/auth";
import { safeErrorInfo } from "@/lib/safe-error";
import { departmentNameInput, departmentOrderInput, idInput, renameDepartmentInput } from "@/lib/validation/users";
import { fail, isUniqueViolation, SAVE_FAILED, type Fail, type Tx } from "./admin-helpers";
import { refreshAssignedDueDates } from "./assignment-helpers";

// Action GHI cho phòng ban (cùng khuôn chủ đề khoá học, thư mục học liệu). Mọi action bắt đầu bằng requireAdmin().

type Ok = { ok: true };
const OK: Ok = { ok: true };
const NAME_HINT = fail("Tên phòng ban cần từ 1 đến 200 ký tự.");
const DUPLICATE = fail("Đã có phòng ban tên này rồi. Đặt tên khác nhé.");
const GONE = fail("Không tìm thấy phòng ban này. Tải lại trang nhé.");

/** Tên phòng ban hiện ở màn người dùng, khối giao khoá và bảng tiến độ. */
function revalidateDepartments() {
  revalidatePath("/admin/users");
  revalidatePath("/admin/progress");
  revalidatePath("/admin/courses/[id]", "page");
}

/** Thêm phòng ban vào cuối danh sách. */
export async function createDepartment(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = departmentNameInput.safeParse(raw);
  if (!input.success) return NAME_HINT;
  try {
    await db.insert(departments).values({
      name: input.data.name,
      sort: sql`(select coalesce(max(${departments.sort}), -1) + 1 from ${departments})`,
    });
    revalidateDepartments();
    return OK;
  } catch (error) {
    if (isUniqueViolation(error)) return DUPLICATE;
    console.error("createDepartment: lỗi thêm phòng ban", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

export async function renameDepartment(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = renameDepartmentInput.safeParse(raw);
  if (!input.success) return NAME_HINT;
  try {
    const [row] = await db.update(departments).set({ name: input.data.name }).where(eq(departments.id, input.data.id)).returning({ id: departments.id });
    if (!row) return GONE;
    revalidateDepartments();
    return OK;
  } catch (error) {
    if (isUniqueViolation(error)) return DUPLICATE;
    console.error("renameDepartment: lỗi đổi tên phòng ban", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/** Kéo sắp xếp: nhận thứ tự mới của MỌI phòng ban. Thiếu / thừa / lặp → không ghi. */
export async function reorderDepartments(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = departmentOrderInput.safeParse(raw);
  if (!input.success) return GONE;
  const ids = input.data.ids;
  try {
    const applied = await db.transaction(async (tx) => {
      const rows = await tx.select({ id: departments.id, sort: departments.sort }).from(departments);
      const current = new Map(rows.map((r) => [r.id, r.sort]));
      if (new Set(ids).size !== ids.length || ids.length !== rows.length || !ids.every((id) => current.has(id))) return false;
      for (const [sort, id] of ids.entries()) {
        if (current.get(id) !== sort) await tx.update(departments).set({ sort }).where(eq(departments.id, id));
      }
      return true;
    });
    if (!applied) return fail("Danh sách phòng ban vừa đổi ở chỗ khác. Tải lại trang rồi kéo lại nhé.");
    revalidateDepartments();
    return OK;
  } catch (error) {
    console.error("reorderDepartments: lỗi sắp xếp phòng ban", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/**
 * Việc được giao đang gắn một lần giao của phòng ban sắp xoá (việc gắn lần giao ĐẦU TIÊN sinh ra nó; người nhận đã chuyển phòng):
 * chuyển sang lần giao khác của cùng khoá còn áp dụng cho người đó (cả công ty, giao riêng, phòng ban hiện tại), không thì việc
 * sẽ bị xoá theo lần giao dù người đó vẫn được giao khoá. Người không còn lần giao nào áp dụng: để việc xoá theo.
 * Trả về khoá → những người có việc vừa chuyển, để tính lại hạn sau khi phòng ban (và lần giao của nó) đã xoá.
 */
async function keepTasksAssignedElsewhere(tx: Tx, departmentId: string): Promise<Map<string, string[]>> {
  const a = courseAssignments;
  const moved = new Map<string, string[]>();
  // Khoá các dòng việc theo thứ tự id — cùng thứ tự với moveTask, để hai bên không ôm chéo dòng của nhau.
  const held = await tx
    .select({ taskId: tasks.id, userId: tasks.userId, courseId: a.courseId, userDepartmentId: users.departmentId })
    .from(tasks)
    .innerJoin(a, eq(a.id, tasks.assignmentId))
    .innerJoin(users, eq(users.id, tasks.userId))
    .where(eq(a.departmentId, departmentId))
    .orderBy(asc(tasks.id))
    .for("update", { of: tasks });
  if (held.length === 0) return moved;

  const others = await tx
    .select({ id: a.id, courseId: a.courseId, scope: a.scope, departmentId: a.departmentId, userId: a.userId, dueDate: a.dueDate, createdAt: a.createdAt })
    .from(a)
    .where(and(inArray(a.courseId, [...new Set(held.map((t) => t.courseId))]), sql`${a.departmentId} is distinct from ${departmentId}`));
  if (others.length === 0) return moved;
  // (người, lần giao) đã có việc sẵn: không chuyển vào đó (chỉ mục duy nhất tasks_user_assignment_uniq).
  const taken = await tx
    .select({ userId: tasks.userId, assignmentId: tasks.assignmentId })
    .from(tasks)
    .where(and(inArray(tasks.userId, [...new Set(held.map((t) => t.userId))]), inArray(tasks.assignmentId, others.map((o) => o.id))));
  const takenKeys = new Set(taken.map((t) => `${t.userId}:${t.assignmentId}`));

  for (const t of held) {
    const next = replacementAssignment(others, t.courseId, { id: t.userId, departmentId: t.userDepartmentId });
    if (!next || takenKeys.has(`${t.userId}:${next.id}`)) continue;
    await tx.update(tasks).set({ assignmentId: next.id }).where(eq(tasks.id, t.taskId));
    moved.set(t.courseId, [...(moved.get(t.courseId) ?? []), t.userId]);
  }
  return moved;
}

/**
 * Xoá phòng ban khi không còn ai: không còn người dùng nào thuộc phòng, không còn lời mời (chưa vào) gắn phòng.
 * Các lần giao khoá cho riêng phòng này bị xoá theo (ràng buộc của bảng course_assignments); việc của người vẫn được giao khoá
 * qua lần giao khác thì giữ lại (`keepTasksAssignedElsewhere`).
 */
export async function deleteDepartment(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = idInput.safeParse(raw);
  if (!input.success) return GONE;
  const id = input.data.id;
  try {
    const result = await db.transaction(async (tx): Promise<Ok | Fail> => {
      const [dept] = await tx.select({ id: departments.id }).from(departments).where(eq(departments.id, id)).limit(1).for("update");
      if (!dept) return GONE;
      const [{ members }] = await tx.select({ members: count() }).from(users).where(eq(users.departmentId, id));
      if (members > 0) return fail(`Phòng ban này còn ${members} người. Chuyển họ sang phòng khác rồi xoá nhé.`);
      const [{ pending }] = await tx
        .select({ pending: count() })
        .from(invites)
        .leftJoin(users, eq(users.email, invites.email))
        .where(sql`${invites.departmentId} = ${id} and ${users.id} is null`);
      if (pending > 0) return fail(`Còn ${pending} lời mời (chưa vào) gắn với phòng ban này. Xoá các lời mời đó rồi xoá phòng nhé.`);
      const moved = await keepTasksAssignedElsewhere(tx, id);
      await tx.delete(departments).where(eq(departments.id, id));
      // Lần giao của phòng đã mất: hạn trên các việc vừa giữ lại tính theo những lần giao còn áp dụng.
      for (const [courseId, userIds] of moved) await refreshAssignedDueDates(tx, courseId, userIds);
      return OK;
    });
    if (result.ok) {
      revalidateDepartments();
      revalidatePath("/board");
    }
    return result;
  } catch (error) {
    console.error("deleteDepartment: lỗi xoá phòng ban", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}
