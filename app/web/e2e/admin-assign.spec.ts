import { expect, test } from "@playwright/test";
import { createDepartment, createUser, signIn, sql } from "./db";

// Luồng 3: Admin giao khoá cho một phòng ban → học viên phòng đó thấy việc trên bảng việc và một thông báo ở chuông;
// học viên phòng khác không thấy gì.

test("Admin giao khoá cho phòng ban, học viên thấy việc và thông báo", async ({ browser }) => {
  const dept = `E2E Phòng ${Date.now().toString(36)}`;
  const deptId = await createDepartment(dept);
  const admin = await createUser({ label: "admin-assign", role: "admin" });
  const learner = await createUser({ label: "learner-assigned", role: "learner", departmentId: deptId });
  const outsider = await createUser({ label: "learner-outside", role: "learner" });

  const [course] = await sql<{ id: string; title: string }[]>`
    select id, title from courses where status = 'published' and deleted_at is null order by title limit 1`;
  expect(course).toBeTruthy();

  const adminCtx = await browser.newContext();
  await signIn(adminCtx, admin);
  const page = await adminCtx.newPage();
  await page.goto(`/admin/courses/${course.id}`);

  // Chọn phòng ban, đặt hạn 3 ngày nữa, giao
  await page.getByRole("button", { name: dept, exact: true }).click();
  const due = new Date(Date.now() + 3 * 24 * 3600 * 1000).toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
  await page.getByLabel(/Hạn hoàn thành/).fill(due);
  await page.getByRole("button", { name: "Giao khoá" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Đã giao cho 1 người" })).toBeVisible();

  // DB: đúng một việc + một thông báo cho học viên trong phòng, không có gì cho người ngoài
  const count = async (table: "tasks" | "notifications", userId: string) =>
    (await sql<{ n: number }[]>`select count(*)::int as n from ${sql(table)} where user_id = ${userId}`)[0].n;
  expect(await count("tasks", learner.id)).toBe(1);
  expect(await count("notifications", learner.id)).toBe(1);
  expect(await count("tasks", outsider.id)).toBe(0);

  // Học viên trong phòng: bảng việc có thẻ giao khoá, chuông có 1 thông báo chưa đọc
  const learnerCtx = await browser.newContext();
  await signIn(learnerCtx, learner);
  const lp = await learnerCtx.newPage();
  await lp.goto("/board");
  await expect(lp.getByRole("group", { name: /^Cần học, 1 việc/ })).toContainText(`Học khoá “${course.title}”`);
  await lp.getByRole("button", { name: "Thông báo, 1 chưa đọc" }).click();
  await expect(lp.getByRole("dialog", { name: "Thông báo" })).toContainText(course.title);

  // Người ngoài phòng: không có việc, không có thông báo chưa đọc
  const outCtx = await browser.newContext();
  await signIn(outCtx, outsider);
  const op = await outCtx.newPage();
  await op.goto("/board");
  await expect(op.getByText("Bảng việc của bạn đang trống")).toBeVisible();
  await expect(op.getByRole("button", { name: "Thông báo", exact: true })).toBeVisible();

  await adminCtx.close();
  await learnerCtx.close();
  await outCtx.close();
});
