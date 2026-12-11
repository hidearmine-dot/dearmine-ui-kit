import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, chapters, courseAssignments, courses, lessonProgress, lessons } from "@/db/schema";
import type { CurrentUser } from "@/lib/auth";
import { isLearnableLesson, isNewCourse, progressPercent, resumeLesson } from "@/lib/course-progress";
import { LEARNABLE_LESSON } from "./learnable";

// Hàm ĐỌC cho thư viện khoá học, trang chi tiết và mục lục phòng học. Trang gọi requireUser() rồi truyền người dùng vào đây.

export type LessonType = (typeof lessons.$inferSelect)["type"];
export type LessonRow = { id: string; title: string; type: LessonType; minutes: number; done: boolean };

export type CourseCard = {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  teacherName: string;
  coverHue: number;
  lessonCount: number;
  minutes: number;
  percent: number;
  required: boolean;
  isNew: boolean;
};

/** Khoá được giao cho tôi: giao cả công ty, giao phòng ban của tôi, hoặc giao riêng tôi (docs/database-schema.md "Công thức tính"). */
function assignedToMe(user: CurrentUser) {
  const a = courseAssignments;
  return sql<boolean>`exists (select 1 from ${a} where ${a.courseId} = ${courses.id}
    and (${a.scope} = 'all' or ${a.userId} = ${user.id} or ${a.departmentId} = ${user.departmentId}))`;
}

// Chỉ đếm bài học viên thấy (LEARNABLE_LESSON: bỏ bài tập chưa có câu hỏi của khoá đang đăng).
const lessonCountSql = sql<number>`(select count(*) from ${lessons} where ${lessons.courseId} = ${courses.id} and ${LEARNABLE_LESSON})::int`;
const minutesSql = sql<number>`(select coalesce(sum(${lessons.minutes}), 0) from ${lessons} where ${lessons.courseId} = ${courses.id} and ${LEARNABLE_LESSON})::int`;
const doneCountSql = (userId: string) =>
  sql<number>`(select count(*) from ${lessonProgress} inner join ${lessons} on ${lessons.id} = ${lessonProgress.lessonId}
    where ${lessonProgress.courseId} = ${courses.id} and ${lessonProgress.userId} = ${userId} and ${LEARNABLE_LESSON})::int`;

/** Thư viện: mọi khoá đã xuất bản (chưa xoá), kèm % của tôi, cờ "Bắt buộc", cờ "Mới". */
export async function listPublishedCourses(user: CurrentUser): Promise<CourseCard[]> {
  const rows = await db
    .select({
      id: courses.id,
      slug: courses.slug,
      title: courses.title,
      category: categories.name,
      teacherName: courses.teacherName,
      coverHue: courses.coverHue,
      publishedAt: courses.publishedAt,
      lessonCount: lessonCountSql,
      minutes: minutesSql,
      doneCount: doneCountSql(user.id),
      required: assignedToMe(user),
    })
    .from(courses)
    .leftJoin(categories, eq(categories.id, courses.categoryId))
    .where(and(eq(courses.status, "published"), isNull(courses.deletedAt)))
    .orderBy(sql`${categories.sort} asc nulls last`, asc(courses.createdAt), asc(courses.title));

  const now = new Date();
  return rows.map(({ publishedAt, doneCount, ...c }) => ({
    ...c,
    percent: progressPercent(doneCount, c.lessonCount),
    isNew: isNewCourse(publishedAt, now),
  }));
}

/** Tên các chủ đề theo thứ tự sắp xếp — cho hàng nút lọc. */
export async function listCategoryNames(): Promise<string[]> {
  const rows = await db.select({ name: categories.name }).from(categories).orderBy(asc(categories.sort), asc(categories.name));
  return rows.map((r) => r.name);
}

export type CourseDetail = Omit<CourseCard, "percent"> & {
  description: string;
  status: "draft" | "published";
  doneCount: number;
  percent: number;
  chapters: { id: string; title: string; lessons: LessonRow[] }[];
  /** mọi bài theo thứ tự cả khoá */
  lessons: LessonRow[];
  /** bài để "Học tiếp"; null khi đã xong hết hoặc khoá chưa có bài */
  resume: LessonRow | null;
};

