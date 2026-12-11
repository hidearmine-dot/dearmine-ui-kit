"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { lessonNotes, lessonProgress } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { safeErrorInfo } from "@/lib/safe-error";
import { gradeQuiz, QUIZ_PASS_SCORE } from "@/lib/course-progress";
import { alignQuizAnswers, completeLessonInput, MAX_NOTE_LENGTH, saveLessonNoteInput, submitQuizInput } from "@/lib/validation/learn";
import { findLessonForUser, findNextLessonId, getQuizAnswerKey, isCourseDone } from "@/server/queries/learn";
import { advanceCourseTasks } from "./task-helpers";

// Action GHI của phòng học. Khuôn: requireUser → Zod → kiểm bài này tôi có được học không → ghi → revalidate → { ok }.

type Fail = { ok: false; message: string };
const NOT_FOUND: Fail = { ok: false, message: "Không tìm thấy bài này. Tải lại trang rồi thử lại nhé." };
const QUIZ_CHANGED: Fail = { ok: false, message: "Bài tập vừa được cập nhật. Tải lại trang để làm bản mới nhé." };

/**
 * Thư viện, trang chi tiết, phòng học của khoá này và bảng việc (việc gắn khoá tự chuyển cột) cần vẽ lại;
 * thêm cả lớp không gian (chuỗi ngày ở cụm trên), trang chủ và xếp hạng — nên vẽ lại từ layout gốc của nhóm.
 */
function revalidateCourse(slug: string) {
  revalidatePath("/courses");
  revalidatePath(`/courses/${slug}`);
  revalidatePath(`/learn/${slug}`, "layout");
  revalidatePath("/board");
  revalidatePath("/", "layout");
}

async function hasCompleted(userId: string, lessonId: string): Promise<boolean> {
  const [row] = await db
    .select({ lessonId: lessonProgress.lessonId })
    .from(lessonProgress)
    .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.lessonId, lessonId)))
    .limit(1);
  return Boolean(row);
}

export type CompleteLessonResult = { ok: true; slug: string; nextLessonId: string | null; courseDone: boolean } | Fail;

/** "Xong bài, học tiếp": ghi lesson_progress (không ghi đè completed_at đã có), trả về bài kế tiếp. */
export async function completeLesson(raw: unknown): Promise<CompleteLessonResult> {
  const user = await requireUser();
  const input = completeLessonInput.safeParse(raw);
  if (!input.success) return NOT_FOUND;

  try {
    const lesson = await findLessonForUser(input.data.lessonId, user);
    if (!lesson) return NOT_FOUND;

    // Bài tập chỉ tính là xong khi đạt — việc ghi nằm ở submitQuiz.
    if (lesson.type === "quiz" && !(await hasCompleted(user.id, lesson.id))) {
      return { ok: false, message: `Bài tập cần đúng từ ${QUIZ_PASS_SCORE}% mới tính là xong. Làm bài rồi học tiếp nhé.` };
    }

    // Ghi tiến độ và chuyển cột việc gắn khoá trong MỘT giao dịch: không có cảnh bài đã xong mà thẻ việc đứng yên.
    const courseDone = await db.transaction(async (tx) => {
      if (lesson.type !== "quiz") {
        await tx
          .insert(lessonProgress)
          .values({ userId: user.id, lessonId: lesson.id, courseId: lesson.courseId, completedAt: new Date() })
          .onConflictDoNothing({ target: [lessonProgress.userId, lessonProgress.lessonId] });
      }
      const done = await isCourseDone(lesson.courseId, user.id, tx);
      await advanceCourseTasks(tx, user.id, lesson.courseId, done);
      return done;
    });
    const nextLessonId = await findNextLessonId(lesson.courseId, lesson.sort, lesson.id);
    revalidateCourse(lesson.slug);
    return { ok: true, slug: lesson.slug, nextLessonId, courseDone };
  } catch (error) {
    console.error("completeLesson: lỗi ghi tiến độ", safeErrorInfo(error));
    return { ok: false, message: "Chưa lưu được tiến độ. Bạn thử lại nhé." };
  }
}

export type SubmitQuizResult = { ok: true; score: number; correct: number; total: number; passed: boolean; bestScore: number | null } | Fail;

