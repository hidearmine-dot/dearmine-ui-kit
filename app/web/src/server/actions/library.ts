"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { resourcePins, resources } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { safeErrorInfo } from "@/lib/safe-error";
import { resourceIdInput } from "@/lib/validation/library";
import { fail, SAVE_FAILED, type Fail } from "./admin-helpers";

// Action GHI của học viên trong Kho học liệu. Khuôn: requireUser → Zod → kiểm tài liệu → ghi (chỉ dòng của tôi) → revalidate.

/**
 * Ghim / bỏ ghim một tài liệu cho riêng tôi. Đã ghim thì bỏ, chưa ghim thì ghim; trả về trạng thái sau cùng.
 * Mọi dòng ghi đều gắn `user_id` của phiên, không nhận user_id từ trình duyệt.
 */
export async function togglePin(raw: unknown): Promise<{ ok: true; pinned: boolean } | Fail> {
  const user = await requireUser();
  const input = resourceIdInput.safeParse(raw);
  if (!input.success) return fail("Không tìm thấy tài liệu này. Tải lại trang nhé.");
  const { resourceId } = input.data;
  try {
    const [resource] = await db
      .select({ id: resources.id })
      .from(resources)
      .where(and(eq(resources.id, resourceId), isNull(resources.deletedAt)))
      .limit(1);
    if (!resource) return fail("Tài liệu này không còn nữa. Tải lại trang nhé.");

    const removed = await db
      .delete(resourcePins)
      .where(and(eq(resourcePins.userId, user.id), eq(resourcePins.resourceId, resourceId)))
      .returning({ resourceId: resourcePins.resourceId });
    const pinned = removed.length === 0;
    if (pinned) await db.insert(resourcePins).values({ userId: user.id, resourceId }).onConflictDoNothing();

    revalidatePath("/library");
    return { ok: true, pinned };
  } catch (error) {
    console.error("togglePin: lỗi ghim tài liệu", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}
