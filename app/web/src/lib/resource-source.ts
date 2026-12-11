import { toEmbed, type Embed, type EmbedKind } from "./embed-url";
import { INVALID_LINK_MESSAGE } from "./lesson-source";

// Link của tài liệu trong Kho học liệu ↔ loại tài liệu. Dùng chung cho form Admin (trình duyệt) và action lưu (máy chủ).
// Cùng khuôn với lib/lesson-source.ts (bài học), chỉ khác tập loại.

export const RESOURCE_TYPES = ["pdf", "slides", "video", "doc", "sheet"] as const;
export type ResourceType = (typeof RESOURCE_TYPES)[number];

/** Tên loại ở thẻ xem trước (như A.typeName của mockup). */
export const RESOURCE_TYPE_NAME: Record<ResourceType, string> = { pdf: "PDF", slides: "Slide", video: "Video", doc: "Tài liệu", sheet: "Bảng tính" };
/** Tên loại ở hàng nút lọc (như mảng `types` của mockup). */
export const RESOURCE_FILTER_NAME: Record<ResourceType, string> = { pdf: "PDF", slides: "Slide", video: "Video", doc: "Docs", sheet: "Sheets" };

/**
 * Loại tài liệu hợp với từng kiểu link. File trên Drive không biết là PDF, PowerPoint hay video
 * → Admin tự chọn một trong ba (giống form bài học).
 */
export const RESOURCE_TYPES_FOR_KIND: Record<EmbedKind, readonly ResourceType[]> = {
  video: ["video"],
  slides: ["slides"],
  doc: ["doc"],
  sheet: ["sheet"],
  file: ["pdf", "slides", "video"],
};

export type ResourceSourceCheck =
  | { ok: true; embed: Embed; type: ResourceType }
  | { ok: false; reason: "invalid-link" | "pick-type" | "type-mismatch"; embed: Embed | null; message: string };

/** Kiểm link + loại. `type` rỗng: link tự biết loại thì điền luôn; file Drive thì bắt chọn. Link sai → không cho lưu. */
export function checkResourceSource(rawUrl: string, type: ResourceType | null): ResourceSourceCheck {
  const embed = toEmbed(rawUrl);
  if (!embed) return { ok: false, reason: "invalid-link", embed: null, message: INVALID_LINK_MESSAGE };

  const allowed = RESOURCE_TYPES_FOR_KIND[embed.kind];
  if (type === null) {
    if (allowed.length === 1) return { ok: true, embed, type: allowed[0] };
    return { ok: false, reason: "pick-type", embed, message: "Đây là file trên Google Drive. Bạn chọn giúp mình đây là PDF, slide hay video nhé." };
  }
  if (!allowed.includes(type)) {
    return { ok: false, reason: "type-mismatch", embed, message: "Loại tài liệu không khớp với link. Chọn lại loại hoặc dán link khác nhé." };
  }
  return { ok: true, embed, type };
}

/** Link nhúng để hiển thị: file Drive loại video vẫn dùng khung tối như video YouTube. */
export function embedForResource(rawUrl: string, type: ResourceType): Embed | null {
  const embed = toEmbed(rawUrl);
  if (!embed) return null;
  return type === "video" ? { ...embed, kind: "video" } : embed;
}

/** Màu icon theo loại: mockup đặt tên class `t-pptx` cho slide. */
export function resourceColorClass(type: ResourceType): string {
  return `t-${type === "slides" ? "pptx" : type}`;
}

/** "YYYY-MM-DD" → "dd/mm" (cột ngày của mockup). */
export function shortDate(day: string): string {
  return `${day.slice(8, 10)}/${day.slice(5, 7)}`;
}
