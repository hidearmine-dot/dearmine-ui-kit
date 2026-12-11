"use server";

import { eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { chapters, lessons } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { planCourseOrder } from "@/lib/course-order";
import { checkLessonSource } from "@/lib/lesson-source";
import { safeErrorInfo } from "@/lib/safe-error";
import { addChapterInput, courseOrderInput, idInput, lessonInput, renameInput } from "@/lib/validation/admin-courses";
import { applyOrder, COURSE_GONE, fail, findChapter, findLesson, loadPositions, renumberCourse, revalidateCourse, SAVE_FAILED, withCourseLock, wouldEmptyCourse, type Fail, type Tx } from "./admin-helpers";
import { syncCourseTasks } from "./task-helpers";

// Action GHI cho chương và bài của một khoá. Khuôn: requireAdmin → Zod → giao dịch đã khoá dòng khoá (withCourseLock) →
// đọc lại chương / bài thuộc khoá chưa xoá → ghi → đồng bộ cột việc được giao (khoá đang đăng) → revalidate.

type Ok = { ok: true };
const OK: Ok = { ok: true };
const NAME_HINT = fail("Tên cần từ 1 đến 200 ký tự. Bạn sửa lại giúp mình nhé.");
const CHAPTER_GONE = fail("Không tìm thấy chương này. Tải lại trang nhé.");
const LESSON_GONE = fail("Không tìm thấy bài này. Tải lại trang nhé.");
const LAST_LESSON = fail("Khoá đang đăng cần ít nhất một bài. Gỡ khoá về nháp trước nếu muốn xoá hết nhé.");

const courseOfChapter = (id: string) => async (tx: Tx) => (await findChapter(id, tx))?.courseId;
const courseOfLesson = (id: string) => async (tx: Tx) => (await findLesson(id, tx))?.courseId;

/** Thêm chương vào cuối khoá. */
export async function addChapter(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = addChapterInput.safeParse(raw);
  if (!input.success) return NAME_HINT;
  try {
    return await withCourseLock(
      async () => input.data.courseId,
      COURSE_GONE,
      async (tx, course) => {
        await tx.insert(chapters).values({
          courseId: course.id,
          title: input.data.title,
          sort: sql`(select coalesce(max(${chapters.sort}), -1) + 1 from ${chapters} where ${chapters.courseId} = ${course.id})`,
        });
        return OK;
      },
    );
  } catch (error) {
    console.error("addChapter: lỗi thêm chương", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

export async function renameChapter(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = renameInput.safeParse(raw);
  if (!input.success) return NAME_HINT;
  try {
    const chapter = await findChapter(input.data.id);
    if (!chapter) return CHAPTER_GONE;
    await db.update(chapters).set({ title: input.data.title }).where(eq(chapters.id, chapter.id));
    revalidateCourse(chapter.courseId, chapter.slug);
    return OK;
  } catch (error) {
    console.error("renameChapter: lỗi đổi tên chương", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/**
 * Xoá chương cùng mọi bài trong đó (tiến độ, ghi chú của các bài này xoá theo), rồi đánh số lại cả khoá.
 * Khoá đang đăng: không cho xoá chương chứa những bài học được cuối cùng.
 */
export async function deleteChapter(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = idInput.safeParse(raw);
  if (!input.success) return CHAPTER_GONE;
  try {
    return await withCourseLock(courseOfChapter(input.data.id), CHAPTER_GONE, async (tx, course) => {
      const chapter = await findChapter(input.data.id, tx);
      if (!chapter) return CHAPTER_GONE;
      const published = course.status === "published";
      if (published && (await wouldEmptyCourse(tx, course.id, ne(lessons.chapterId, chapter.id)))) return LAST_LESSON;
      await tx.delete(chapters).where(eq(chapters.id, chapter.id));
      await renumberCourse(tx, course.id);
      if (published) await syncCourseTasks(tx, course.id);
      return OK;
    });
  } catch (error) {
    console.error("deleteChapter: lỗi xoá chương", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/** Kéo đổi thứ tự: nhận thứ tự mới của MỌI chương và bài, ghi lại `sort` cho cả khoá. */
export async function reorderCourse(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = courseOrderInput.safeParse(raw);
  if (!input.success) return COURSE_GONE;
  const STALE = fail("Thứ tự vừa đổi ở chỗ khác. Tải lại trang rồi kéo lại nhé.");
  try {
    return await withCourseLock(
      async () => input.data.courseId,
      COURSE_GONE,
      async (tx, course) => {
        const { chapterRows, lessonRows } = await loadPositions(tx, course.id);
        const updates = planCourseOrder(chapterRows, lessonRows, input.data.order);
        if (!updates) return STALE;
        await applyOrder(tx, updates);
        return OK;
      },
    );
  } catch (error) {
    console.error("reorderCourse: lỗi đổi thứ tự", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

export type SaveLessonResult = { ok: true; lessonId: string } | Fail;

/**
 * Thêm / sửa bài. Bài có link: link phải qua toEmbed và hợp loại bài (file Drive phải chọn loại) — sai thì không lưu.
 * Bài tập không có link. Đổi chương → bài xuống cuối chương mới. Cơ sở dữ liệu chỉ lưu link gốc.
 */
export async function saveLesson(raw: unknown): Promise<SaveLessonResult> {
  await requireAdmin();
  const input = lessonInput.safeParse(raw);
  if (!input.success) return fail("Bài cần có tên (tối đa 200 ký tự), số phút từ 1 đến 600, link tối đa 2 000 ký tự.");
  const { id, chapterId, title, type, minutes } = input.data;

  try {
    let sourceUrl: string | null = null;
    if (type !== "quiz") {
      const check = checkLessonSource(input.data.sourceUrl, type);
      if (!check.ok) return fail(check.message);
      sourceUrl = input.data.sourceUrl;
    }

    return await withCourseLock(courseOfChapter(chapterId), CHAPTER_GONE, async (tx, course) => {
      const chapter = await findChapter(chapterId, tx);
      if (!chapter) return CHAPTER_GONE;
      const existing = id ? await findLesson(id, tx) : null;
      if (id && (!existing || existing.courseId !== course.id)) return LESSON_GONE;

      const values = { chapterId, title, type, sourceUrl, minutes };
      const lastSort = sql`(select coalesce(max(${lessons.sort}), -1) + 1 from ${lessons} where ${lessons.courseId} = ${course.id})`;
      let lessonId: string;
      if (existing) {
        const moved = existing.chapterId !== chapterId;
        await tx
          .update(lessons)
          .set(moved ? { ...values, sort: lastSort } : values)
          .where(eq(lessons.id, existing.id));
        lessonId = existing.id;
      } else {
        const [row] = await tx
          .insert(lessons)
          .values({ ...values, courseId: course.id, sort: lastSort })
          .returning({ id: lessons.id });
        lessonId = row.id;
      }
      await renumberCourse(tx, course.id);
      // Khoá đang đăng có thêm bài: người đã xong khoá không còn "Đã xong" nữa.
      if (course.status === "published") await syncCourseTasks(tx, course.id);
      return { ok: true as const, lessonId };
    });
  } catch (error) {
    console.error("saveLesson: lỗi lưu bài", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/**
 * Xoá bài (câu hỏi, tiến độ và ghi chú của bài xoá theo), rồi đánh số lại cả khoá.
 * Khoá đang đăng: không cho xoá bài học được cuối cùng; người đã xong hết các bài còn lại sang "Đã xong".
 */
export async function deleteLesson(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = idInput.safeParse(raw);
  if (!input.success) return LESSON_GONE;
  try {
    return await withCourseLock(courseOfLesson(input.data.id), LESSON_GONE, async (tx, course) => {
      const lesson = await findLesson(input.data.id, tx);
      if (!lesson) return LESSON_GONE;
      const published = course.status === "published";
      if (published && (await wouldEmptyCourse(tx, course.id, ne(lessons.id, lesson.id)))) return LAST_LESSON;
      await tx.delete(lessons).where(eq(lessons.id, lesson.id));
      await renumberCourse(tx, course.id);
      if (published) await syncCourseTasks(tx, course.id);
      return OK;
    });
  } catch (error) {
    console.error("deleteLesson: lỗi xoá bài", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}
