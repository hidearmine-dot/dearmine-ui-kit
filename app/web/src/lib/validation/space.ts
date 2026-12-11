import { z } from "zod";
import { MOODS } from "@/data/music";
import { SCENES } from "@/data/scenes";
import { parseYoutube } from "@/lib/embed-url";
import { MAX_STICKY_NOTES, MAX_STICKY_TEXT, MAX_YOUTUBE_LINKS, STICKY_COLORS } from "@/lib/space-sync";

// Dữ liệu "không gian" trình duyệt gửi lên để đồng bộ giữa các máy (bảng user_settings, sticky_notes).

const MAX_LINK_LENGTH = 2_000;

const sceneIds = SCENES.map((s) => s.id) as [string, ...string[]];
const moodIds = MOODS.map((m) => m.id) as [string, ...string[]];

/**
 * Kèm theo mọi lần lưu:
 * - `ownerId`: người sở hữu dữ liệu trong trình duyệt. Action chỉ SO với người của phiên (lệch → từ chối),
 *   không dùng để lọc hay ghi — ghi luôn theo user id của phiên.
 * - `baseAt`: updated_at của bản máy chủ ở lần đồng bộ trước (0 = chưa có). Bản máy chủ đã khác → từ chối, trả bản mới.
 */
const syncGuard = {
  ownerId: z.uuid(),
  baseAt: z.int().min(0),
};

export const saveUserSettingsInput = z.object({
  ...syncGuard,
  sceneId: z.enum(sceneIds),
  musicMood: z.enum(moodIds),
  volume: z.number().min(0).max(1),
  youtubeLinks: z
    .array(z.string().max(MAX_LINK_LENGTH).refine((link) => parseYoutube(link) !== null))
    .max(MAX_YOUTUBE_LINKS),
});

/** Toạ độ và cỡ tính bằng px (số nguyên). Biên rộng để không chặn màn hình lớn, chỉ chặn số vô lý. */
const px = (min: number, max: number) => z.int().min(min).max(max);

export const stickyNoteInput = z.object({
  text: z.string().max(MAX_STICKY_TEXT),
  x: px(-5_000, 20_000),
  y: px(-5_000, 20_000),
  w: px(40, 5_000),
  h: px(40, 5_000),
  color: z.enum(STICKY_COLORS),
  open: z.boolean(),
});

/** Cả danh sách ghi chú của tôi, đúng thứ tự (máy chủ thay toàn bộ bằng danh sách này). */
export const saveStickyNotesInput = z.object({
  ...syncGuard,
  notes: z.array(stickyNoteInput).max(MAX_STICKY_NOTES),
});
