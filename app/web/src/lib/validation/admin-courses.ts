import { z } from "zod";
import { MAX_SLUG_LENGTH } from "@/lib/slug";

// Dữ liệu trình duyệt gửi lên các action quản trị khoá học. Giới hạn độ dài theo docs/system-architecture.md mục "Bảo mật".

export const MAX_NAME_LENGTH = 200;
export const MAX_DESCRIPTION_LENGTH = 2_000;
export const MAX_URL_LENGTH = 2_000;
export const MAX_QUESTION_LENGTH = 1_000;
export const MAX_OPTION_LENGTH = 300;
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 6;
/** Số câu tối đa của một bài tập — khớp giới hạn số câu trả lời lúc nộp bài (`submitQuizInput` ở lib/validation/learn.ts). */
export const MAX_QUIZ_QUESTIONS = 100;
export const MAX_LESSON_MINUTES = 600;

const id = z.uuid();
const name = z.string().trim().min(1).max(MAX_NAME_LENGTH);

export const idInput = z.object({ id });

export const courseInfoInput = z.object({
  id,
  title: name,
  description: z.string().trim().max(MAX_DESCRIPTION_LENGTH),
  categoryId: id.nullable(),
  teacherName: z.string().trim().max(MAX_NAME_LENGTH),
  coverHue: z.int().min(0).max(359),
  /** rỗng → sinh từ tên; có chữ → chuẩn hoá lại bằng slugify ở action */
  slug: z.string().trim().max(MAX_SLUG_LENGTH * 2),
});

export const addChapterInput = z.object({ courseId: id, title: name });
export const renameInput = z.object({ id, title: name });

export const courseOrderInput = z.object({
  courseId: id,
  order: z.array(z.object({ chapterId: id, lessonIds: z.array(id).max(500) })).max(200),
});

export const lessonInput = z.object({
  /** rỗng = bài mới */
  id: id.nullable(),
  chapterId: id,
  title: name,
  type: z.enum(["video", "slides", "doc", "sheet", "quiz"]),
  sourceUrl: z.string().trim().max(MAX_URL_LENGTH),
  minutes: z.int().min(1).max(MAX_LESSON_MINUTES),
});

export const quizQuestionInput = z
  .object({
    /** rỗng = câu mới */
    id: id.nullable(),
    lessonId: id,
    question: z.string().trim().min(1).max(MAX_QUESTION_LENGTH),
    options: z.array(z.string().trim().min(1).max(MAX_OPTION_LENGTH)).min(MIN_OPTIONS).max(MAX_OPTIONS),
    correctIndex: z.int().min(0).max(MAX_OPTIONS - 1),
  })
  .refine((q) => q.correctIndex < q.options.length, { path: ["correctIndex"] });

export const categoryNameInput = z.object({ name });
export const renameCategoryInput = z.object({ id, name });
export const categoryOrderInput = z.object({ ids: z.array(id).min(1).max(200) });
