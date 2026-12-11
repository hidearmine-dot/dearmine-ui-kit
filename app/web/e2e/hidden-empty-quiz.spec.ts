import { expect, test } from "@playwright/test";
import { createUser, signIn, sql } from "./db";

// Bài tập chưa có câu hỏi trong khoá đang đăng: học viên không thấy (mục lục, số bài, %), vào thẳng đường dẫn → 404.
// Giao diện không tạo ra được tình huống này (Admin bị chặn khi đăng) nên dựng thẳng trong cơ sở dữ liệu test.

test("học viên không thấy bài tập chưa có câu hỏi trong khoá đang đăng", async ({ page, context }) => {
  const learner = await createUser({ label: "learner-quiz", role: "learner" });
  await signIn(context, learner);

  const slug = `e2e-quiz-rong-${Date.now().toString(36)}`;
  const [course] = await sql<{ id: string }[]>`
    insert into courses (slug, title, status, published_at, teacher_name)
    values (${slug}, 'Khoá E2E bài tập rỗng', 'published', now(), 'E2E') returning id`;
  const [chapter] = await sql<{ id: string }[]>`insert into chapters (course_id, title, sort) values (${course.id}, 'Chương 1', 0) returning id`;
  await sql`insert into lessons (course_id, chapter_id, title, type, source_url, minutes, sort)
    values (${course.id}, ${chapter.id}, 'Bài video', 'video', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 5, 0)`;
  const [quiz] = await sql<{ id: string }[]>`
    insert into lessons (course_id, chapter_id, title, type, minutes, sort)
    values (${course.id}, ${chapter.id}, 'Bài tập chưa có câu', 'quiz', 5, 1) returning id`;

  await page.goto(`/courses/${slug}`);
  await expect(page.locator(".meta span", { hasText: "bài học" }).locator("b")).toHaveText("1");
  await expect(page.getByText("Bài tập chưa có câu")).toHaveCount(0);
  await expect(page.getByText("Bài video").first()).toBeVisible();

  // Vào thẳng đường dẫn bài tập rỗng → đúng mã 404
  const res = await page.goto(`/learn/${slug}/${quiz.id}`);
  expect(res?.status()).toBe(404);

  // Có câu hỏi rồi thì hiện lại
  await sql`insert into quiz_questions (lesson_id, question, options, correct_index, sort)
    values (${quiz.id}, 'Câu 1?', ${sql.json(["A", "B"])}, 0, 0)`;
  await page.goto(`/courses/${slug}`);
  await expect(page.getByText("Bài tập chưa có câu").first()).toBeVisible();
});
