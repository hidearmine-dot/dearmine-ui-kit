import { describe, expect, it } from "vitest";
import { currentOrder, moveItem, planCourseOrder } from "@/lib/course-order";
import { checkLessonSource } from "@/lib/lesson-source";
import { MAX_SLUG_LENGTH, slugify, uniqueSlug } from "@/lib/slug";
import { quizQuestionInput } from "@/lib/validation/admin-courses";

describe("slugify", () => {
  it.each([
    ["Nghiên cứu sản phẩm Amazon 30K+", "nghien-cuu-san-pham-amazon-30k"],
    ["Đọc báo cáo Radar mỗi sáng", "doc-bao-cao-radar-moi-sang"],
    ["  PPC   Amazon — từ số 0!  ", "ppc-amazon-tu-so-0"],
    ["Ưu đãi ĐẶC BIỆT", "uu-dai-dac-biet"],
    ["!!!", "khoa-hoc"],
    ["", "khoa-hoc"],
    ["<script>alert(1)</script>", "script-alert-1-script"],
  ])("%s → %s", (title, slug) => {
    expect(slugify(title)).toBe(slug);
  });

  it("cắt còn tối đa 80 ký tự, không để gạch ngang ở cuối", () => {
    const slug = slugify("chữ ".repeat(60));
    expect(slug.length).toBeLessThanOrEqual(MAX_SLUG_LENGTH);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("uniqueSlug", () => {
  it("chưa ai dùng → giữ nguyên", () => {
    expect(uniqueSlug("ppc", new Set(["seo"]))).toBe("ppc");
  });
  it("đã có → thêm -2, -3…", () => {
    expect(uniqueSlug("ppc", new Set(["ppc"]))).toBe("ppc-2");
    expect(uniqueSlug("ppc", new Set(["ppc", "ppc-2", "ppc-3"]))).toBe("ppc-4");
  });
  it("slug dài vẫn không vượt 80 ký tự sau khi thêm số", () => {
    const base = "a".repeat(MAX_SLUG_LENGTH);
    expect(uniqueSlug(base, new Set([base])).length).toBe(MAX_SLUG_LENGTH);
  });
});

describe("checkLessonSource", () => {
  const yt = "https://youtu.be/aqz-KE-bpKQ";
  const slides = "https://docs.google.com/presentation/d/1EAYk18WDjIG-zp_0vLm3CsfQh_i8eXc67Jo2O9C6Vuc/edit";
  const drive = "https://drive.google.com/file/d/1AbCdEfGhIjKlMn/view";

  it("link tự biết loại → điền loại luôn", () => {
    expect(checkLessonSource(yt, null)).toMatchObject({ ok: true, type: "video" });
    expect(checkLessonSource(slides, null)).toMatchObject({ ok: true, type: "slides" });
  });
  it("link sai → không cho lưu", () => {
    for (const bad of ["", "https://example.com/x", "javascript:alert(1)", "https://drive.google.com/drive/folders/1AbCdEfGhIjKlMn"]) {
      expect(checkLessonSource(bad, null)).toMatchObject({ ok: false, reason: "invalid-link" });
    }
  });
  it("file Drive → phải tự chọn loại; chọn video / slide / tài liệu thì được", () => {
    expect(checkLessonSource(drive, null)).toMatchObject({ ok: false, reason: "pick-type" });
    for (const type of ["video", "slides", "doc"] as const) {
      expect(checkLessonSource(drive, type)).toMatchObject({ ok: true, type });
    }
    expect(checkLessonSource(drive, "sheet")).toMatchObject({ ok: false, reason: "type-mismatch" });
  });
  it("loại không khớp link → từ chối", () => {
    expect(checkLessonSource(yt, "doc")).toMatchObject({ ok: false, reason: "type-mismatch" });
    expect(checkLessonSource(slides, "slides")).toMatchObject({ ok: true });
  });
});

describe("planCourseOrder", () => {
  const chapters = [
    { id: "c1", sort: 0 },
    { id: "c2", sort: 1 },
  ];
  const lessons = [
    { id: "a", chapterId: "c1", sort: 0 },
    { id: "b", chapterId: "c1", sort: 1 },
    { id: "c", chapterId: "c2", sort: 2 },
  ];

  it("thứ tự như cũ → không ghi gì", () => {
    expect(planCourseOrder(chapters, lessons, currentOrder(chapters, lessons))).toEqual({ chapters: [], lessons: [] });
  });
  it("đổi chỗ hai bài trong chương → đánh số lại cả khoá", () => {
    const plan = planCourseOrder(chapters, lessons, [
      { chapterId: "c1", lessonIds: ["b", "a"] },
      { chapterId: "c2", lessonIds: ["c"] },
    ]);
    expect(plan?.lessons).toEqual([
      { id: "b", chapterId: "c1", sort: 0 },
      { id: "a", chapterId: "c1", sort: 1 },
    ]);
  });
  it("đổi chỗ hai chương → bài của chương lên trước được đánh số trước", () => {
    const plan = planCourseOrder(chapters, lessons, [
      { chapterId: "c2", lessonIds: ["c"] },
      { chapterId: "c1", lessonIds: ["a", "b"] },
    ]);
    expect(plan?.chapters).toEqual([
      { id: "c2", sort: 0 },
      { id: "c1", sort: 1 },
    ]);
    expect(plan?.lessons.map((l) => [l.id, l.sort])).toEqual([
      ["c", 0],
      ["a", 1],
      ["b", 2],
    ]);
  });
  it("chuyển bài sang chương khác", () => {
    const plan = planCourseOrder(chapters, lessons, [
      { chapterId: "c1", lessonIds: ["a"] },
      { chapterId: "c2", lessonIds: ["c", "b"] },
    ]);
    expect(plan?.lessons).toContainEqual({ id: "b", chapterId: "c2", sort: 2 });
  });
  it("thiếu bài, thừa bài, lặp bài, chương lạ → null", () => {
    expect(planCourseOrder(chapters, lessons, [{ chapterId: "c1", lessonIds: ["a", "b"] }, { chapterId: "c2", lessonIds: [] }])).toBeNull();
    expect(planCourseOrder(chapters, lessons, [{ chapterId: "c1", lessonIds: ["a", "b", "x"] }, { chapterId: "c2", lessonIds: ["c"] }])).toBeNull();
    expect(planCourseOrder(chapters, lessons, [{ chapterId: "c1", lessonIds: ["a", "a"] }, { chapterId: "c2", lessonIds: ["b", "c"] }])).toBeNull();
    expect(planCourseOrder(chapters, lessons, [{ chapterId: "c1", lessonIds: ["a", "b", "c"] }, { chapterId: "zz", lessonIds: [] }])).toBeNull();
    expect(planCourseOrder(chapters, lessons, [{ chapterId: "c1", lessonIds: ["a", "b", "c"] }])).toBeNull();
  });
  it("bài mới (sort lớn nhất) xếp cuối chương của nó", () => {
    const withNew = [...lessons, { id: "n", chapterId: "c1", sort: 99 }];
    expect(currentOrder(chapters, withNew)).toEqual([
      { chapterId: "c1", lessonIds: ["a", "b", "n"] },
      { chapterId: "c2", lessonIds: ["c"] },
    ]);
  });
});

describe("moveItem", () => {
  it("chuyển phần tử, vị trí sai thì giữ nguyên", () => {
    expect(moveItem([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
    expect(moveItem([1, 2, 3], 5, 0)).toEqual([1, 2, 3]);
  });
});

describe("quizQuestionInput", () => {
  const base = { id: null, lessonId: "3f1c6a52-6a0f-4b6e-9a43-2d8c1b8f0a11", question: "Câu?", options: ["A", "B"], correctIndex: 1 };
  it("2–6 lựa chọn, đáp án đúng nằm trong danh sách", () => {
    expect(quizQuestionInput.safeParse(base).success).toBe(true);
    expect(quizQuestionInput.safeParse({ ...base, options: ["A"], correctIndex: 0 }).success).toBe(false);
    expect(quizQuestionInput.safeParse({ ...base, options: ["A", "B", "C", "D", "E", "F", "G"] }).success).toBe(false);
    expect(quizQuestionInput.safeParse({ ...base, correctIndex: 2 }).success).toBe(false);
    expect(quizQuestionInput.safeParse({ ...base, options: ["A", "   "] }).success).toBe(false);
  });
});
