import { and, asc, count, countDistinct, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, chapters, courses, lessonProgress, lessons, quizQuestions } from "@/db/schema";
import type { LessonType } from "@/lib/lesson-source";
import { LEARNABLE_LESSON } from "./learnable";

// Hàm ĐỌC cho màn quản trị khoá học. CHỈ gọi sau requireAdmin(): dữ liệu có đáp án đúng của quiz.

export type CourseStatus = "draft" | "published";

export type AdminCourseRow = {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  coverHue: number;
  status: CourseStatus;
  lessonCount: number;
  /** số người đã xong đủ mọi bài */
  finishedCount: number;
};

const lessonCountSql = sql<number>`(select count(*) from ${lessons} where ${lessons.courseId} = ${courses.id})::int`;
// "Đã xong" tính như học viên thấy: bỏ bài tập chưa có câu hỏi của khoá đang đăng (LEARNABLE_LESSON).
const finishedCountSql = sql<number>`(select count(*) from (
    select ${lessonProgress.userId} from ${lessonProgress} inner join ${lessons} on ${lessons.id} = ${lessonProgress.lessonId}
    where ${lessonProgress.courseId} = ${courses.id} and ${LEARNABLE_LESSON}
    group by ${lessonProgress.userId}
    having count(*) >= (select count(*) from ${lessons} where ${lessons.courseId} = ${courses.id} and ${LEARNABLE_LESSON})
  ) finished)::int`;

/** Bảng khoá ở /admin/courses: mọi khoá chưa xoá, mới tạo lên đầu. */
export async function listCoursesForAdmin(): Promise<AdminCourseRow[]> {
  return db
    .select({
      id: courses.id,
      slug: courses.slug,
      title: courses.title,
      category: categories.name,
      coverHue: courses.coverHue,
      status: courses.status,
      lessonCount: lessonCountSql,
      finishedCount: finishedCountSql,
    })
    .from(courses)
    .leftJoin(categories, eq(categories.id, courses.categoryId))
    .where(isNull(courses.deletedAt))
    .orderBy(desc(courses.createdAt), asc(courses.title));
}

export type AdminCategory = { id: string; name: string; courseCount: number };

/** Chủ đề theo thứ tự, kèm số khoá (chưa xoá) đang dùng — còn khoá thì không cho xoá. */
export async function listCategoriesForAdmin(): Promise<AdminCategory[]> {
  // Nối bảng (không dùng truy vấn con): truy vấn một bảng thì Drizzle bỏ tên bảng trước cột, so sánh trong truy vấn con sẽ sai.
  return db
    .select({ id: categories.id, name: categories.name, courseCount: count(courses.id) })
    .from(categories)
    .leftJoin(courses, and(eq(courses.categoryId, categories.id), isNull(courses.deletedAt)))
    .groupBy(categories.id)
    .orderBy(asc(categories.sort), asc(categories.name));
}

export type AdminQuizQuestion = { id: string; question: string; options: string[]; correctIndex: number };
export type AdminLesson = {
  id: string;
  chapterId: string;
  title: string;
  type: LessonType;
  sourceUrl: string | null;
  minutes: number;
  /** số người đã xong bài này — xoá bài là mất giờ học và ghi chú của họ ở bài đó */
  learnerCount: number;
  questions: AdminQuizQuestion[];
};
/** `learnerCount`: số người đã xong ít nhất một bài của chương. */
export type AdminChapter = { id: string; title: string; learnerCount: number; lessons: AdminLesson[] };
export type AdminCourse = {
  id: string;
  slug: string;
  title: string;
  description: string;
  categoryId: string | null;
  teacherName: string;
  coverHue: number;
  status: CourseStatus;
  publishedAt: Date | null;
  updatedAt: Date;
  chapters: AdminChapter[];
};

/** Một khoá để soạn: thông tin, chương, bài (kèm link gốc), câu hỏi quiz (kèm đáp án). null nếu không có hoặc đã xoá. */
export async function getCourseForAdmin(courseId: string): Promise<AdminCourse | null> {
  const [course] = await db
    .select({
      id: courses.id,
      slug: courses.slug,
      title: courses.title,
      description: courses.description,
      categoryId: courses.categoryId,
      teacherName: courses.teacherName,
      coverHue: courses.coverHue,
      status: courses.status,
      publishedAt: courses.publishedAt,
      updatedAt: courses.updatedAt,
    })
    .from(courses)
    .where(and(eq(courses.id, courseId), isNull(courses.deletedAt)))
    .limit(1);
  if (!course) return null;

  // `sort` trùng (dữ liệu cũ) thì theo lúc tạo rồi id — cùng thứ tự với trang học viên và lúc đánh số lại (loadPositions).
  const [chapterRows, lessonRows, lessonLearners, chapterLearners] = await Promise.all([
    db
      .select({ id: chapters.id, title: chapters.title })
      .from(chapters)
      .where(eq(chapters.courseId, courseId))
      .orderBy(asc(chapters.sort), asc(chapters.createdAt), asc(chapters.id)),
    db
      .select({ id: lessons.id, chapterId: lessons.chapterId, title: lessons.title, type: lessons.type, sourceUrl: lessons.sourceUrl, minutes: lessons.minutes })
      .from(lessons)
      .where(eq(lessons.courseId, courseId))
      .orderBy(asc(lessons.sort), asc(lessons.createdAt), asc(lessons.id)),
    // Số người đã học (chỉ đếm, không đọc ghi chú của ai) — cho hộp xác nhận xoá bài / xoá chương.
    db
      .select({ lessonId: lessonProgress.lessonId, n: count() })
      .from(lessonProgress)
      .where(eq(lessonProgress.courseId, courseId))
      .groupBy(lessonProgress.lessonId),
    db
      .select({ chapterId: lessons.chapterId, n: countDistinct(lessonProgress.userId) })
      .from(lessonProgress)
      .innerJoin(lessons, eq(lessons.id, lessonProgress.lessonId))
      .where(eq(lessonProgress.courseId, courseId))
      .groupBy(lessons.chapterId),
  ]);
  const learnersOfLesson = new Map(lessonLearners.map((r) => [r.lessonId, r.n]));
  const learnersOfChapter = new Map(chapterLearners.map((r) => [r.chapterId, r.n]));

  const quizIds = lessonRows.filter((l) => l.type === "quiz").map((l) => l.id);
  const questionRows = quizIds.length
    ? await db
        .select({ id: quizQuestions.id, lessonId: quizQuestions.lessonId, question: quizQuestions.question, options: quizQuestions.options, correctIndex: quizQuestions.correctIndex })
        .from(quizQuestions)
        .where(inArray(quizQuestions.lessonId, quizIds))
        .orderBy(asc(quizQuestions.sort), asc(quizQuestions.createdAt), asc(quizQuestions.id))
    : [];

  const all: AdminLesson[] = lessonRows.map((l) => ({
    ...l,
    learnerCount: learnersOfLesson.get(l.id) ?? 0,
    questions: questionRows
      .filter((q) => q.lessonId === l.id)
      .map((q) => ({ id: q.id, question: q.question, options: q.options, correctIndex: q.correctIndex })),
  }));
  return {
    ...course,
    chapters: chapterRows.map((ch) => ({ ...ch, learnerCount: learnersOfChapter.get(ch.id) ?? 0, lessons: all.filter((l) => l.chapterId === ch.id) })),
  };
}
