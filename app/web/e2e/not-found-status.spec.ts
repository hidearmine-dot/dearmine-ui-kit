import { expect, test } from "@playwright/test";
import { createUser, signIn } from "./db";

// Các đường 404 phải vẫn trả mã 404 dù các trang đã chia khối dữ liệu bằng <Suspense> (không dùng loading.tsx cấp trang):
// kiểm tra tồn tại làm trước khi trang bắt đầu gửi.

test("các đường 404 trả đúng mã 404, chưa đăng nhập thì về /login", async ({ browser }) => {
  const learner = await createUser({ label: "learner-404", role: "learner" });
  const admin = await createUser({ label: "admin-404", role: "admin" });
  const none = "00000000-0000-4000-8000-000000000000";

  const lctx = await browser.newContext();
  await signIn(lctx, learner);
  const lp = await lctx.newPage();
  for (const path of ["/admin/courses", "/admin/users", "/courses/khong-co-khoa-nay", `/learn/khong-co/${none}`, "/trang-khong-co"]) {
    const res = await lp.goto(path);
    expect(res?.status(), `học viên vào ${path}`).toBe(404);
  }
  // Trang 404 vẫn nằm trong lớp không gian (còn dock) và có nút về Không gian
  await expect(lp.getByRole("link", { name: /Về Không gian/ }).first()).toBeVisible();

  const actx = await browser.newContext();
  await signIn(actx, admin);
  const ap = await actx.newPage();
  for (const path of [`/admin/courses/${none}`, "/admin/courses/khong-phai-uuid"]) {
    const res = await ap.goto(path);
    expect(res?.status(), `Admin vào ${path}`).toBe(404);
  }

  const anon = await browser.newContext();
  const res = await anon.request.get("/courses", { maxRedirects: 0 });
  expect([302, 307]).toContain(res.status());
  expect(res.headers()["location"]).toContain("/login");

  await lctx.close();
  await actx.close();
  await anon.close();
});
