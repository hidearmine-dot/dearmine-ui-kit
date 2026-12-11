import { describe, expect, it } from "vitest";
import { deleteChapterWarning, deleteCourseWarning, deleteLessonWarning } from "@/components/admin/delete-warnings";
import { MAX_QUIZ_QUESTIONS } from "@/lib/validation/admin-courses";
import { submitQuizInput } from "@/lib/validation/learn";

describe("hộp hỏi lại trước khi xoá", () => {
  it("xoá bài: nêu số người đã học và việc mất giờ học + ghi chú", () => {
    const text = deleteLessonWarning("Bài 1", 3);
    expect(text).toContain("Xoá bài “Bài 1”?");
    expect(text).toContain("3 người đã học xong bài này");
    expect(text).toContain("Giờ học và ghi chú của họ ở bài này sẽ mất");
    expect(text).toContain("không lấy lại được");
  });

  it("xoá bài chưa ai học: vẫn nhắc ghi chú có thể mất", () => {
    const text = deleteLessonWarning("Bài 1", 0);
    expect(text).toContain("Chưa ai học xong bài này");
    expect(text).toContain("Ghi chú");
  });

  it("xoá chương: nêu số bài và số người đã học", () => {
    const text = deleteChapterWarning("Chương 2", 4, 7);
    expect(text).toContain("Xoá chương “Chương 2” cùng 4 bài trong đó?");
    expect(text).toContain("7 người đã học bài trong chương này");
    expect(text).toContain("Giờ học và ghi chú của họ");
  });

  it("xoá chương trống: không doạ mất dữ liệu", () => {
    const text = deleteChapterWarning("Chương 3", 0, 0);
    expect(text).toContain("chưa có bài nào");
    expect(text).not.toContain("mất");
  });

  it("xoá khoá: nói rõ việc đã giao và thông báo bị gỡ", () => {
    expect(deleteCourseWarning("PPC", true)).toContain("Học viên sẽ không thấy khoá này nữa.");
    expect(deleteCourseWarning("PPC", false)).not.toContain("Học viên sẽ không thấy");
    expect(deleteCourseWarning("PPC", false)).toContain("Việc đã giao và thông báo của khoá này");
  });
});

describe("số câu tối đa của một bài tập", () => {
  it("khớp giới hạn số câu trả lời lúc nộp bài", () => {
    const lessonId = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
    const answers = (n: number) => ({ lessonId, answers: Array.from({ length: n }, () => ({ questionId: lessonId, answer: 0 })) });
    expect(submitQuizInput.safeParse(answers(MAX_QUIZ_QUESTIONS)).success).toBe(true);
    expect(submitQuizInput.safeParse(answers(MAX_QUIZ_QUESTIONS + 1)).success).toBe(false);
  });
});
