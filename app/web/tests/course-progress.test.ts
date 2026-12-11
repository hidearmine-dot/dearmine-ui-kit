import { describe, expect, it } from "vitest";
import { formatHours, gradeQuiz, isNewCourse, progressPercent, resumeLesson, searchText } from "@/lib/course-progress";

describe("progressPercent", () => {
  it.each([
    [0, 6, 0],
    [2, 6, 33],
    [3, 6, 50],
    [6, 6, 100],
    [7, 6, 100],
    [0, 0, 0],
  ])("%i/%i bài → %i%%", (done, total, pct) => {
    expect(progressPercent(done, total)).toBe(pct);
  });
});

describe("resumeLesson", () => {
  const lessons = [{ id: "a" }, { id: "b" }, { id: "c" }];
  it("bài chưa xong đầu tiên", () => {
    expect(resumeLesson(lessons, new Set(["a", "b"]))?.id).toBe("c");
    expect(resumeLesson(lessons, new Set(["b"]))?.id).toBe("a");
    expect(resumeLesson(lessons, new Set())?.id).toBe("a");
  });
  it("xong hết → null", () => {
    expect(resumeLesson(lessons, new Set(["a", "b", "c"]))).toBeNull();
    expect(resumeLesson([], new Set())).toBeNull();
  });
});

describe("gradeQuiz", () => {
  it("đúng hết → 100, đạt", () => {
    expect(gradeQuiz([1, 0, 2], [1, 0, 2])).toEqual({ correct: 3, total: 3, score: 100, passed: true });
  });
  it("sai hết → 0, chưa đạt", () => {
    expect(gradeQuiz([1, 0, 2], [0, 1, 0])).toEqual({ correct: 0, total: 3, score: 0, passed: false });
  });
  it("2/3 = 67% chưa đạt; 7/10 = 70% đạt", () => {
    expect(gradeQuiz([1, 0, 2], [1, 0, 0])?.passed).toBe(false);
    expect(gradeQuiz([0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 1, 1, 1])).toEqual({ correct: 7, total: 10, score: 70, passed: true });
  });
  it("thiếu / thừa câu hoặc bài không có câu → null", () => {
    expect(gradeQuiz([1, 0, 2], [1, 0])).toBeNull();
    expect(gradeQuiz([1, 0], [1, 0, 2])).toBeNull();
    expect(gradeQuiz([], [])).toBeNull();
  });
});

describe("isNewCourse", () => {
  const now = new Date("2026-11-23T10:00:00Z");
  it("trong 14 ngày → mới", () => {
    expect(isNewCourse(new Date("2026-11-23T09:00:00Z"), now)).toBe(true);
    expect(isNewCourse(new Date("2026-11-10T11:00:00Z"), now)).toBe(true);
  });
  it("quá 14 ngày, chưa xuất bản, hay hẹn ngày tương lai → không", () => {
    expect(isNewCourse(new Date("2026-11-09T10:00:00Z"), now)).toBe(false);
    expect(isNewCourse(null, now)).toBe(false);
    expect(isNewCourse(new Date("2026-12-01T00:00:00Z"), now)).toBe(false);
  });
});

describe("formatHours", () => {
  it.each([
    [112, "1,9"],
    [120, "2"],
    [53, "0,9"],
    [0, "0"],
  ])("%i phút → %s", (m, s) => {
    expect(formatHours(m)).toBe(s);
  });
});

describe("searchText", () => {
  it("bỏ dấu, chữ thường", () => {
    expect(searchText("Nghiên cứu sản phẩm Amazon 30K+")).toBe("nghien cuu san pham amazon 30k+");
    expect(searchText("  Đồng ĐỘI ")).toBe("dong doi");
  });
});
