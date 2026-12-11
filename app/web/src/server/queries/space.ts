import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { stickyNotes, userSettings } from "@/db/schema";
import type { CurrentUser } from "@/lib/auth";
import { notesVersion, STICKY_COLORS, type ServerNote, type ServerSpace, type SpaceSettings, type StickyColor } from "@/lib/space-sync";

// Hàm ĐỌC "không gian" của tôi: cài đặt cảnh / nhạc / link YouTube và ghi chú dán.
// Nạp một lần trong app/(space)/layout.tsx; trình duyệt so với bản trong localStorage (lib/space-sync.ts).
// Hai hàm đổi dạng bên dưới dùng chung với action lưu (trả bản máy chủ khi xung đột).

const asColor = (c: string): StickyColor => ((STICKY_COLORS as readonly string[]).includes(c) ? (c as StickyColor) : "");

type SettingsRow = typeof userSettings.$inferSelect;
type NoteRow = typeof stickyNotes.$inferSelect;

export const toServerSettings = (row: SettingsRow | undefined): SpaceSettings | null =>
  row ? { sceneId: row.sceneId, musicMood: row.musicMood, volume: row.musicVolume, youtubeLinks: row.youtubeLinks } : null;

export const toServerNotes = (rows: NoteRow[]): ServerNote[] =>
  rows.map((n) => ({ id: n.id, text: n.body, x: n.x, y: n.y, w: n.w, h: n.h, color: asColor(n.color), open: n.isOpen }));

/** Thứ tự ghi chú: như lúc lưu (created_at tăng dần theo thứ tự trên màn hình). */
export const notesOrder = [asc(stickyNotes.createdAt), asc(stickyNotes.id)];

export async function getMySpace(user: CurrentUser): Promise<ServerSpace> {
  const [[settings], notes] = await Promise.all([
    db.select().from(userSettings).where(eq(userSettings.userId, user.id)).limit(1),
    db.select().from(stickyNotes).where(eq(stickyNotes.userId, user.id)).orderBy(...notesOrder),
  ]);

  return {
    userId: user.id,
    settings: toServerSettings(settings),
    settingsAt: settings?.updatedAt.getTime() ?? 0,
    notes: toServerNotes(notes),
    notesAt: notesVersion(notes.map((n) => n.updatedAt)),
  };
}
