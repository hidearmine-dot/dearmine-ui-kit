"use server";

import { and, eq, gt } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { focusSessions } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { safeErrorInfo } from "@/lib/safe-error";
import { DURATION } from "@/lib/pomodoro";
import { logFocusSessionInput } from "@/lib/validation/stats";

// Action GHI của đồng hồ tập trung. Khuôn: requireUser → Zod → ghi → revalidate → { ok }.

const FOCUS_MINUTES = DURATION.focus / 60;
/**
 * Hai phiên tập trung của một người cách nhau ít nhất 25 + 5 phút; mở hai tab cùng chạy đồng hồ thì chỉ ghi một phiên.
 * Lấy khoảng 20 phút cho rộng tay (đồng hồ trình duyệt chạy chậm khi tab bị ẩn).
 */
const MIN_GAP_MS = 20 * 60 * 1000;

export type LogFocusSessionResult = { ok: true; logged: boolean } | { ok: false; message: string };

/** Hết một phiên tập trung 25 phút → ghi một `focus_sessions` (tính vào chuỗi ngày, không tính vào giờ học). */
export async function logFocusSession(raw: unknown): Promise<LogFocusSessionResult> {
  const user = await requireUser();
  const input = logFocusSessionInput.safeParse(raw);
  if (!input.success) return { ok: false, message: "Chưa ghi được phiên tập trung. Bạn tải lại trang rồi thử nhé." };

  try {
    const now = new Date();
    const [recent] = await db
      .select({ id: focusSessions.id })
      .from(focusSessions)
      .where(and(eq(focusSessions.userId, user.id), eq(focusSessions.kind, "focus"), gt(focusSessions.endedAt, new Date(now.getTime() - MIN_GAP_MS))))
      .limit(1);
    if (recent) return { ok: true, logged: false };

    await db.insert(focusSessions).values({ userId: user.id, kind: input.data.kind, minutes: FOCUS_MINUTES, endedAt: now });
    // Chuỗi ngày ở cụm trên (layout) và số phiên ở trang chủ vẽ lại theo.
    revalidatePath("/", "layout");
    return { ok: true, logged: true };
  } catch (error) {
    console.error("logFocusSession: lỗi ghi phiên tập trung", safeErrorInfo(error));
    return { ok: false, message: "Chưa ghi được phiên tập trung vào chuỗi ngày. Bạn kiểm tra mạng nhé." };
  }
}
