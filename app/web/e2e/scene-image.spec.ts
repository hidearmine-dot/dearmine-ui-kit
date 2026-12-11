import { expect, test, type Browser, type Page } from "@playwright/test";
import { createUser, signIn } from "./db";

// Ảnh cảnh nền (SceneLayer): có sẵn trong HTML máy chủ, màn hẹp tải bản 1200px, đổi cảnh không chớp nền trống.
// Cần ảnh thật trong public/media/images/scenes (kể cả bản -1200: `node scripts/make-scene-sizes.mjs`).

const SCENES = "/media/images/scenes/";

async function openSpace(browser: Browser, label: string, opts: { width: number; height: number; reducedMotion?: "reduce" }) {
  const user = await createUser({ label, role: "learner" });
  const ctx = await browser.newContext({ viewport: { width: opts.width, height: opts.height }, reducedMotion: opts.reducedMotion });
  await signIn(ctx, user);
  const page = await ctx.newPage();
  const requested: string[] = [];
  const errors: string[] = [];
  page.on("request", (r) => r.url().includes(SCENES) && requested.push(new URL(r.url()).pathname));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return { page, requested, errors };
}

/** File ảnh trình duyệt đã tải xong và đang vẽ ("" = chưa xong / lỗi). */
const shownFile = (page: Page, nth = 0) =>
  page
    .locator("#scene-art img")
    .nth(nth)
    .evaluate((el: HTMLImageElement) => (el.complete && el.naturalWidth > 0 ? new URL(el.currentSrc).pathname : ""));

async function pickScene(page: Page, name: string) {
  await page.getByRole("button", { name: "Cảnh nền" }).click();
  // "Biển hoàng hôn" có cả ảnh lẫn tranh vẽ: nhóm ảnh đứng trước
  await page.getByRole("button", { name, exact: true }).first().click();
}

test("ảnh nền có ngay trong HTML máy chủ, màn 375px tải bản 1200px", async ({ browser }) => {
  const { page, requested, errors } = await openSpace(browser, "scene-ssr", { width: 375, height: 812 });
  const res = await page.goto("/");
  const html = (await res?.text()) ?? "";
  // Không phải chờ JS mới có ảnh: thẻ <img> (ưu tiên tải cao) nằm sẵn trong HTML
  expect(html).toMatch(/<img[^>]*srcset="[^"]*desk-lamp-1200\.jpg 1200w/i);
  expect(html).toMatch(/<img[^>]*fetchpriority="high"/i);

  await expect(page.locator("#scene-art img")).toHaveCount(1);
  await expect.poll(() => shownFile(page)).toBe(`${SCENES}desk-lamp-1200.jpg`);
  expect(requested).toContain(`${SCENES}desk-lamp-1200.jpg`);
  expect(requested).not.toContain(`${SCENES}desk-lamp.jpg`);
  expect(errors).toEqual([]);
});

test("đổi cảnh: ảnh cũ ở lại đến khi ảnh mới tải xong, rồi mới bỏ", async ({ browser }) => {
  const { page, errors } = await openSpace(browser, "scene-swap", { width: 1440, height: 900 });
  await page.goto("/");
  await expect.poll(() => shownFile(page)).toBe(`${SCENES}desk-lamp.jpg`);

  // Giữ ảnh mới lại để thấy rõ lúc chờ
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\/scenes\/forest(-1200)?\.jpg$/, async (route) => {
    await gate;
    await route.continue();
  });
  await pickScene(page, "Rừng sương");

  const imgs = page.locator("#scene-art img");
  await expect(imgs).toHaveCount(2);
  await expect(imgs.nth(1)).toHaveClass(/wait/);
  // Ảnh cũ vẫn hiện rõ bên dưới — không có lúc nền trống
  await expect(imgs.nth(0)).not.toHaveClass(/wait/);
  await expect.poll(() => imgs.nth(0).evaluate((el) => getComputedStyle(el).opacity)).toBe("1");

  release();
  await expect(imgs.nth(1)).not.toHaveClass(/wait/);
  // Hiện dần xong (1 giây) thì chỉ còn ảnh mới
  await expect(imgs).toHaveCount(1);
  await expect(imgs.first()).toHaveAttribute("src", `${SCENES}forest.jpg`);
  expect(errors).toEqual([]);
});

test("giảm chuyển động: đổi cảnh xong là bỏ ảnh cũ ngay, không chờ hiệu ứng", async ({ browser }) => {
  const { page, errors } = await openSpace(browser, "scene-reduced", { width: 1440, height: 900, reducedMotion: "reduce" });
  await page.goto("/");
  await expect.poll(() => shownFile(page)).not.toBe("");
  await pickScene(page, "Hồ sớm mai");
  const imgs = page.locator("#scene-art img");
  await expect(imgs).toHaveCount(1, { timeout: 5_000 });
  await expect(imgs.first()).toHaveAttribute("src", `${SCENES}lake.jpg`);
  expect(errors).toEqual([]);
});

test("thiếu file 1200px: vẫn có ảnh (tải lại bằng bản 2400px)", async ({ browser }) => {
  const { page } = await openSpace(browser, "scene-fallback", { width: 375, height: 812 });
  await page.route(/\/scenes\/(desk-lamp|ocean)-1200\.jpg$/, (route) => route.fulfill({ status: 404, body: "" }));
  // Ảnh trong HTML máy chủ (có thể lỗi trước khi React gắn sự kiện)
  await page.goto("/");
  const imgs = page.locator("#scene-art img");
  await expect.poll(() => shownFile(page)).toBe(`${SCENES}desk-lamp.jpg`);

  // Ảnh thêm sau khi đổi cảnh
  await pickScene(page, "Biển hoàng hôn");
  await expect(imgs).toHaveCount(1);
  await expect(imgs.first()).toHaveAttribute("src", `${SCENES}ocean.jpg`);
  await expect(imgs.first()).not.toHaveAttribute("srcset", /.+/);
  await expect.poll(() => shownFile(page)).toBe(`${SCENES}ocean.jpg`);
  await expect(page.locator("#scene")).toHaveClass(/photo/);
});
