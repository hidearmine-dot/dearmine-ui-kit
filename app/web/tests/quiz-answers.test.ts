import { describe, expect, it } from "vitest";
import { gradeQuiz } from "@/lib/course-progress";
import { alignQuizAnswers, submitQuizInput, type QuizKeyRow } from "@/lib/validation/learn";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const C = "00000000-0000-4000-8000-00000000000c";
const L = "00000000-0000-4000-8000-000000000001";

const key = (ids: string[], correct: number[]): QuizKeyRow[] => ids.map((id, i) => ({ id, correctIndex: correct[i], optionCount: 4 }));

describe("chấm quiz theo id câu", () => {
  it("tái hiện lỗi cũ: chấm theo vị trí thì Admin đổi thứ tự câu làm học viên trả lời đúng bị chấm sai", () => {
    // Học viên thấy A, B (đáp án 1, 2) và trả lời đúng cả hai; Admin đổi thứ tự thành B, A.
    expect(gradeQuiz([2, 1], [1, 2])?.correct).toBe(0);
  });

  it("xếp câu trả lời theo id, không theo vị trí", () => {
    const k = key([B, A], [2, 1]);
    const aligned = alignQuizAnswers(k, [
      { questionId: A, answer: 1 },
      { questionId: B, answer: 2 },
    ]);
    expect(aligned).toEqual([2, 1]);
    expect(gradeQuiz(k.map((q) => q.correctIndex), aligned!)?.correct).toBe(2);
  });

  it("bộ câu lệch (thêm, xoá, thay câu, trùng câu) → null để báo tải lại", () => {
    const k = key([A, B], [1, 2]);
    expect(alignQuizAnswers(k, [{ questionId: A, answer: 1 }])).toBeNull();
    expect(alignQuizAnswers(key([A, B, C], [1, 2, 0]), [{ questionId: A, answer: 1 }, { questionId: B, answer: 2 }])).toBeNull();
    expect(alignQuizAnswers(k, [{ questionId: A, answer: 1 }, { questionId: C, answer: 2 }])).toBeNull();
    expect(alignQuizAnswers(k, [{ questionId: A, answer: 1 }, { questionId: A, answer: 1 }])).toBeNull();
    expect(alignQuizAnswers([], [])).toBeNull();
  });

  it("lựa chọn không còn tồn tại (Admin bớt lựa chọn) → null", () => {
    const k: QuizKeyRow[] = [{ id: A, correctIndex: 0, optionCount: 2 }];
    expect(alignQuizAnswers(k, [{ questionId: A, answer: 3 }])).toBeNull();
    expect(alignQuizAnswers(k, [{ questionId: A, answer: 1 }])).toEqual([1]);
  });

  it("dữ liệu trình duyệt: cần id câu dạng uuid và chỉ số 0–5; mảng số kiểu cũ bị từ chối", () => {
    expect(submitQuizInput.safeParse({ lessonId: L, answers: [{ questionId: A, answer: 2 }] }).success).toBe(true);
    expect(submitQuizInput.safeParse({ lessonId: L, answers: [1, 2] }).success).toBe(false);
    expect(submitQuizInput.safeParse({ lessonId: L, answers: [{ questionId: A, answer: null }] }).success).toBe(false);
    expect(submitQuizInput.safeParse({ lessonId: L, answers: [{ questionId: "x", answer: 1 }] }).success).toBe(false);
    expect(submitQuizInput.safeParse({ lessonId: L, answers: [{ questionId: A, answer: 6 }] }).success).toBe(false);
  });
});