/**
 * Một khoá theo slug kèm chương, bài và bài nào tôi đã xong.
 * null khi không có, đã xoá mềm, hoặc là bản nháp mà tôi không phải Admin → trang gọi notFound().
 */
export async function getCourseForUser(slug: string, user: CurrentUser): Promise<CourseDetail | null> {
  const [course] = await db
    .select({
      id: courses.id,
      slug: courses.slug,
      title: courses.title,
      description: courses.description,
      category: categories.name,
      teacherName: courses.teacherName,
      coverHue: courses.coverHue,
      status: courses.status,
      publishedAt: courses.publishedAt,
      deletedAt: courses.deletedAt,
      required: assignedToMe(user),
    })
    .from(courses)
    .leftJoin(categories, eq(categories.id, courses.categoryId))
    .where(eq(courses.slug, slug))
    .limit(1);

  if (!course) return null;
  const { publishedAt, deletedAt, ...rest } = course;
  if (deletedAt) return null;
  if (rest.status !== "published" && user.role !== "admin") return null;

  const [chapterRows, lessonRows, doneRows] = await Promise.all([
    // `sort` trùng (dữ liệu cũ) thì theo lúc tạo rồi id: thứ tự luôn cố định, khớp màn soạn của Admin và lúc đánh số lại.
    db
      .select({ id: chapters.id, title: chapters.title })
      .from(chapters)
      .where(eq(chapters.courseId, course.id))
      .orderBy(asc(chapters.sort), asc(chapters.createdAt), asc(chapters.id)),
    db
      .select({
        id: lessons.id,
        chapterId: lessons.chapterId,
        title: lessons.title,
        type: lessons.type,
        minutes: lessons.minutes,
        // Tên bảng viết thẳng: truy vấn một bảng của Drizzle bỏ tên bảng trước cột, `${lessons.id}` sẽ so nhầm với cột của bảng trong.
        questionCount: sql<number>`(select count(*) from quiz_questions qq where qq.lesson_id = "lessons"."id")::int`,
      })
      .from(lessons)
      .where(eq(lessons.courseId, course.id))
      .orderBy(asc(lessons.sort), asc(lessons.createdAt), asc(lessons.id)),
    db
      .select({ lessonId: lessonProgress.lessonId })
      .from(lessonProgress)
      .where(and(eq(lessonProgress.courseId, course.id), eq(lessonProgress.userId, user.id))),
  ]);

  const doneIds = new Set(doneRows.map((r) => r.lessonId));
  // Bài tập chưa có câu hỏi (khoá đang đăng) không hiện: ra khỏi mục lục, số bài, %, "Học tiếp", và vào thẳng đường dẫn bài đó → 404.
  const all: (LessonRow & { chapterId: string })[] = lessonRows
    .filter((l) => isLearnableLesson(l, rest.status))
    .map((l) => ({ id: l.id, chapterId: l.chapterId, title: l.title, type: l.type, minutes: l.minutes, done: doneIds.has(l.id) }));
  const doneCount = all.filter((l) => l.done).length;

  return {
    ...rest,
    isNew: isNewCourse(publishedAt),
    lessonCount: all.length,
    minutes: all.reduce((sum, l) => sum + l.minutes, 0),
    doneCount,
    percent: progressPercent(doneCount, all.length),
    chapters: chapterRows.map((ch) => ({ ...ch, lessons: all.filter((l) => l.chapterId === ch.id) })),
    lessons: all,
    resume: resumeLesson(all, doneIds),
  };
}

/** Bài trước / sau theo thứ tự cả khoá (chương 1 trước chương 2). */
export function neighbourLessons<T extends { id: string }>(all: T[], lessonId: string): { prev: T | null; next: T | null } {
  const i = all.findIndex((l) => l.id === lessonId);
  if (i < 0) return { prev: null, next: null };
  return { prev: all[i - 1] ?? null, next: all[i + 1] ?? null };
}
