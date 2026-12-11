import { and, asc, count, eq, isNull, sql, type SQL } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { chapters, courses, lessons } from "@/db/schema";
import { currentOrder, planCourseOrder, type OrderUpdates } from "@/lib/course-order";
import { LEARNABLE_LESSON } from "@/server/queries/learnable";

// Hàm dùng chung cho các action quản trị khoá học. KHÔNG có "use server": đây không phải action gọi được từ trình duyệt.

export type Fail = { ok: false; message: string };
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export const fail = (message: string): Fail => ({ ok: false, message });
export const COURSE_GONE = fail("Không tìm thấy khoá này, có thể đã bị xoá. Tải lại trang nhé.");
export const SAVE_FAILED = fail("Chưa lưu được. Bạn thử lại nhé.");

/** Lỗi trùng giá trị duy nhất của PostgreSQL (23505); Drizzle bọc lỗi gốc trong `cause`. */
export function isUniqueViolation(error: unknown): boolean {
  const code = (e: unknown) => (typeof e === "object" && e !== null && "code" in e ? (e as { code: unknown }).code : undefined);
  return code(error) === "23505" || (error instanceof Error && code(error.cause) === "23505");
}

/** Khoá còn (chưa xoá mềm). */
export async function findCourse(courseId: string, tx: Tx | typeof db = db) {
  const [row] = await tx
    .select({ id: courses.id, slug: courses.slug, status: courses.status })
    .from(courses)
    .where(and(eq(courses.id, courseId), isNull(courses.deletedAt)))
    .limit(1);
  return row ?? null;
}

/**
 * Khoá còn, khoá luôn dòng đó tới hết giao dịch: mọi thao tác sửa cấu trúc khoá (chương, bài, câu hỏi, đăng, xoá), giao khoá,
 * nhắc học của CÙNG một khoá chạy lần lượt — hai tab thêm bài cùng lúc không ra `sort` trùng, kiểm-rồi-ghi không bị chen ngang.
 * Dùng mức NO KEY UPDATE (không phải FOR UPDATE): đủ để các giao dịch trên chờ nhau, mà không chặn giao dịch khác đang chèn
 * dòng trỏ khoá ngoại tới khoá này (tiến độ, việc) — bớt chờ và không tạo vòng khoá chéo.
 * Gọi ở ĐẦU giao dịch; chương / bài / câu hỏi phải đọc lại SAU khi khoá (có thể vừa bị xoá trong lúc chờ).
 */
export async function lockCourse(tx: Tx, courseId: string) {
  const [course] = await tx
    .select({ id: courses.id, slug: courses.slug, title: courses.title, status: courses.status })
    .from(courses)
    .where(and(eq(courses.id, courseId), isNull(courses.deletedAt)))
    .limit(1)
    .for("no key update");
  return course ?? null;
}

export type LockedCourse = NonNullable<Awaited<ReturnType<typeof lockCourse>>>;

/**
 * Khuôn chung cho action sửa cấu trúc khoá: mở giao dịch → `courseIdOf` tìm khoá của bản ghi (chưa khoá) → khoá dòng khoá →
 * `work` đọc lại bản ghi rồi ghi → xong thì vẽ lại các trang của khoá. `work` chỉ được trả `{ ok: false }` TRƯỚC khi ghi gì
 * (giao dịch vẫn commit); đã ghi dở mà hỏng thì ném lỗi để mọi thứ quay lại.
 */
export async function withCourseLock<R extends { ok: true }>(
  courseIdOf: (tx: Tx) => Promise<string | null | undefined>,
  gone: Fail,
  work: (tx: Tx, course: LockedCourse) => Promise<R | Fail>,
): Promise<R | Fail> {
  const out = await db.transaction(async (tx) => {
    const courseId = await courseIdOf(tx);
    if (!courseId) return { result: gone, course: null };
    const course = await lockCourse(tx, courseId);
    if (!course) return { result: COURSE_GONE, course: null };
    return { result: await work(tx, course), course };
  });
  if (out.result.ok && out.course) revalidateCourse(out.course.id, out.course.slug);
  return out.result;
}

