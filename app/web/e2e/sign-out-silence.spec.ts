import { expect, test } from "@playwright/test";
import { createUser, signIn } from "./db";

// Đăng xuất khi đang bật tiếng nền (mưa...): mọi tiếng nền phải về 0 trước khi xoá dữ liệu không gian,
// không thì sang /login tiếng mưa vẫn kêu (GĐ8 chốt xoá dữ liệu trình duyệt khi đăng xuất, nhưng WebAudio nằm ngoài store).

test("đăng xuất tắt hết tiếng nền và xoá dữ liệu không gian", async ({ page, context }) => {
  const learner = await createUser({ label: "learner-signout", role: "learner" });
  await signIn(context, learner);

  // Ghi lại mọi lần một GainNode bị đặt về đúng 0 bằng setValueAtTime (cách `silenceAllAmbient` làm)
  await page.addInitScript(() => {
    const w = window as unknown as { __silenced: number };
    w.__silenced = 0;
    const orig = AudioParam.prototype.setValueAtTime;
    AudioParam.prototype.setValueAtTime = function (value: number, time: number) {
      if (value === 0) w.__silenced += 1;
      return orig.call(this, value, time);
    };
  });

  await page.goto("/");
  await page.getByRole("button", { name: "Âm thanh" }).click();
  const rain = page.locator("label.snd", { hasText: "Mưa rơi" }).locator("input");
  await rain.fill("0.6");
  await expect(rain).toHaveValue("0.6");
  const before = await page.evaluate(() => (window as unknown as { __silenced: number }).__silenced);

  // Mở menu tài khoản → Đăng xuất
  await page.getByRole("button", { name: /^Tài khoản:/ }).click();
  const gone = page.waitForURL(/\/login/);
  await page.getByRole("menuitem", { name: "Đăng xuất" }).click();
  await gone;

  // /login nằm cùng bối cảnh JS (điều hướng mềm): tiếng nền phải đã bị đặt về 0, dữ liệu không gian về mặc định
  const after = await page.evaluate(() => (window as unknown as { __silenced: number }).__silenced);
  expect(after).toBeGreaterThan(before);
  const stored = await page.evaluate(() => window.localStorage.getItem("dm-space"));
  if (stored) {
    const state = JSON.parse(stored).state as { ambientLevels?: Record<string, number> };
    expect(Object.values(state.ambientLevels ?? {}).every((v) => v === 0)).toBe(true);
  }
});
