"use server";

import { and, count, eq, isNull, like, ne, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, type DbOrTx } from "@/db";
import { categories, chapters, courseAssignments, courses, lessons, notifications, quizQuestions } from "@/db/schema";
import { courseLink } from "@/lib/assignment-rules";
import { requireAdmin } from "@/lib/auth";
import { safeErrorInfo } from "@/lib/safe-error";
import { deletedSlug, slugify, uniqueSlug } from "@/lib/slug";
import { courseInfoInput, idInput } from "@/lib/validation/admin-courses";
import { COURSE_GONE, fail, findCourse, isUniqueViolation, lockCourse, revalidateCourse, SAVE_FAILED, withCourseLock, type Fail } from "./admin-helpers";
import { backfillAssignedWork } from "./assignment-helpers";
import { syncCourseTasks } from "./task-helpers";

// Action GHI cho khoá học (thông tin, xuất bản, gỡ, xoá mềm). Khuôn: requireAdmin → Zod → kiểm bản ghi → ghi → revalidate → { ok }.
// Lưu thông tin, đăng, xoá chạy trong giao dịch đã khoá dòng khoá (lockCourse): kiểm-rồi-ghi không bị thao tác khác chen ngang.

/** Slug chưa khoá nào khác dùng. Khoá đã xoá mềm không chiếm chỗ: lúc xoá, slug của nó đã đổi sang dạng `…-da-xoa-…` (deleteCourse). */
async function freeSlug(base: string, exceptCourseId: string | null, executor: DbOrTx = db): Promise<string> {
  const rows = await executor
    .select({ slug: courses.slug })
    .from(courses)
    .where(and(like(courses.slug, `${base}%`), exceptCourseId ? ne(courses.id, exceptCourseId) : undefined));
  return uniqueSlug(base, new Set(rows.map((r) => r.slug)));
}

/** "Tạo khoá": khoá nháp có sẵn một chương, ghi người tạo, rồi mở màn soạn. */
export async function createCourse(): Promise<Fail> {
  const admin = await requireAdmin();
  let courseId: string;
  try {
    const slug = await freeSlug(slugify("Khoá học mới"), null);
    courseId = await db.transaction(async (tx) => {
      const [course] = await tx
        .insert(courses)
        .values({ slug, title: "Khoá học mới", teacherName: admin.name, coverHue: Math.floor(Math.random() * 360), createdBy: admin.id })
        .returning({ id: courses.id });
      await tx.insert(chapters).values({ courseId: course.id, title: "Chương 1", sort: 0 });
      return course.id;
    });
  } catch (error) {
    console.error("createCourse: lỗi tạo khoá", safeErrorInfo(error));
    return fail("Chưa tạo được khoá. Bạn thử lại nhé.");
  }
  redirect(`/admin/courses/${courseId}`);
}

export type SaveCourseInfoResult = { ok: true; slug: string } | Fail;