/** Chương thuộc khoá chưa xoá → kèm id + slug khoá. */
export async function findChapter(chapterId: string, tx: Tx | typeof db = db) {
  const [row] = await tx
    .select({ id: chapters.id, courseId: chapters.courseId, slug: courses.slug })
    .from(chapters)
    .innerJoin(courses, and(eq(courses.id, chapters.courseId), isNull(courses.deletedAt)))
    .where(eq(chapters.id, chapterId))
    .limit(1);
  return row ?? null;
}

/** Bài thuộc khoá chưa xoá → kèm id khoá, slug, loại bài. */
export async function findLesson(lessonId: string, tx: Tx | typeof db = db) {
  const [row] = await tx
    .select({ id: lessons.id, courseId: lessons.courseId, chapterId: lessons.chapterId, type: lessons.type, slug: courses.slug })
    .from(lessons)
    .innerJoin(courses, and(eq(courses.id, lessons.courseId), isNull(courses.deletedAt)))
    .where(eq(lessons.id, lessonId))
    .limit(1);
  return row ?? null;
}

/**
 * Vị trí hiện tại của mọi chương, mọi bài trong khoá, theo đúng thứ tự đang hiện (`sort`, trùng thì theo lúc tạo rồi id) —
 * `currentOrder` xếp ổn định theo `sort`, nên dữ liệu cũ có `sort` trùng vẫn được đánh số lại theo thứ tự người dùng đang thấy.
 */
export async function loadPositions(tx: Tx, courseId: string) {
  const [chapterRows, lessonRows] = await Promise.all([
    tx
      .select({ id: chapters.id, sort: chapters.sort })
      .from(chapters)
      .where(eq(chapters.courseId, courseId))
      .orderBy(asc(chapters.sort), asc(chapters.createdAt), asc(chapters.id)),
    tx
      .select({ id: lessons.id, chapterId: lessons.chapterId, sort: lessons.sort })
      .from(lessons)
      .where(eq(lessons.courseId, courseId))
      .orderBy(asc(lessons.sort), asc(lessons.createdAt), asc(lessons.id)),
  ]);
  return { chapterRows, lessonRows };
}

export async function applyOrder(tx: Tx, updates: OrderUpdates) {
  for (const c of updates.chapters) await tx.update(chapters).set({ sort: c.sort }).where(eq(chapters.id, c.id));
  for (const l of updates.lessons) await tx.update(lessons).set({ sort: l.sort, chapterId: l.chapterId }).where(eq(lessons.id, l.id));
}

/** Đánh số lại chương 0..n và bài 0..m theo thứ tự hiện có (sau khi thêm, xoá, chuyển chương). */
export async function renumberCourse(tx: Tx, courseId: string) {
  const { chapterRows, lessonRows } = await loadPositions(tx, courseId);
  const updates = planCourseOrder(chapterRows, lessonRows, currentOrder(chapterRows, lessonRows));
  if (updates) await applyOrder(tx, updates);
}

/**
 * Xoá xong (chỉ giữ lại các bài khớp `kept`) thì khoá hết sạch bài học viên học được — trong khi trước đó đang có.
 * Khoá đang đăng không được rơi vào cảnh này (học viên thấy khoá "0 bài").
 */
export async function wouldEmptyCourse(tx: Tx, courseId: string, kept: SQL): Promise<boolean> {
  const [row] = await tx
    .select({ before: count(), after: sql<number>`(count(*) filter (where ${kept}))::int` })
    .from(lessons)
    .where(and(eq(lessons.courseId, courseId), LEARNABLE_LESSON));
  return row.before > 0 && row.after === 0;
}

/** Màn soạn, bảng khoá, các trang học viên của khoá này, và bảng việc / trang chủ (việc gắn khoá có thể vừa đổi cột, ẩn, hiện) cần vẽ lại. */
export function revalidateCourse(courseId: string, slug: string) {
  revalidatePath("/admin/courses");
  revalidatePath(`/admin/courses/${courseId}`);
  revalidatePath("/admin/progress");
  revalidatePath("/courses");
  revalidatePath(`/courses/${slug}`);
  revalidatePath(`/learn/${slug}`, "layout");
  revalidatePath("/board");
  revalidatePath("/");
}
