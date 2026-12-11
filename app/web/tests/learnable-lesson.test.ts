import { describe, expect, it } from "vitest";
import { isLearnableLesson, progressPercent, resumeLesson } from "@/lib/course-progress";

describe("isLearnableLesson (học viên không thấy bài tập chưa có câu hỏi)", () => {
  it("khoá đang đăng: bài tập 0 câu bị ẩn, bài tập có câu và bài thường hiện", () => {
    expect(isLearnableLesson({ type: "quiz", questionCount: 0 }, "published")).toBe(false);
    expect(isLearnableLesson({ type: "quiz", questionCount: 1 }, "published")).toBe(true);
    expect(isLearnableLesson({ type: "video", questionCount: 0 }, "published")).toBe(true);
    expect(isLearnableLesson({ type: "slides", questionCount: 0 }, "published")).toBe(true);
  });

  it("khoá nháp (chỉ Admin thấy): hiện đủ để còn soạn", () => {
    expect(isLearnableLesson({ type: "quiz", questionCount: 0 }, "draft")).toBe(true);
  });

  it("bỏ bài ẩn thì số bài, % và bài học tiếp tính trên các bài còn lại", () => {
    const all = [
      { id: "a", type: "video", questionCount: 0 },
      { id: "b", type: "quiz", questionCount: 0 }, // ẩn
      { id: "c", type: "doc", questionCount: 0 },
    ];
    const shown = all.filter((l) => isLearnableLesson(l, "published"));
    expect(shown.map((l) => l.id)).toEqual(["a", "c"]);
    expect(progressPercent(1, shown.length)).toBe(50);
    expect(resumeLesson(shown, new Set(["a"]))?.id).toBe("c");
    expect(resumeLesson(shown, new Set(["a", "c"]))).toBeNull();
  });
});
