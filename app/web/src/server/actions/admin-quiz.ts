"use server";

import { and, count, eq, sql } from "drizzle-orm";
import { lessons, quizQuestions } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { safeErrorInfo } from "@/lib/safe-error";
import { idInput, MAX_OPTIONS, MAX_QUIZ_QUESTIONS, MIN_OPTIONS, quizQuestionInput } from "@/lib/validation/admin-courses";
import { fail, findLesson, SAVE_FAILED, withCourseLock, type Fail, type Tx } from "./admin-helpers";
import { syncCourseTasks } from "./task-helpers";

// Action GHI cho câu hỏi của bài tập. Đáp án đúng chỉ Admin thấy; học viên chỉ nhận câu hỏi + lựa chọn (server/queries/learn.ts).
// Mọi action chạy trong giao dịch đã khoá dòng khoá (withCourseLock): hai tab thêm câu cùng lúc không ra `sort` trùng,
// kiểm "còn ít nhất một câu" / "tối đa 100 câu" không bị chen ngang.

const QUESTION_GONE = fail("Không tìm thấy câu hỏi này. Tải lại trang nhé.");
const QUIZ_GONE = fail("Không tìm thấy bài tập này. Tải lại trang nhé.");
const QUIZ_FULL = fail(`Mỗi bài tập có tối đa ${MAX_QUIZ_QUESTIONS} câu hỏi. Xoá bớt câu cũ, hoặc tách thành bài tập khác nhé.`);

const countQuestions = async (tx: Tx, lessonId: string) => (await tx.select({ n: count() }).from(quizQuestions).where(eq(quizQuestions.lessonId, lessonId)))[0].n;

export type SaveQuestionResult = { ok: true; questionId: string } | Fail;

/** Thêm / sửa một câu: 2–6 lựa chọn không rỗng, một đáp án đúng. Mỗi bài tập tối đa 100 câu (khớp giới hạn lúc nộp bài). */
export async function saveQuizQuestion(raw: unknown): Promise<SaveQuestionResult> {
  await requireAdmin();
  const input = quizQuestionInput.safeParse(raw);
  if (!input.success) {
    return fail(`Câu hỏi cần có chữ, từ ${MIN_OPTIONS} đến ${MAX_OPTIONS} lựa chọn không để trống, và một đáp án đúng.`);
  }
  const { id, lessonId, question, options, correctIndex } = input.data;
  try {
    return await withCourseLock(
      async (tx) => (await findLesson(lessonId, tx))?.courseId,
      QUIZ_GONE,
      async (tx, course) => {
        const lesson = await findLesson(lessonId, tx);
        if (!lesson || lesson.type !== "quiz") return QUIZ_GONE;

        if (id) {
          const [row] = await tx
            .update(quizQuestions)
            .set({ question, options, correctIndex })
            .where(and(eq(quizQuestions.id, id), eq(quizQuestions.lessonId, lesson.id)))
            .returning({ id: quizQuestions.id });
          return row ? { ok: true as const, questionId: row.id } : QUESTION_GONE;
        }

        if ((await countQuestions(tx, lesson.id)) >= MAX_QUIZ_QUESTIONS) return QUIZ_FULL;
        const [row] = await tx
          .insert(quizQuestions)
          .values({
            lessonId: lesson.id,
            question,
            options,
            correctIndex,
            sort: sql`(select coalesce(max(${quizQuestions.sort}), -1) + 1 from ${quizQuestions} where ${quizQuestions.lessonId} = ${lesson.id})`,
          })
          .returning({ id: quizQuestions.id });
        // Khoá đang đăng: bài tập vừa có câu hỏi đầu tiên thì hiện ra với học viên → người đã xong khoá không còn "Đã xong".
        if (course.status === "published") await syncCourseTasks(tx, course.id);
        return { ok: true as const, questionId: row.id };
      },
    );
  } catch (error) {
    console.error("saveQuizQuestion: lỗi lưu câu hỏi", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/** Xoá một câu. Khoá đang đăng thì bài tập phải còn ít nhất một câu (không thì học viên không nộp được). */
export async function deleteQuizQuestion(raw: unknown): Promise<{ ok: true } | Fail> {
  await requireAdmin();
  const input = idInput.safeParse(raw);
  if (!input.success) return QUESTION_GONE;
  const findQuestion = async (tx: Tx) =>
    (
      await tx
        .select({ id: quizQuestions.id, lessonId: quizQuestions.lessonId, courseId: lessons.courseId })
        .from(quizQuestions)
        .innerJoin(lessons, eq(lessons.id, quizQuestions.lessonId))
        .where(eq(quizQuestions.id, input.data.id))
        .limit(1)
    )[0];
  try {
    return await withCourseLock(
      async (tx) => (await findQuestion(tx))?.courseId,
      QUESTION_GONE,
      async (tx, course) => {
        const row = await findQuestion(tx);
        if (!row) return QUESTION_GONE;
        const published = course.status === "published";
        if (published && (await countQuestions(tx, row.lessonId)) <= 1) {
          return fail("Khoá đang đăng nên bài tập cần ít nhất một câu hỏi. Thêm câu khác trước, hoặc gỡ khoá rồi xoá nhé.");
        }
        await tx.delete(quizQuestions).where(eq(quizQuestions.id, row.id));
        if (published) await syncCourseTasks(tx, course.id);
        return { ok: true as const };
      },
    );
  } catch (error) {
    console.error("deleteQuizQuestion: lỗi xoá câu hỏi", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}
