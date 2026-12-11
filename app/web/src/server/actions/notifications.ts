"use server";

import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { safeErrorInfo } from "@/lib/safe-error";
import { isInternalLink } from "@/lib/assignment-rules";
import { notificationIdInput } from "@/lib/validation/work";
import { countUnreadNotifications, getNotificationFeed, type NotificationFeed } from "@/server/queries/work";
import { fail, SAVE_FAILED, type Fail } from "./admin-helpers";

// Action của chuông thông báo. Mọi câu đọc / ghi đều kèm `user_id = người của phiên`: không ai đọc hay đánh dấu thông báo của người khác.
// Chuông nằm trong lớp không gian (layout không chạy lại khi đổi trang) nên tự gọi `loadNotifications` để lấy số mới.

/** Số chưa đọc + 20 thông báo gần nhất của tôi. */
export async function loadNotifications(): Promise<({ ok: true } & NotificationFeed) | Fail> {
  const user = await requireUser();
  try {
    return { ok: true, ...(await getNotificationFeed(user.id)) };
  } catch (error) {
    console.error("loadNotifications: lỗi đọc thông báo", safeErrorInfo(error));
    return fail("Chưa tải được thông báo. Bạn thử lại nhé.");
  }
}

/** Bấm một thông báo: đánh dấu đã đọc, trả về nơi cần tới (chỉ đường dẫn trong app). */
export async function openNotification(raw: unknown): Promise<{ ok: true; link: string | null; unread: number } | Fail> {
  const user = await requireUser();
  const input = notificationIdInput.safeParse(raw);
  if (!input.success) return fail("Không tìm thấy thông báo này. Tải lại trang nhé.");
  try {
    const mine = and(eq(notifications.id, input.data.id), eq(notifications.userId, user.id));
    const [row] = await db.select({ link: notifications.link }).from(notifications).where(mine).limit(1);
    if (!row) return fail("Không tìm thấy thông báo này. Tải lại trang nhé.");
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(and(mine, isNull(notifications.readAt)));
    return { ok: true, link: isInternalLink(row.link) ? row.link : null, unread: await countUnreadNotifications(user.id) };
  } catch (error) {
    console.error("openNotification: lỗi đánh dấu đã đọc", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/** "Đánh dấu đã đọc hết": mọi thông báo chưa đọc của tôi. */
export async function markAllNotificationsRead(): Promise<({ ok: true } & NotificationFeed) | Fail> {
  const user = await requireUser();
  try {
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));
    return { ok: true, ...(await getNotificationFeed(user.id)) };
  } catch (error) {
    console.error("markAllNotificationsRead: lỗi đánh dấu đã đọc", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}
