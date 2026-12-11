import { sql } from "drizzle-orm";

/**
 * Điều kiện SQL "học viên thấy bài này" — bản SQL của `isLearnableLesson` (lib/course-progress.ts):
 * bài tập chưa có câu hỏi trong khoá đang đăng thì ẩn khỏi mục lục, số bài, % tiến độ, "Học tiếp".
 * Viết bằng tên bảng cố định (không dùng cột Drizzle) vì truy vấn một bảng của Drizzle bỏ tên bảng trước cột,
 * làm truy vấn con so sánh nhầm. Dùng trong truy vấn có `from lessons` hoặc nối `lessons` (không đặt bí danh).
 */
export const LEARNABLE_LESSON = sql.raw(
  `(lessons.type <> 'quiz'
    or exists (select 1 from quiz_questions qq where qq.lesson_id = lessons.id)
    or not exists (select 1 from courses cc where cc.id = lessons.course_id and cc.status = 'published'))`,
);
