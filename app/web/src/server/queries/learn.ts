import { and, asc, count, eq, gt, isNull, or } from "drizzle-orm";
import { db, type DbOrTx } from "@/db";
import { courses, lessonNotes, lessonProgress, lessons, quizQuestions } from "@/db/schema";
import type { CurrentUser } from "@/lib/auth";
import type { QuizKeyRow } from "@/lib/validation/learn";
import { getCourseForUser, neighbourLessons, type CourseDetail, type LessonRow, type LessonType } from "./courses";
import { LEARNABLE_LESSON } from "./learnable";

// Hàm ĐỌC cho phòng học và cho các action ghi tiến độ.
// Đáp án đúng của quiz (correct_index) chỉ đọc qua getQuizAnswerKey() trong action chấm bài — không bao giờ trả về trình duyệt.

/** Thứ tự câu: `sort`, rồi ngày tạo và id để hai câu trùng `sort` luôn đứng cố định (như trang soạn quiz). */
const QUESTION_ORDER = [asc(quizQuestions.sort), asc(quizQuestions.createdAt), asc(quizQuestions.id)] as const;

/** Câu hỏi gửi về trình duyệt: KHÔNG có correct_index. */
export type QuizQuestionView = { id: string; question: string; options: string[] };

/** Phần phòng học có ngay khi biết khoá + bài (đủ để quyết định 404 và vẽ mục lục): khoá, bài, bài trước / sau. */
export type LessonBasics = {
  course: CourseDetail;
  lesson: LessonRow & { index: number };
  prev: LessonRow | null;
  next: LessonRow | null;
};

/** Nội dung riêng của bài (link gốc, ghi chú của tôi, câu hỏi) — tải sau, trong <Suspense>. */
export type LessonContent = {
  sourceUrl: string | null;
  note: string;
  quiz: { questions: QuizQuestionView[]; bestScore: number | null } | null;
};

/** Bài phải thuộc đúng khoá trong đường dẫn (đổi lessonId sang bài khoá khác → null → 404). */
export async function getLessonBasics(slug: string, lessonId: string, user: CurrentUser): Promise<LessonBasics | null> {
  const course = await getCourseForUser(slug, user);
  if (!course) return null;
  const index = course.lessons.findIndex((l) => l.id === lessonId);
  if (index < 0) return null;
  const { prev, next } = neighbourLessons(course.lessons, lessonId);
  return { course, lesson: { ...course.lessons[index], index }, prev, next };
}

/** Nội dung một bài cho người của phiên. Chỉ gọi sau khi `getLessonBasics` đã xác nhận bài này tôi được học. */
export async function getLessonContent(lessonId: string, type: LessonType, userId: string): Promise<LessonContent> {
  const [[source], [note], [progress], questions] = await Promise.all([
    db.select({ sourceUrl: lessons.sourceUrl }).from(lessons).where(eq(lessons.id, lessonId)).limit(1),
    db
      .select({ body: lessonNotes.body })
      .from(lessonNotes)
      .where(and(eq(lessonNotes.userId, userId), eq(lessonNotes.lessonId, lessonId)))
      .limit(1),
    db
      .select({ quizScore: lessonProgress.quizScore })
      .from(lessonProgress)
      .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.lessonId, lessonId)))
      .limit(1),
    type === "quiz"
      ? db
          .select({ id: quizQuestions.id, question: quizQuestions.question, options: quizQuestions.options })
          .from(quizQuestions)
          .where(eq(quizQuestions.lessonId, lessonId))
          .orderBy(...QUESTION_ORDER)
      : Promise.resolve([] as QuizQuestionView[]),
  ]);
  return {
    sourceUrl: source?.sourceUrl ?? null,
    note: note?.body ?? "",
    quiz: type === "quiz" ? { questions, bestScore: progress?.quizScore ?? null } : null,
  };
}

export type AccessibleLesson = { id: string; courseId: string; slug: string; type: LessonRow["type"]; sort: number };

/** Bài mà người này được học: khoá chưa xoá, đã xuất bản (hoặc người này là Admin), bài không bị ẩn (bài tập chưa có câu hỏi). null nếu không. */
export async function findLessonForUser(lessonId: string, user: CurrentUser): Promise<AccessibleLesson | null> {
  const [row] = await db
    .select({ id: lessons.id, courseId: lessons.courseId, type: lessons.type, sort: lessons.sort, slug: courses.slug, status: courses.status })
    .from(lessons)
    .innerJoin(courses, and(eq(courses.id, lessons.courseId), isNull(courses.deletedAt)))
    .where(and(eq(lessons.id, lessonId), LEARNABLE_LESSON))
    .limit(1);
  if (!row) return null;
  if (row.status !== "published" && user.role !== "admin") return null;
  return { id: row.id, courseId: row.courseId, slug: row.slug, type: row.type, sort: row.sort };
}

/** Đáp án đúng kèm id câu và số lựa chọn (để chấm theo id). CHỈ gọi trong action chấm bài ở máy chủ. */
export async function getQuizAnswerKey(lessonId: string): Promise<QuizKeyRow[]> {
  const rows = await db
    .select({ id: quizQuestions.id, correctIndex: quizQuestions.correctIndex, options: quizQuestions.options })
    .from(quizQuestions)
    .where(eq(quizQuestions.lessonId, lessonId))
    .orderBy(...QUESTION_ORDER);
  return rows.map((r) => ({ id: r.id, correctIndex: r.correctIndex, optionCount: r.options.length }));
}

/** Bài kế tiếp trong khoá theo (sort, id) — bài trùng `sort` không bị bỏ qua — hoặc null nếu đây là bài cuối. */
export async function findNextLessonId(courseId: string, sort: number, lessonId: string): Promise<string | null> {
  const after = or(gt(lessons.sort, sort), and(eq(lessons.sort, sort), gt(lessons.id, lessonId)));
  const [next] = await db
    .select({ id: lessons.id })
    .from(lessons)
    .where(and(eq(lessons.courseId, courseId), after, LEARNABLE_LESSON))
    .orderBy(asc(lessons.sort), asc(lessons.id))
    .limit(1);
  return next?.id ?? null;
}

/** Tôi đã xong đủ mọi bài của khoá chưa. Truyền giao dịch đang mở để thấy cả dòng tiến độ vừa ghi trong giao dịch đó. */
export async function isCourseDone(courseId: string, userId: string, executor: DbOrTx = db): Promise<boolean> {
  const [[total], [done]] = await Promise.all([
    executor.select({ n: count() }).from(lessons).where(and(eq(lessons.courseId, courseId), LEARNABLE_LESSON)),
    executor
      .select({ n: count() })
      .from(lessonProgress)
      .innerJoin(lessons, eq(lessons.id, lessonProgress.lessonId))
      .where(and(eq(lessonProgress.courseId, courseId), eq(lessonProgress.userId, userId), LEARNABLE_LESSON)),
  ]);
  return total.n > 0 && done.n >= total.n;
}
