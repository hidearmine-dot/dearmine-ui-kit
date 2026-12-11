import { saveLessonNote } from "@/server/actions/learn";

// Bản nháp ghi chú bài học, giữ trong bộ nhớ của tab (sống qua các lần đổi trang, mất khi tải lại trang).
// Vì sao cần: bấm Back, Next dựng lại trang từ bộ đệm với `initialBody` CŨ — nếu tin nó, gõ thêm một chữ là
// ghi đè bản mới hơn trên máy chủ. Chữ đã gõ ở tab này luôn mới hơn bản trong bộ đệm nên được ưu tiên.
// Lưu lên máy chủ đi lần lượt theo từng bài, để lượt gửi cũ không về sau ghi đè lượt mới.

type Draft = { text: string; unsaved: boolean };

export type SaveOutcome = { kind: "none" } | { kind: "saved" } | { kind: "error"; message: string };

export const RETRY_MESSAGE = "Chưa lưu được — mình sẽ thử lại.";

const drafts = new Map<string, Draft>();
const queues = new Map<string, Promise<unknown>>();

/** Chữ mở đầu của ô ghi chú: bản đã gõ ở tab này (nếu có) thắng bản máy chủ gửi kèm trang. */
export const draftOr = (lessonId: string, initialBody: string) => drafts.get(lessonId)?.text ?? initialBody;

export const hasUnsaved = (lessonId: string) => drafts.get(lessonId)?.unsaved ?? false;

/** Ghi lại chữ vừa gõ (chưa lưu). */
export function setDraft(lessonId: string, text: string) {
  drafts.set(lessonId, { text, unsaved: true });
}

async function push(lessonId: string): Promise<SaveOutcome> {
  const draft = drafts.get(lessonId);
  if (!draft?.unsaved) return { kind: "none" };
  const text = draft.text;
  try {
    const res = await saveLessonNote({ lessonId, body: text });
    if (!res.ok) return { kind: "error", message: res.message };
  } catch (error) {
    // Mất mạng / máy chủ không trả lời: giữ bản nháp (vẫn "chưa lưu") để thử lại.
    console.error("Lưu ghi chú bài học không được", error);
    return { kind: "error", message: RETRY_MESSAGE };
  }
  const now = drafts.get(lessonId);
  if (now?.text === text) now.unsaved = false;
  return { kind: "saved" };
}

/** Gửi bản nháp chưa lưu của một bài (xếp hàng sau lượt gửi trước của chính bài đó). */
export function saveDraft(lessonId: string): Promise<SaveOutcome> {
  const next = (queues.get(lessonId) ?? Promise.resolve()).then(() => push(lessonId));
  queues.set(lessonId, next);
  return next;
}

// Có mạng lại → gửi mọi bản nháp chưa lưu được, kể cả của bài đã rời đi lúc mất mạng.
if (typeof window !== "undefined") {
  window.addEventListener("online", () => drafts.forEach((d, id) => d.unsaved && void saveDraft(id)));
}
