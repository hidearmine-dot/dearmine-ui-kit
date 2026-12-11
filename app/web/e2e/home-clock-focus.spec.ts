import { expect, test, type Locator, type Page } from "@playwright/test";
import { vnClock } from "../src/lib/dates";
import { createUser, signIn } from "./db";

// Trang chủ: không có hai đồng hồ (ô giờ nhỏ ở cụm trên ẩn khi đang ở "/"), ô giờ nhỏ theo giờ Việt Nam dù máy đặt múi giờ khác,
// và gỡ tiện ích bằng bàn phím thì focus không rơi mất.

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
};

test("ô giờ nhỏ ẩn ở trang chủ, hiện ở trang khác theo giờ Việt Nam, cụm trên không xê dịch", async ({ browser }) => {
  const user = await createUser({ label: "home-clock", role: "learner" });
  // Máy đặt giờ New York (lệch Việt Nam 11–12 tiếng): ô giờ vẫn phải là giờ Việt Nam
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: "America/New_York" });
  await signIn(ctx, user);
  const page = await ctx.newPage();
  const errors = errorsOf(page);

  const clock = page.locator("#top #clock");
  const streak = page.locator("#top .streak");
  await page.goto("/");
  await expect(page.locator(".home-clock")).toHaveText(/^\d{2}:\d{2}$/);
  await expect.poll(() => page.locator(".home-clock").textContent()).toBe(vnClock());
  await expect(clock).toHaveCount(0);
  const streakAtHome = await streak.boundingBox();

  const dock = page.getByRole("navigation", { name: "Điều hướng" });
  await dock.getByRole("link", { name: "Khoá học" }).click();
  await expect(page).toHaveURL(/\/courses$/);
  await expect(clock).toBeVisible();
  await expect.poll(() => clock.textContent()).toBe(vnClock());
  // Cụm neo bên phải: thêm / bớt ô giờ ở đầu cụm không đẩy các ô còn lại
  expect(await streak.boundingBox()).toEqual(streakAtHome);

  // Quay về trang chủ: ô giờ nhỏ lại ẩn
  await dock.getByRole("link", { name: "Không gian" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(clock).toHaveCount(0);
  expect(errors).toEqual([]);
  await ctx.close();
});

const xOf = (page: Page, label: string) => page.getByRole("button", { name: `Gỡ tiện ích ${label}` });
const visibleX = (x: Locator) => expect.poll(() => x.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");

async function enable(page: Page, labels: string[]) {
  await page.getByRole("button", { name: "Thêm tiện ích" }).click();
  const pop = page.getByRole("dialog", { name: "Tiện ích trang chủ" });
  for (const label of labels) await pop.getByRole("button", { name: new RegExp(`^${label}`) }).click();
  await pop.getByRole("button", { name: "Đóng bảng tiện ích" }).click();
  await expect(pop).toHaveCount(0);
}

test("gỡ tiện ích bằng bàn phím: focus sang tiện ích kế tiếp, hết thì về nút +", async ({ page, context }) => {
  const user = await createUser({ label: "home-focus", role: "learner" });
  await signIn(context, user);
  const errors = errorsOf(page);
  await page.goto("/");
  const add = page.getByRole("button", { name: "Thêm tiện ích" });
  await enable(page, ["Đồng hồ tập trung", "Học tiếp", "Việc hôm nay"]);

  // Thứ tự trên trang: nút + → Đồng hồ tập trung → Học tiếp → Việc hôm nay
  await xOf(page, "Học tiếp").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-widget="resume"]')).toHaveCount(0);
  await expect(xOf(page, "Việc hôm nay")).toBeFocused();
  await visibleX(xOf(page, "Việc hôm nay"));

  // Gỡ cái cuối: không còn cái nào phía sau thì sang tiện ích trước đó
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-widget="today"]')).toHaveCount(0);
  await expect(xOf(page, "Đồng hồ tập trung")).toBeFocused();

  // Gỡ nốt: focus về nút +, Tab tiếp đi tiếp từ đó (không nhảy từ đầu trang)
  await page.keyboard.press("Enter");
  await expect(page.locator(".widget")).toHaveCount(0);
  await expect(add).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(add).not.toBeFocused();
  await page.keyboard.press("Tab");
  await expect(add).toBeFocused();

  // Gỡ bằng chuột: focus vẫn chuyển sang tiện ích kế tiếp nhưng không hiện viền focus
  await enable(page, ["Đồng hồ tập trung", "Việc hôm nay"]);
  await xOf(page, "Đồng hồ tập trung").click();
  await expect(page.locator('[data-widget="timer"]')).toHaveCount(0);
  await expect(xOf(page, "Việc hôm nay")).toBeFocused();
  expect(await xOf(page, "Việc hôm nay").evaluate((el) => el.matches(":focus-visible"))).toBe(false);
  expect(errors).toEqual([]);
});
