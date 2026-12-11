// Quy tắc đồng bộ "không gian" giữa localStorage và máy chủ (docs/system-architecture.md mục "Đồng bộ trạng thái").
// Hàm thuần, không phụ thuộc React hay cơ sở dữ liệu — dùng được ở cả trình duyệt lẫn máy chủ, có test.

export const MAX_STICKY_NOTES = 30;
export const MAX_YOUTUBE_LINKS = 8;
export const MAX_STICKY_TEXT = 20_000;

/** Màu ghi chú dán. "" = kính tối mặc định; còn lại 5 màu như mockup. */
export const STICKY_COLORS = ["", "#f3b56c", "#e99c8c", "#a3cba6", "#8fc0f0", "#c9a6ee"] as const;
export type StickyColor = (typeof STICKY_COLORS)[number];

/** Hai phần đồng bộ riêng: cài đặt (bảng user_settings) và ghi chú dán (bảng sticky_notes). */
export type SyncPart = "settings" | "notes";

/**
 * Trạng thái đồng bộ của một phần, lưu cùng store trong localStorage.
 * - `dirty`: có thay đổi ở máy này chưa lưu lên máy chủ.
 * - `changedAt`: giờ máy này lúc đổi gần nhất (ms).
 * - `serverAt`: `updated_at` của bản trên máy chủ ở lần đồng bộ gần nhất (ms, 0 = chưa có bản nào).
 */
export type SyncMeta = { dirty: boolean; changedAt: number; serverAt: number };

export const CLEAN_SYNC: SyncMeta = { dirty: false, changedAt: 0, serverAt: 0 };
/**
 * Dữ liệu lưu từ trước khi có đồng bộ (store bản 1): coi như "đã đổi từ rất lâu" —
 * máy chủ chưa có gì thì đẩy lên, máy chủ đã có bản nào thì bản máy chủ thắng.
 */
export const LEGACY_SYNC: SyncMeta = { dirty: true, changedAt: 1, serverAt: 0 };

export type SpaceSettings = { sceneId: string; musicMood: string; volume: number; youtubeLinks: string[] };
export type SyncedNote = { text: string; x: number; y: number; w: number; h: number; color: StickyColor; open: boolean };

export type ServerNote = SyncedNote & { id: string };

/** Bản "không gian" của tôi trên máy chủ, nạp một lần khi mở app. */
export type ServerSpace = {
  userId: string;
  settings: SpaceSettings | null;
  settingsAt: number;
  notes: ServerNote[];
  notesAt: number;
};

/**
 * Kết quả lưu một phần (action ở server/actions/space.ts).
 * - `owner`: dữ liệu gửi lên thuộc người khác với phiên hiện tại (tab cũ, đã đổi tài khoản) → trình duyệt tải lại trang.
 * - `conflict`: bản máy chủ đã đổi kể từ lần đồng bộ trước (máy / tab khác vừa lưu) → không ghi, trả bản máy chủ để áp vào.
 */
export type SaveSpaceResult<T> =
  | { ok: true; updatedAt: number }
  | { ok: false; reason: "conflict"; updatedAt: number; data: T; message: string }
  | { ok: false; reason: "owner" | "invalid" | "error"; message: string };

/** Mốc phiên bản của phần ghi chú: `updated_at` lớn nhất (cả danh sách lưu một lượt); không còn tờ nào → 0. */
export const notesVersion = (updatedAts: Date[]) => updatedAts.reduce((max, d) => Math.max(max, d.getTime()), 0);

/** Chỉ ghi khi bản trình duyệt dựa vào (`baseAt` = serverAt lần đồng bộ trước) vẫn là bản hiện tại trên máy chủ. */
export const isBaseCurrent = (baseAt: number, currentAt: number) => baseAt === currentAt;

/**
 * Trạng thái đồng bộ sau một lần lưu. `sentChangedAt` = changedAt lúc gửi.
 * Lưu được → hết "chưa lưu" (trừ khi lại đổi trong lúc gửi). Xung đột → lấy bản máy chủ (trình duyệt áp `data` vào).
 * Lỗi khác → giữ nguyên để lần đổi sau gửi lại.
 */
export function metaAfterSave(meta: SyncMeta, sentChangedAt: number, result: SaveSpaceResult<unknown>): SyncMeta {
  if (result.ok) return { ...meta, dirty: meta.changedAt !== sentChangedAt, serverAt: result.updatedAt };
  if (result.reason === "conflict") return { ...CLEAN_SYNC, serverAt: result.updatedAt };
  return meta;
}

export type SyncDecision = "apply-server" | "push-local" | "none";

/**
 * Lúc mở app, với từng phần — so theo bản gốc (`meta.serverAt`), KHÔNG so giờ máy này với giờ máy chủ
 * (hai đồng hồ có thể lệch nhau vài phút):
 * - Máy này có thay đổi chưa lưu và máy chủ vẫn là đúng bản gốc → đẩy bản máy này lên.
 * - Máy chủ đã khác bản gốc (máy / tab khác đã lưu) → máy chủ thắng, kể cả khi máy này có thay đổi chưa lưu.
 * - Không có thay đổi chưa lưu, máy chủ vẫn y nguyên → không làm gì.
 */
export function decideSync(meta: SyncMeta, serverAt: number): SyncDecision {
  if (!isBaseCurrent(meta.serverAt, serverAt)) return "apply-server";
  return meta.dirty ? "push-local" : "none";
}

/**
 * Dữ liệu trong localStorage có phải của người đang đăng nhập không. `null` = chưa gắn với ai
 * (trình duyệt mới, hoặc dữ liệu từ trước khi có đồng bộ). Của người khác → bỏ, không đẩy lên tài khoản này.
 */
export const isSameOwner = (ownerId: string | null, userId: string) => ownerId === null || ownerId === userId;

const clampInt = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(Number.isFinite(n) ? n : min)));
const isStickyColor = (c: string): c is StickyColor => (STICKY_COLORS as readonly string[]).includes(c);

/** Ghi chú trong store → dạng gửi lên máy chủ (toạ độ số nguyên, màu lạ về mặc định). */
export function toSyncedNote(n: { text: string; x: number; y: number; w: number; h: number; color: string; open: boolean }): SyncedNote {
  return {
    text: n.text,
    x: clampInt(n.x, -5_000, 20_000),
    y: clampInt(n.y, -5_000, 20_000),
    w: clampInt(n.w, 40, 5_000),
    h: clampInt(n.h, 40, 5_000),
    color: isStickyColor(n.color) ? n.color : "",
    open: n.open,
  };
}
