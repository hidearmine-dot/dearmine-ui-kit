// Hàm thuần cho khoá học và phòng học (có test trong tests/course-progress.test.ts).

/** Đạt bài tập khi đúng từ 70% trở lên (docs/project-overview-pdr.md mục 4). */
export const QUIZ_PASS_SCORE = 70;
/** Khoá xuất bản trong 14 ngày gần nhất có nhãn "Mới". */
export const NEW_COURSE_DAYS = 14;

/** Tên loại bài hiện trên giao diện (như A.typeName của mockup). */
export const LESSON_TYPE_NAME = { video: "Video", slides: "Slide", doc: "Tài liệu", sheet: "Bảng tính", quiz: "Bài tập" } as const;

/** % tiến độ =số bài đã xong / tổng số bài, làm tròn; khoá chưa có bài → 0. */
export function progressPercent(done: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((done / total) * 100)));
}

/**
 * Học viên có thấy bài này không: bài tập chưa có câu hỏi trong khoá ĐANG ĐĂNG thì ẩn (làm không được, nộp cũng không đạt,
 * lại chặn mất % tiến độ). Khoá nháp (chỉ Admin thấy) hiện đủ để còn soạn. Bản SQL tương ứng: `LEARNABLE_LESSON` ở `server/queries/learnable.ts`.
 */
export function isLearnableLesson(lesson: { type: string; questionCount: number }, courseStatus: "draft" | "published"): boolean {
  return courseStatus !== "published" || lesson.type !== "quiz" || lesson.questionCount > 0;
}

/** Bài để "Học tiếp": bài chưa xong đầu tiên theo thứ tự khoá; xong hết → null. */
export function resumeLesson<T extends { id: string }>(lessons: T[], doneIds: ReadonlySet<string>): T | null {
  return lessons.find((l) => !doneIds.has(l.id)) ?? null;
}

export function isNewCourse(publishedAt: Date | null, now: Date = new Date()): boolean {
  if (!publishedAt) return false;
  const age = now.getTime() - publishedAt.getTime();
  return age >= 0 && age < NEW_COURSE_DAYS * 24 * 60 * 60 * 1000;
}

export type QuizGrade = { correct: number; total: number; score: number; passed: boolean };

/** Chấm bài: mỗi câu một đáp án. Thiếu câu hoặc thừa câu → null (phải trả lời hết). */
export function gradeQuiz(correctIndexes: readonly number[], answers: readonly number[]): QuizGrade | null {
  const total = correctIndexes.length;
  if (total === 0 || answers.length !== total) return null;
  const correct = correctIndexes.filter((c, i) => answers[i] === c).length;
  const score = Math.round((correct / total) * 100);
  return { correct, total, score, passed: score >= QUIZ_PASS_SCORE };
}

/** Phút → giờ, một chữ số thập phân kiểu Việt Nam: 112 → "1,9"; 120 → "2". */
export function formatHours(minutes: number): string {
  const h = Math.round((minutes / 60) * 10) / 10;
  return String(h).replace(".", ",");
}

/** Chữ để tìm kiếm: chữ thường, bỏ dấu tiếng Việt (gõ "nghien cuu" vẫn ra "Nghiên cứu"). */
export function searchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}
