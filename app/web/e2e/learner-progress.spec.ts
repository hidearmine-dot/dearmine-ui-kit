import { expect, test } from "@playwright/test";
import { createUser, signIn, sql } from "./db";

// Luồng 1: học viên học xong một bài → tiến độ tăng (cả trên màn hình lẫn trong cơ sở dữ liệu).

test("học viên học xong một bài thì tiến độ khoá tăng", async ({ page, context }) => {
  const learner = await createUser({ label: "learner-progress", role: "learner" });
  await signIn(context, learner);

  // Một khoá mẫu có ≥ 3 bài, bài đầu không phải bài tập (bài tập phải làm đạt mới xong)
  const [course] = await sql<{ id: string; slug: string; title: string }[]>`
    select c.id, c.slug, c.title from courses c
    where c.status = 'published' and c.deleted_at is null
      and (select count(*) from lessons l where l.course_id = c.id) >= 3
      and (select l.type from lessons l where l.course_id = c.id order by l.sort limit 1) <> 'quiz'
    order by c.title limit 1`;
  expect(course).toBeTruthy();
  const percentOf = (page: import("@playwright/test").Page) => page.locator(".meta span", { hasText: "đã xong" }).locator("b");

  // Thư viện khoá học → thẻ khoá → Bắt đầu học
  await page.goto("/courses");
  await page.getByRole("link", { name: new RegExp(course.title) }).first().click();
  await expect(page).toHaveURL(new RegExp(`/courses/${course.slug}$`));
  await expect(percentOf(page)).toHaveText("0%");
  await page.getByRole("link", { name: "Bắt đầu học" }).click();
  await expect(page).toHaveURL(new RegExp(`/learn/${course.slug}/`));

  // Xong bài đầu: sang bài kế, DB có đúng 1 dòng tiến độ
  const firstUrl = page.url();
  await page.getByRole("button", { name: "Xong bài, học tiếp" }).click();
  await expect(page).not.toHaveURL(firstUrl);
  const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from lesson_progress where user_id = ${learner.id} and course_id = ${course.id}`;
  expect(n).toBe(1);

  // Về trang khoá: % tăng, nút thành "Học tiếp"
  await page.goto(`/courses/${course.slug}`);
  await expect(page.getByRole("link", { name: "Học tiếp" })).toBeVisible();
  await expect(percentOf(page)).not.toHaveText("0%");
});