/** Chấm bài ở máy chủ. Đạt (≥ 70%) → bài xong; luôn giữ điểm cao nhất. Không trả về đáp án đúng. */
export async function submitQuiz(raw: unknown): Promise<SubmitQuizResult> {
  const user = await requireUser();
  const input = submitQuizInput.safeParse(raw);
  // Trình duyệt chỉ cho nộp khi đã trả lời hết, nên dữ liệu sai khuôn = trang cũ (vd bản app trước khi cập nhật).
  if (!input.success) return QUIZ_CHANGED;

  try {
    const lesson = await findLessonForUser(input.data.lessonId, user);
    if (!lesson || lesson.type !== "quiz") return NOT_FOUND;

    // Chấm theo id câu: Admin sửa đề lúc học viên đang làm thì bộ câu lệch → báo tải lại, không chấm nhầm.
    const key = await getQuizAnswerKey(lesson.id);
    const aligned = alignQuizAnswers(key, input.data.answers);
    const grade = aligned ? gradeQuiz(key.map((q) => q.correctIndex), aligned) : null;
    if (!grade) return QUIZ_CHANGED;

    const best = sql<number>`greatest(${lessonProgress.quizScore}, ${grade.score})`;
    let bestScore: number | null = null;
    if (grade.passed) {
      // Đạt = bài xong: ghi tiến độ và chuyển cột việc gắn khoá trong một giao dịch (như completeLesson).
      bestScore = await db.transaction(async (tx) => {
        const [row] = await tx
          .insert(lessonProgress)
          .values({ userId: user.id, lessonId: lesson.id, courseId: lesson.courseId, completedAt: new Date(), quizScore: grade.score })
          .onConflictDoUpdate({ target: [lessonProgress.userId, lessonProgress.lessonId], set: { quizScore: best } })
          .returning({ quizScore: lessonProgress.quizScore });
        await advanceCourseTasks(tx, user.id, lesson.courseId, await isCourseDone(lesson.courseId, user.id, tx));
        return row?.quizScore ?? grade.score;
      });
    } else {
      // Chưa đạt: không tạo bản ghi "đã xong"; nếu trước đây đã đạt thì vẫn giữ điểm cao nhất.
      const [row] = await db
        .update(lessonProgress)
        .set({ quizScore: best })
        .where(and(eq(lessonProgress.userId, user.id), eq(lessonProgress.lessonId, lesson.id)))
        .returning({ quizScore: lessonProgress.quizScore });
      bestScore = row?.quizScore ?? null;
    }

    revalidateCourse(lesson.slug);
    return { ok: true, ...grade, bestScore };
  } catch (error) {
    console.error("submitQuiz: lỗi chấm bài", safeErrorInfo(error));
    return { ok: false, message: "Chưa nộp được bài. Bạn thử lại nhé." };
  }
}

/** Ghi chú riêng của tôi cho một bài (tự lưu sau 1 giây ngừng gõ). */
export async function saveLessonNote(raw: unknown): Promise<{ ok: true } | Fail> {
  const user = await requireUser();
  const input = saveLessonNoteInput.safeParse(raw);
  if (!input.success) return { ok: false, message: `Ghi chú dài quá ${MAX_NOTE_LENGTH.toLocaleString("vi-VN")} ký tự. Bạn rút gọn bớt nhé.` };

  try {
    const lesson = await findLessonForUser(input.data.lessonId, user);
    if (!lesson) return NOT_FOUND;
    await db
      .insert(lessonNotes)
      .values({ userId: user.id, lessonId: lesson.id, body: input.data.body })
      .onConflictDoUpdate({ target: [lessonNotes.userId, lessonNotes.lessonId], set: { body: input.data.body, updatedAt: new Date() } });
    // Không revalidatePath: ghi chú chỉ hiện trong ô đang gõ; vẽ lại trang mỗi lần tự lưu là thừa.
    return { ok: true };
  } catch (error) {
    console.error("saveLessonNote: lỗi lưu ghi chú", safeErrorInfo(error));
    return { ok: false, message: "Chưa lưu được ghi chú. Mình sẽ thử lại khi bạn gõ tiếp." };
  }
}
