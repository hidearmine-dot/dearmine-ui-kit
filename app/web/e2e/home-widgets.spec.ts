import { expect, test, type Page } from "@playwright/test";
import { createUser, signIn } from "./db";

// Trang chủ kiểu "thêm tiện ích": mặc định ngày + giờ + lời chào + vòng tuần (luôn hiện) ở góc trên trái; bật / gỡ từng tiện ích
// (cụm chữ không xê dịch); lựa chọn nhớ qua tải lại và đổi trang.

/** Số tiện ích đã ghi xuống localStorage (store "không gian" gom ghi 300ms). */
const savedCount = (page: Page, n: number) =>
  page.waitForFunction((want) => {
    const raw = window.localStorage.getItem("dm-space");
    return (raw ? (JSON.parse(raw).state?.homeWidgets?.length ?? 0) : 0) === want;
  }, n);

/** Chỗ của cụm chữ trong #view (offset không tính transform nên không lệch vì hiệu ứng hiện dần) + cỡ giờ. */
const helloSpot = (page: Page) =>
  page.evaluate(() => {
    const hello = document.querySelector<HTMLElement>(".hello")!;
    const clock = document.querySelector<HTMLElement>(".home-clock")!;
    return [hello.offsetLeft, hello.offsetTop, clock.offsetTop, clock.offsetHeight];
  });

test("trang chủ mặc định gọn, thêm / gỡ tiện ích và nhớ lựa chọn", async ({ page, context }) => {
  const learner = await createUser({ label: "learner-widgets", role: "learner", name: "Lan Widget" });
  await signIn(context, learner);
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));

  const timer = page.getByRole("region", { name: "Đồng hồ tập trung" });
  const today = page.getByRole("heading", { name: "Việc hôm nay" });
  const jar = page.getByRole("link", { name: /Ghé góc tịnh tâm/ });
  const week = page.getByLabel(/^7 ngày gần nhất/);
  const resume = page.locator('[data-widget="resume"]');

  // Mặc định: ngày, giờ, lời chào, vòng tuần — không có ô nào; vòng tuần không có nút gỡ
  await page.goto("/");
  await expect(page.locator(".home-clock")).toHaveText(/^\d{2}:\d{2}$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Lan Widget");
  await expect(page.locator(".hello .eyebrow")).toHaveText(/^(Thứ|Chủ)/);
  await expect(week).toBeVisible();
  await expect(page.locator(".widget")).toHaveCount(0);
  for (const w of [timer, today, jar, resume]) await expect(w).toHaveCount(0);
  // Cụm chữ ở góc trên trái ngay từ đầu: bật / gỡ tiện ích không làm nó xê dịch
  const spotAlone = await helloSpot(page);

  // Mở bảng chọn, bật đủ 4 tiện ích (không còn Câu nhắc nhẹ, Vòng tuần)
  const add = page.getByRole("button", { name: "Thêm tiện ích" });
  await add.click();
  const pop = page.getByRole("dialog", { name: "Tiện ích trang chủ" });
  await expect(pop).toBeVisible();
  await expect(pop.getByRole("button")).toHaveCount(5); // 4 tiện ích + nút đóng
  for (const label of ["Đồng hồ tập trung", "Học tiếp", "Việc hôm nay", "Lời nhắn hôm nay"]) {
    const opt = pop.getByRole("button", { name: new RegExp(`^${label}`) });
    await opt.click();
    await expect(opt).toHaveAttribute("aria-pressed", "true");
  }
  for (const w of [timer, today, jar, week, resume]) await expect(w).toBeVisible();
  expect(await helloSpot(page)).toEqual(spotAlone);

  // Esc đóng bảng chọn, focus quay về nút "+"
  await page.keyboard.press("Escape");
  await expect(pop).toHaveCount(0);
  await expect(add).toBeFocused();

  // Tải lại vẫn nhớ
  await savedCount(page, 4);
  await page.reload();
  for (const w of [timer, today, jar, week, resume]) await expect(w).toBeVisible();

  // Gỡ "Việc hôm nay" bằng nút x của chính nó (Tab tới cũng thấy nút)
  await page.getByRole("button", { name: "Gỡ tiện ích Việc hôm nay" }).click();
  await expect(today).toHaveCount(0);
  await expect(timer).toBeVisible();

  // Đổi trang rồi quay lại: vẫn đúng 3 tiện ích
  const dock = page.getByRole("navigation", { name: "Điều hướng" });
  await dock.getByRole("link", { name: "Khoá học" }).click();
  await expect(page).toHaveURL(/\/courses$/);
  await dock.getByRole("link", { name: "Không gian" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(timer).toBeVisible();
  await expect(today).toHaveCount(0);

  // Tải lại: vẫn đã gỡ
  await savedCount(page, 3);
  await page.reload();
  await expect(timer).toBeVisible();
  await expect(today).toHaveCount(0);

  // Bỏ chọn trong bảng cũng gỡ được
  await add.click();
  await pop.getByRole("button", { name: /^Đồng hồ tập trung/ }).click();
  await expect(timer).toHaveCount(0);
  expect(await helloSpot(page)).toEqual(spotAlone);

  expect(errors).toEqual([]);
});
