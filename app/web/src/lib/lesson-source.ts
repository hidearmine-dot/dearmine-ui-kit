import { toEmbed, type Embed, type EmbedKind } from "./embed-url";

// Link của bài học ↔ loại bài. Dùng chung cho form soạn bài (trình duyệt) và action lưu bài (máy chủ).

export type LessonType = "video" | "slides" | "doc" | "sheet" | "quiz";
export type LinkLessonType = Exclude<LessonType, "quiz">;

/**
 * Loại bài hợp với từng kiểu link (docs/project-overview-pdr.md "Loại bài học").
 * File trên Drive không biết là video, PowerPoint/PDF hay tài liệu → Admin tự chọn một trong ba.
 */
export const TYPES_FOR_KIND: Record<EmbedKind, readonly LinkLessonType[]> = {
  video: ["video"],
  slides: ["slides"],
  doc: ["doc"],
  sheet: ["sheet"],
  file: ["video", "slides", "doc"],
};

export type LessonSourceCheck =
  | { ok: true; embed: Embed; type: LinkLessonType }
  | { ok: false; reason: "invalid-link" | "pick-type" | "type-mismatch"; embed: Embed | null; message: string };

export const INVALID_LINK_MESSAGE = "Link này không phải YouTube, Google Drive, Docs, Sheets hay Slides. Thử dán lại nhé.";

/**
 * Kiểm link + loại bài. `type` rỗng: link tự biết loại thì điền luôn; file Drive thì bắt chọn.
 * Link sai → không cho lưu.
 */
export function checkLessonSource(rawUrl: string, type: LinkLessonType | null): LessonSourceCheck {
  const embed = toEmbed(rawUrl);
  if (!embed) return { ok: false, reason: "invalid-link", embed: null, message: INVALID_LINK_MESSAGE };

  const allowed = TYPES_FOR_KIND[embed.kind];
  if (type === null) {
    if (allowed.length === 1) return { ok: true, embed, type: allowed[0] };
    return { ok: false, reason: "pick-type", embed, message: "Đây là file trên Google Drive. Bạn chọn giúp mình đây là video, slide hay tài liệu nhé." };
  }
  if (!allowed.includes(type)) {
    return { ok: false, reason: "type-mismatch", embed, message: "Loại bài không khớp với link. Chọn lại loại bài hoặc dán link khác nhé." };
  }
  return { ok: true, embed, type };
}

/**
 * Link nhúng để hiển thị bài: file Drive mà bài là video vẫn dùng khung tối như video YouTube
 * (giống embedForResource ở Kho học liệu). Bài tập hoặc chưa có link → null.
 */
export function embedForLesson(rawUrl: string | null, type: LessonType): Embed | null {
  if (type === "quiz" || !rawUrl) return null;
  const embed = toEmbed(rawUrl);
  if (!embed) return null;
  return type === "video" ? { ...embed, kind: "video" } : embed;
}
