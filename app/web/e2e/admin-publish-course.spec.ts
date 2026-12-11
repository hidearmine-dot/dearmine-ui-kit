import { expect, test } from "@playwright/test";
import { createUser, signIn, sql } from "./db";

// Luồng 2: Admin tạo và xuất bản một khoá → học viên thấy khoá đó trong thư viện.

test("Admin tạo rồi đăng một khoá, học viên thấy khoá trong thư viện", async ({ browser }) => {
  const admin = await createUser({ label: "admin-publish", role: "admin" });
  const learner = await createUser({ label: "learner-sees", role: "learner" });
  const title = `Khoá E2E ${Date.now().toString(36)}`;

  const adminCtx = await browser.newContext();
  await signIn(adminCtx, admin);
  const page = await adminCtx.newPage();

  // Tạo khoá nháp → màn soạn
  await page.goto("/admin/courses");
  await page.getByRole("button", { name: "Tạo khoá" }).first().click();
  await expect(page).toHaveURL(/\/admin\/courses\/[0-9a-f-]{36}$/);
  const courseId = page.url().split("/").pop() as string;

  // Đặt tên khoá
  await page.getByLabel("Tên khoá học").fill(title);
  await page.getByRole("button", { name: "Lưu thông tin khoá" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Đã lưu thông tin khoá" })).toBeVisible();

  // Thêm một bài từ link YouTube (link sai thì báo lỗi, không cho lưu)
  await page.getByRole("button", { name: "Thêm bài từ link" }).click();
  await page.getByLabel("Link học liệu").fill("https://example.com/khong-phai-youtube");
  await page.getByLabel("Tên bài").fill("Bài thử");
  await page.getByLabel("Link học liệu").blur();
  await expect(page.getByRole("alert").filter({ hasText: /link/i })).toBeVisible();
  await expect(page.getByRole("button", { name: "Thêm bài", exact: true })).toBeDisabled();
  await page.getByLabel("Link học liệu").fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  await expect(page.getByText(/Nhận ra/)).toBeVisible();
  await page.getByRole("button", { name: "Thêm bài", exact: true }).click();
  await expect(page.getByRole("button", { name: "Bài thử", exact: true })).toBeVisible();

  // Chưa đăng: học viên chưa thấy khoá
  const learnerCtx = await browser.newContext();
  await signIn(learnerCtx, learner);
  const learnerPage = await learnerCtx.newPage();
  await learnerPage.goto("/courses");
  await expect(learnerPage.getByRole("heading", { name: "Thư viện khoá học" })).toBeVisible();
  await expect(learnerPage.getByText(title)).toHaveCount(0);

  // Đăng khoá
  await page.getByRole("button", { name: "Đăng khoá học" }).click();
  await expect(page.getByText("Đã đăng", { exact: true })).toBeVisible();
  const [row] = await sql<{ status: string; published_at: Date | null }[]>`select status, published_at from courses where id = ${courseId}`;
  expect(row.status).toBe("published");
  expect(row.published_at).not.toBeNull();

  // Học viên thấy khoá với nhãn "Mới" và mở được trang khoá
  await learnerPage.reload();
  const card = learnerPage.getByRole("link", { name: new RegExp(title) });
  await expect(card).toBeVisible();
  await expect(card).toContainText("Mới");
  await card.click();
  await expect(learnerPage.getByRole("heading", { name: title })).toBeVisible();

  await adminCtx.close();
  await learnerCtx.close();
});
