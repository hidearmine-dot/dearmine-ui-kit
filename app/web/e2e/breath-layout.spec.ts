import { expect, test } from "@playwright/test";
import { createUser, signIn } from "./db";

for (const mobile of [false, true]) {
  test.describe(mobile ? "Điện thoại" : "Máy tính", () => {
    test.use({
      viewport: mobile ? { width: 360, height: 800 } : { width: 1440, height: 900 },
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: mobile ? "reduce" : "no-preference",
    });

    test("theo trọn vòng thở, dừng và bắt đầu lại", async ({ page, context }) => {
      const learner = await createUser({ label: "breath-layout", role: "learner" });
      await signIn(context, learner);
      await page.goto("/heal");
      const tile = page.getByRole("region", { name: "Thở 4 7 8" });
      const start = tile.getByRole("button", { name: "Bắt đầu thở" });
      await expect(start).toBeVisible();
      const count = tile.locator(".breath-controls small");
      await expect(count).toHaveText("Hôm nay bạn đã thở 0 vòng");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
      expect((await start.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      if (mobile) await start.tap();
      else {
        await start.focus();
        await page.keyboard.press("Enter");
      }
      const current = tile.locator('[aria-current="step"]');
      await expect(current).toContainText("Hít vào");
      if (mobile) await expect(tile.locator(".orb")).toHaveCSS("transform", "none");
      await expect(current).toContainText("Giữ lại");
      await expect(current).toContainText("Thở ra");
      await expect(current).toContainText("Hít vào");
      await expect(count).toHaveText("Lần này 1 vòng thở · hôm nay 1");
      await tile.getByRole("button", { name: "Dừng lại" }).click();
      await expect(tile.getByText("Nghỉ", { exact: true })).toBeVisible();
      await start.click();
      await expect(current).toContainText("Hít vào");
      // Bắt đầu lại: số vòng của lần này về 0, số hôm nay giữ nguyên
      await expect(count).toHaveText("Lần này 0 vòng thở · hôm nay 1");
      await expect(tile.locator(".tick")).toHaveText("4");
      // Tải lại: số hôm nay đọc từ máy chủ
      await page.reload();
      await expect(count).toHaveText("Hôm nay bạn đã thở 1 vòng");
    });
  });
}
