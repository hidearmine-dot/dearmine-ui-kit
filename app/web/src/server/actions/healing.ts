"use server";

import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { healingLogs } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { vnDay } from "@/lib/dates";
import { safeErrorInfo } from "@/lib/safe-error";
import { addBreathRoundsInput, saveHealingLogInput } from "@/lib/validation/healing";

// Action GHI của Góc tịnh tâm. Chỉ ghi vào bản ghi của chính người gọi (user_id lấy từ phiên).
// `ownerId` trình duyệt gửi lên chỉ để SO: trang được dựng cho người khác (tab cũ, đã đổi tài khoản) → từ chối,
// trình duyệt tải lại trang. Log lỗi chỉ ghi tên + mã lỗi: dữ liệu tịnh tâm không được vào log.

export type HealingResult = { ok: true } | { ok: false; reason: "owner" | "invalid" | "day" | "error"; message: string };

const OWNER_CHANGED: HealingResult = { ok: false, reason: "owner", message: "Bạn vừa đổi tài khoản. Mình tải lại trang nhé." };

/** Cảm xúc + ba điều biết ơn: ghi đè bản của hôm nay (giữ nguyên số vòng thở). */
export async function saveHealingLog(raw: unknown): Promise<HealingResult> {
  const user = await requireUser();
  const input = saveHealingLogInput.safeParse(raw);
  if (!input.success) return { ok: false, reason: "invalid", message: "Mỗi dòng biết ơn viết ngắn thôi nhé, dưới 200 ký tự." };
  if (input.data.ownerId !== user.id) return OWNER_CHANGED;

  const today = vnDay();
  if (input.data.day !== today) return { ok: false, reason: "day", message: "Đã sang ngày mới rồi. Tải lại trang để ghi cho hôm nay nhé." };

  const { mood, gratitude } = input.data;
  try {
    await db
      .insert(healingLogs)
      .values({ userId: user.id, day: today, mood, gratitude })
      .onConflictDoUpdate({ target: [healingLogs.userId, healingLogs.day], set: { mood, gratitude, updatedAt: new Date() } });
    // Xoá bộ nhớ đệm trang của trình duyệt: bấm "quay lại" về /heal không hiện bản cũ.
    revalidatePath("/heal");
    return { ok: true };
  } catch (error) {
    console.error("saveHealingLog: lỗi ghi", safeErrorInfo(error));
    return { ok: false, reason: "error", message: "Chưa lưu được. Mình sẽ thử lại khi bạn sửa tiếp." };
  }
}

/** Cộng số vòng thở vừa xong vào bản của hôm nay. */
export async function addBreathRounds(raw: unknown): Promise<HealingResult> {
  const user = await requireUser();
  const input = addBreathRoundsInput.safeParse(raw);
  if (!input.success) return { ok: false, reason: "invalid", message: "Số vòng thở không hợp lệ." };
  if (input.data.ownerId !== user.id) return OWNER_CHANGED;

  const { rounds } = input.data;
  try {
    await db
      .insert(healingLogs)
      .values({ userId: user.id, day: vnDay(), breathRounds: rounds })
      .onConflictDoUpdate({
        target: [healingLogs.userId, healingLogs.day],
        set: { breathRounds: sql`${healingLogs.breathRounds} + ${rounds}`, updatedAt: new Date() },
      });
    revalidatePath("/heal");
    return { ok: true };
  } catch (error) {
    console.error("addBreathRounds: lỗi ghi", safeErrorInfo(error));
    return { ok: false, reason: "error", message: "Chưa lưu được số vòng thở. Mình sẽ gửi lại ở vòng sau." };
  }
}
