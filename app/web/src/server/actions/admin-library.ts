"use server";

import { and, count, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { resourceFolders, resources } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { safeErrorInfo } from "@/lib/safe-error";
import { checkResourceSource } from "@/lib/resource-source";
import { folderNameInput, folderOrderInput, idInput, renameFolderInput, resourceInput } from "@/lib/validation/library";
import { fail, isUniqueViolation, SAVE_FAILED, type Fail } from "./admin-helpers";

// Action GHI cho Kho học liệu của Admin: tài liệu và thư mục. Mọi action bắt đầu bằng requireAdmin().
// Khuôn: requireAdmin → Zod → kiểm bản ghi → ghi → revalidate → { ok }.

type Ok = { ok: true };
const OK: Ok = { ok: true };
const RESOURCE_GONE = fail("Không tìm thấy tài liệu này, có thể đã bị xoá. Tải lại trang nhé.");
const FOLDER_GONE = fail("Không tìm thấy thư mục này. Tải lại trang nhé.");
const FOLDER_NAME_HINT = fail("Tên thư mục cần từ 1 đến 200 ký tự.");
const FOLDER_DUPLICATE = fail("Đã có thư mục tên này rồi. Đặt tên khác nhé.");
const RESOURCE_HINT = fail("Tên tài liệu cần từ 1 đến 200 ký tự và phải có link. Bạn sửa lại giúp mình nhé.");

/** Học viên thấy danh sách, thư mục và xem trước ở /library; Admin thấy ở /admin/library. */
function revalidateLibrary() {
  revalidatePath("/library");
  revalidatePath("/admin/library");
}

/** Thêm hoặc sửa một tài liệu. Link phải qua toEmbed và hợp loại (file Drive: Admin chọn PDF / slide / video). */
export async function saveResource(raw: unknown): Promise<{ ok: true; resourceId: string } | Fail> {
  const admin = await requireAdmin();
  const input = resourceInput.safeParse(raw);
  if (!input.success) return RESOURCE_HINT;
  const { id, title, type, sourceUrl, folderId, note } = input.data;

  try {
    // Kiểm link nằm trong try: phần phân tích link có ném lỗi thì action vẫn trả câu báo, không văng lỗi thô ra giao diện.
    const check = checkResourceSource(sourceUrl, type);
    if (!check.ok) return fail(check.message);

    if (folderId) {
      const [folder] = await db.select({ id: resourceFolders.id }).from(resourceFolders).where(eq(resourceFolders.id, folderId)).limit(1);
      if (!folder) return FOLDER_GONE;
    }
    // Lưu link gốc người dùng dán (đã kiểm hợp lệ); link nhúng tính lại mỗi lần hiển thị.
    const values = { title, type: check.type, sourceUrl, folderId, note };
    if (id) {
      const [row] = await db
        .update(resources)
        .set(values)
        .where(and(eq(resources.id, id), isNull(resources.deletedAt)))
        .returning({ id: resources.id });
      if (!row) return RESOURCE_GONE;
      revalidateLibrary();
      return { ok: true, resourceId: row.id };
    }
    const [row] = await db
      .insert(resources)
      .values({ ...values, createdBy: admin.id })
      .returning({ id: resources.id });
    revalidateLibrary();
    return { ok: true, resourceId: row.id };
  } catch (error) {
    console.error("saveResource: lỗi lưu tài liệu", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/** Xoá mềm: tài liệu biến khỏi kho; ghim giữ nguyên (không ai thấy nữa). */
export async function deleteResource(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = idInput.safeParse(raw);
  if (!input.success) return RESOURCE_GONE;
  try {
    const [row] = await db
      .update(resources)
      .set({ deletedAt: new Date() })
      .where(and(eq(resources.id, input.data.id), isNull(resources.deletedAt)))
      .returning({ id: resources.id });
    if (!row) return RESOURCE_GONE;
    revalidateLibrary();
    return OK;
  } catch (error) {
    console.error("deleteResource: lỗi xoá tài liệu", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/** Thêm thư mục vào cuối danh sách. */
export async function createFolder(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = folderNameInput.safeParse(raw);
  if (!input.success) return FOLDER_NAME_HINT;
  try {
    await db.insert(resourceFolders).values({
      name: input.data.name,
      sort: sql`(select coalesce(max(${resourceFolders.sort}), -1) + 1 from ${resourceFolders})`,
    });
    revalidateLibrary();
    return OK;
  } catch (error) {
    if (isUniqueViolation(error)) return FOLDER_DUPLICATE;
    console.error("createFolder: lỗi thêm thư mục", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

export async function renameFolder(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = renameFolderInput.safeParse(raw);
  if (!input.success) return FOLDER_NAME_HINT;
  try {
    const [row] = await db
      .update(resourceFolders)
      .set({ name: input.data.name })
      .where(eq(resourceFolders.id, input.data.id))
      .returning({ id: resourceFolders.id });
    if (!row) return FOLDER_GONE;
    revalidateLibrary();
    return OK;
  } catch (error) {
    if (isUniqueViolation(error)) return FOLDER_DUPLICATE;
    console.error("renameFolder: lỗi đổi tên thư mục", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/** Kéo sắp xếp: nhận thứ tự mới của MỌI thư mục. Thiếu / thừa / lặp → không ghi. */
export async function reorderFolders(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = folderOrderInput.safeParse(raw);
  if (!input.success) return FOLDER_GONE;
  const ids = input.data.ids;
  try {
    const applied = await db.transaction(async (tx) => {
      const rows = await tx.select({ id: resourceFolders.id, sort: resourceFolders.sort }).from(resourceFolders);
      const current = new Map(rows.map((r) => [r.id, r.sort]));
      if (new Set(ids).size !== ids.length || ids.length !== rows.length || !ids.every((id) => current.has(id))) return false;
      for (const [sort, id] of ids.entries()) {
        if (current.get(id) !== sort) await tx.update(resourceFolders).set({ sort }).where(eq(resourceFolders.id, id));
      }
      return true;
    });
    if (!applied) return fail("Danh sách thư mục vừa đổi ở chỗ khác. Tải lại trang rồi kéo lại nhé.");
    revalidateLibrary();
    return OK;
  } catch (error) {
    console.error("reorderFolders: lỗi sắp xếp thư mục", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/** Xoá thư mục khi không còn tài liệu (chưa xoá mềm) nào nằm trong. */
export async function deleteFolder(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = idInput.safeParse(raw);
  if (!input.success) return FOLDER_GONE;
  try {
    const [{ n }] = await db
      .select({ n: count() })
      .from(resources)
      .where(and(eq(resources.folderId, input.data.id), isNull(resources.deletedAt)));
    if (n > 0) return fail(`Thư mục này còn ${n} tài liệu. Chuyển các tài liệu sang thư mục khác rồi xoá nhé.`);
    const [row] = await db.delete(resourceFolders).where(eq(resourceFolders.id, input.data.id)).returning({ id: resourceFolders.id });
    if (!row) return FOLDER_GONE;
    revalidateLibrary();
    return OK;
  } catch (error) {
    console.error("deleteFolder: lỗi xoá thư mục", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}