/** Lưu tên, mô tả, chủ đề, người hướng dẫn, màu bìa, đường dẫn. Đường dẫn rỗng → sinh từ tên; trùng → thêm -2, -3… */
export async function saveCourseInfo(raw: unknown): Promise<SaveCourseInfoResult> {
  await requireAdmin();
  const input = courseInfoInput.safeParse(raw);
  if (!input.success) return fail("Khoá cần có tên (tối đa 200 ký tự), mô tả tối đa 2 000 ký tự. Bạn xem lại giúp mình nhé.");
  const { id, slug: rawSlug, ...info } = input.data;

  try {
    const result = await db.transaction(async (tx): Promise<{ ok: true; slug: string; oldSlug: string } | Fail> => {
      const course = await lockCourse(tx, id);
      if (!course) return COURSE_GONE;
      if (info.categoryId) {
        const [cat] = await tx.select({ id: categories.id }).from(categories).where(eq(categories.id, info.categoryId)).limit(1);
        if (!cat) return fail("Chủ đề này vừa bị xoá. Chọn chủ đề khác nhé.");
      }
      const slug = await freeSlug(slugify(rawSlug || info.title), id, tx);
      await tx
        .update(courses)
        .set({ ...info, slug })
        .where(eq(courses.id, id));
      // Thông báo giao khoá / nhắc học lưu sẵn link tới trang khoá: đổi đường dẫn thì link cũ đi theo, không ra 404.
      if (slug !== course.slug) {
        await tx
          .update(notifications)
          .set({ link: courseLink(slug) })
          .where(eq(notifications.link, courseLink(course.slug)));
      }
      return { ok: true, slug, oldSlug: course.slug };
    });
    if (!result.ok) return result;
    revalidateCourse(id, result.oldSlug);
    if (result.slug !== result.oldSlug) revalidateCourse(id, result.slug);
    return { ok: true, slug: result.slug };
  } catch (error) {
    if (isUniqueViolation(error)) return fail("Đường dẫn này vừa có khoá khác dùng. Bạn lưu lại lần nữa nhé.");
    console.error("saveCourseInfo: lỗi lưu khoá", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/** Lý do chưa đăng được khoá: chưa có bài, hoặc có bài tập chưa có câu hỏi (học viên sẽ không nộp được). */
async function publishBlocker(executor: DbOrTx, courseId: string): Promise<string | null> {
  const [[total], emptyQuiz] = await Promise.all([
    executor.select({ n: count() }).from(lessons).where(eq(lessons.courseId, courseId)),
    executor
      .select({ title: lessons.title })
      .from(lessons)
      .leftJoin(quizQuestions, eq(quizQuestions.lessonId, lessons.id))
      .where(and(eq(lessons.courseId, courseId), eq(lessons.type, "quiz"), isNull(quizQuestions.id)))
      .limit(1),
  ]);
  if (total.n === 0) return "Khoá chưa có bài nào. Thêm ít nhất một bài rồi đăng nhé.";
  if (emptyQuiz[0]) return `Bài tập “${emptyQuiz[0].title}” chưa có câu hỏi nào. Thêm câu hỏi rồi đăng nhé.`;
  return null;
}

/**
 * Đăng khoá: học viên thấy được. `published_at` chỉ đặt lần đầu (để nhãn "Mới" tính từ lần đăng đầu tiên).
 * Khoá đã có lần giao (đăng lại sau khi gỡ): bù việc + thông báo cho người đến trong lúc khoá ở nháp,
 * rồi đặt lại cột việc theo tiến độ thật (bài có thể đã thêm / bớt lúc ở nháp).
 */
export async function publishCourse(raw: unknown): Promise<{ ok: true } | Fail> {
  await requireAdmin();
  const input = idInput.safeParse(raw);
  if (!input.success) return COURSE_GONE;
  try {
    return await withCourseLock(
      async () => input.data.id,
      COURSE_GONE,
      async (tx, course) => {
        const blocker = await publishBlocker(tx, course.id);
        if (blocker) return fail(blocker);
        await tx
          .update(courses)
          .set({ status: "published", publishedAt: sql`coalesce(${courses.publishedAt}, now())` })
          .where(eq(courses.id, course.id));
        await backfillAssignedWork(tx, course);
        await syncCourseTasks(tx, course.id);
        return { ok: true as const };
      },
    );
  } catch (error) {
    console.error("publishCourse: lỗi đăng khoá", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/** Gỡ khoá về bản nháp: học viên không thấy nữa (việc gắn khoá ẩn khỏi bảng việc), tiến độ vẫn giữ. */
export async function unpublishCourse(raw: unknown): Promise<{ ok: true } | Fail> {
  await requireAdmin();
  const input = idInput.safeParse(raw);
  if (!input.success) return COURSE_GONE;
  try {
    const course = await findCourse(input.data.id);
    if (!course) return COURSE_GONE;
    await db
      .update(courses)
      .set({ status: "draft" })
      .where(and(eq(courses.id, course.id), isNull(courses.deletedAt)));
    revalidateCourse(course.id, course.slug);
    return { ok: true };
  } catch (error) {
    console.error("unpublishCourse: lỗi gỡ khoá", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/**
 * Xoá mềm: đặt `deleted_at`, giữ chương, bài, tiến độ. Trong cùng giao dịch: xoá các lần giao của khoá (việc được giao xoá theo),
 * xoá thông báo trỏ tới khoá (không thì bấm vào ra 404), và đổi slug sang dạng `…-da-xoa-…` để khoá sau dùng lại được đường dẫn.
 * Xong thì về bảng khoá.
 */
export async function deleteCourse(raw: unknown): Promise<Fail> {
  await requireAdmin();
  const input = idInput.safeParse(raw);
  if (!input.success) return COURSE_GONE;
  try {
    const result = await withCourseLock(
      async () => input.data.id,
      COURSE_GONE,
      async (tx, course) => {
        await tx.delete(courseAssignments).where(eq(courseAssignments.courseId, course.id));
        await tx.delete(notifications).where(eq(notifications.link, courseLink(course.slug)));
        await tx
          .update(courses)
          .set({ deletedAt: new Date(), slug: deletedSlug(course.slug, course.id) })
          .where(eq(courses.id, course.id));
        return { ok: true as const };
      },
    );
    if (!result.ok) return result;
  } catch (error) {
    console.error("deleteCourse: lỗi xoá khoá", safeErrorInfo(error));
    return SAVE_FAILED;
  }
  redirect("/admin/courses");
}
