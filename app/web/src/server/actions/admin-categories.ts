"use server";

import { and, count, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { categories, courses } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { safeErrorInfo } from "@/lib/safe-error";
import { categoryNameInput, categoryOrderInput, idInput, renameCategoryInput } from "@/lib/validation/admin-courses";
import { fail, isUniqueViolation, SAVE_FAILED, type Fail } from "./admin-helpers";

// Action GHI cho chủ đề khoá học. Khuôn: requireAdmin → Zod → kiểm bản ghi → ghi → revalidate → { ok }.

type Ok = { ok: true };
const OK: Ok = { ok: true };
const NAME_HINT = fail("Tên chủ đề cần từ 1 đến 200 ký tự.");
const DUPLICATE = fail("Đã có chủ đề tên này rồi. Đặt tên khác nhé.");
const GONE = fail("Không tìm thấy chủ đề này. Tải lại trang nhé.");

/** Hàng nút lọc ở thư viện, bảng khoá và form soạn khoá đều đọc danh sách chủ đề. */
function revalidateCategories() {
  revalidatePath("/admin/courses");
  revalidatePath("/admin/courses/[id]", "page");
  revalidatePath("/courses");
  revalidatePath("/courses/[slug]", "page");
}

/** Thêm chủ đề vào cuối danh sách. */
export async function createCategory(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = categoryNameInput.safeParse(raw);
  if (!input.success) return NAME_HINT;
  try {
    await db.insert(categories).values({
      name: input.data.name,
      sort: sql`(select coalesce(max(${categories.sort}), -1) + 1 from ${categories})`,
    });
    revalidateCategories();
    return OK;
  } catch (error) {
    if (isUniqueViolation(error)) return DUPLICATE;
    console.error("createCategory: lỗi thêm chủ đề", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

export async function renameCategory(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = renameCategoryInput.safeParse(raw);
  if (!input.success) return NAME_HINT;
  try {
    const [row] = await db.update(categories).set({ name: input.data.name }).where(eq(categories.id, input.data.id)).returning({ id: categories.id });
    if (!row) return GONE;
    revalidateCategories();
    return OK;
  } catch (error) {
    if (isUniqueViolation(error)) return DUPLICATE;
    console.error("renameCategory: lỗi đổi tên chủ đề", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/** Kéo sắp xếp: nhận thứ tự mới của MỌI chủ đề. Thiếu / thừa / lặp → không ghi. */
export async function reorderCategories(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = categoryOrderInput.safeParse(raw);
  if (!input.success) return GONE;
  const ids = input.data.ids;
  try {
    const applied = await db.transaction(async (tx) => {
      const rows = await tx.select({ id: categories.id, sort: categories.sort }).from(categories);
      const current = new Map(rows.map((r) => [r.id, r.sort]));
      if (new Set(ids).size !== ids.length || ids.length !== rows.length || !ids.every((id) => current.has(id))) return false;
      for (const [sort, id] of ids.entries()) {
        if (current.get(id) !== sort) await tx.update(categories).set({ sort }).where(eq(categories.id, id));
      }
      return true;
    });
    if (!applied) return fail("Danh sách chủ đề vừa đổi ở chỗ khác. Tải lại trang rồi kéo lại nhé.");
    revalidateCategories();
    return OK;
  } catch (error) {
    console.error("reorderCategories: lỗi sắp xếp chủ đề", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/** Xoá chủ đề khi không còn khoá nào (chưa xoá) dùng. */
export async function deleteCategory(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = idInput.safeParse(raw);
  if (!input.success) return GONE;
  try {
    const [{ n }] = await db
      .select({ n: count() })
      .from(courses)
      .where(and(eq(courses.categoryId, input.data.id), isNull(courses.deletedAt)));
    if (n > 0) return fail(`Chủ đề này còn ${n} khoá. Chuyển các khoá sang chủ đề khác rồi xoá nhé.`);
    const [row] = await db.delete(categories).where(eq(categories.id, input.data.id)).returning({ id: categories.id });
    if (!row) return GONE;
    revalidateCategories();
    return OK;
  } catch (error) {
    console.error("deleteCategory: lỗi xoá chủ đề", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}
