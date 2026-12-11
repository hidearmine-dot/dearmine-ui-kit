import { z } from "zod";
import { MAX_QUIZ_QUESTIONS } from "./admin-courses";

// Dữ liệu trình duyệt gửi lên các action của phòng học. Giới hạn độ dài theo docs/system-architecture.md mục "Bảo mật".

export const lessonIdSchema = z.uuid();

export const completeLessonInput = z.object({ lessonId: lessonIdSchema });

/** Mỗi câu gửi kèm id câu hỏi và chỉ số lựa chọn (0–5, vì quiz có 2–6 lựa chọn) — chấm theo id, không theo vị trí. */
export const submitQuizInput = z.object({
  lessonId: lessonIdSchema,
  answers: z
    .array(z.object({ questionId: z.uuid(), answer: z.int().min(0).max(5) }))
    .min(1)
    .max(MAX_QUIZ_QUESTIONS),
});

export type QuizAnswerInput = z.infer<typeof submitQuizInput>["answers"][number];
/** Đáp án đúng của một câu đang có trong cơ sở dữ liệu (chỉ dùng ở máy chủ). */
export type QuizKeyRow = { id: string; correctIndex: number; optionCount: number };

/**
 * Xếp câu trả lời theo đúng thứ tự đáp án hiện tại (để chấm bằng `gradeQuiz`).
 * null khi bộ câu trình duyệt gửi lệch với bộ câu hiện tại — Admin vừa thêm / xoá / đổi câu lúc học viên đang làm:
 * thiếu câu, thừa câu, trùng câu, hoặc chọn lựa chọn không còn tồn tại.
 */
export function alignQuizAnswers(key: readonly QuizKeyRow[], answers: readonly QuizAnswerInput[]): number[] | null {
  if (key.length === 0 || answers.length !== key.length) return null;
  const byId = new Map<string, number>();
  for (const a of answers) {
    if (byId.has(a.questionId)) return null;
    byId.set(a.questionId, a.answer);
  }
  const aligned: number[] = [];
  for (const q of key) {
    const answer = byId.get(q.id);
    if (answer === undefined || answer >= q.optionCount) return null;
    aligned.push(answer);
  }
  return aligned;
}

export const MAX_NOTE_LENGTH = 20_000;
export const saveLessonNoteInput = z.object({
  lessonId: lessonIdSchema,
  body: z.string().max(MAX_NOTE_LENGTH),
});
