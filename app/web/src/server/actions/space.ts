"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { stickyNotes, userSettings, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { safeErrorInfo } from "@/lib/safe-error";
import { isBaseCurrent, notesVersion, type SaveSpaceResult, type ServerNote, type SpaceSettings } from "@/lib/space-sync";
import { saveStickyNotesInput, saveUserSettingsInput } from "@/lib/validation/space";
import { notesOrder, toServerNotes, toServerSettings } from "@/server/queries/space";

// Action GHI "không gian" của tôi — trình duyệt gọi sau 1 giây không thao tác (components/shell/use-space-sync.ts).
// Luôn ghi theo user id của phiên. Hai chốt chặn trước khi ghi:
// 1. `ownerId` gửi lên khác người của phiên (tab cũ sau khi đổi tài khoản) → từ chối, trình duyệt tải lại.
// 2. `baseAt` khác bản hiện tại trên máy chủ (máy / tab khác vừa lưu) → không ghi đè, trả bản máy chủ.
// Giữ khoá dòng `users` của chính người đó suốt giao dịch để hai lần lưu cùng lúc không cùng lọt qua chốt 2.
// Không revalidatePath: không trang nào vẽ dữ liệu này ở máy chủ ngoài lần nạp đầu trong layout.

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const OWNER_CHANGED = { ok: false, reason: "owner", message: "Bạn vừa đổi tài khoản. Mình tải lại trang nhé." } as const;

/** Xếp hàng các lần lưu "không gian" của cùng một người (không chặn bảng khác trỏ tới dòng này). */
const lockUser = (tx: Tx, userId: string) => tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("no key update");

/** Cảnh, tâm trạng nhạc, âm lượng, 8 link YouTube gần nhất. */
export async function saveUserSettings(raw: unknown): Promise<SaveSpaceResult<SpaceSettings | null>> {
  const user = await requireUser();
  const input = saveUserSettingsInput.safeParse(raw);
  if (!input.success) return { ok: false, reason: "invalid", message: "Cài đặt không hợp lệ nên chưa lưu lên máy chủ." };
  if (input.data.ownerId !== user.id) return OWNER_CHANGED;

  const { baseAt, sceneId, musicMood, volume, youtubeLinks } = input.data;
  const now = new Date();
  const values = { sceneId, musicMood, musicVolume: volume, youtubeLinks, updatedAt: now };
  try {
    return await db.transaction(async (tx): Promise<SaveSpaceResult<SpaceSettings | null>> => {
      await lockUser(tx, user.id);
      const [current] = await tx.select().from(userSettings).where(eq(userSettings.userId, user.id)).limit(1);
      const currentAt = current?.updatedAt.getTime() ?? 0;
      if (!isBaseCurrent(baseAt, currentAt)) {
        return { ok: false, reason: "conflict", updatedAt: currentAt, data: toServerSettings(current), message: "Cài đặt vừa đổi ở máy khác. Mình đã lấy bản mới nhất." };
      }
      await tx
        .insert(userSettings)
        .values({ userId: user.id, ...values })
        .onConflictDoUpdate({ target: userSettings.userId, set: values });
      return { ok: true, updatedAt: now.getTime() };
    });
  } catch (error) {
    console.error("saveUserSettings: lỗi ghi", safeErrorInfo(error));
    return { ok: false, reason: "error", message: "Chưa lưu được cài đặt lên máy chủ. Mình sẽ thử lại khi bạn đổi tiếp." };
  }
}

/**
 * Cả danh sách ghi chú dán của tôi (tối đa 30 tờ): thay toàn bộ trong một giao dịch — chỉ khi trình duyệt
 * đang dựa trên đúng bản hiện tại. Mã tờ do máy chủ sinh, không nhận mã từ trình duyệt.
 */
export async function saveStickyNotes(raw: unknown): Promise<SaveSpaceResult<ServerNote[]>> {
  const user = await requireUser();
  const input = saveStickyNotesInput.safeParse(raw);
  if (!input.success) return { ok: false, reason: "invalid", message: "Ghi chú quá dài hoặc quá 30 tờ nên chưa lưu lên máy chủ." };
  if (input.data.ownerId !== user.id) return OWNER_CHANGED;

  const now = new Date();
  // created_at tăng dần 1ms theo thứ tự để lần nạp sau xếp đúng như trên màn hình
  const rows = input.data.notes.map((n, i) => ({
    userId: user.id,
    body: n.text,
    x: n.x,
    y: n.y,
    w: n.w,
    h: n.h,
    color: n.color,
    isOpen: n.open,
    createdAt: new Date(now.getTime() + i),
    updatedAt: now,
  }));
  try {
    return await db.transaction(async (tx): Promise<SaveSpaceResult<ServerNote[]>> => {
      await lockUser(tx, user.id);
      const current = await tx.select().from(stickyNotes).where(eq(stickyNotes.userId, user.id)).orderBy(...notesOrder);
      const currentAt = notesVersion(current.map((n) => n.updatedAt));
      if (!isBaseCurrent(input.data.baseAt, currentAt)) {
        return { ok: false, reason: "conflict", updatedAt: currentAt, data: toServerNotes(current), message: "Ghi chú vừa được sửa ở máy khác. Mình đã lấy bản mới nhất." };
      }
      await tx.delete(stickyNotes).where(eq(stickyNotes.userId, user.id));
      if (rows.length) await tx.insert(stickyNotes).values(rows);
      // Không còn tờ nào thì bản máy chủ là "rỗng" (0), khớp notesVersion.
      return { ok: true, updatedAt: rows.length ? now.getTime() : 0 };
    });
  } catch (error) {
    console.error("saveStickyNotes: lỗi ghi", safeErrorInfo(error));
    return { ok: false, reason: "error", message: "Chưa lưu được ghi chú lên máy chủ. Mình sẽ thử lại khi bạn sửa tiếp." };
  }
}
