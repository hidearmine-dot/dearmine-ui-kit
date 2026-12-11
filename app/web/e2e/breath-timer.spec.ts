import { expect, test } from "@playwright/test";
import { createUser, signIn } from "./db";

// Bài thở 4-7-8: đếm lùi giây trong từng pha; thời gian cả lần thở chỉ hiện khi dừng.
test("bài thở đếm lùi giây, dừng thì báo thời gian lần thở", async ({ page, context }) => {
  const learner = await createUser({ label: "learner-breath", role: "learner" });
  await signIn(context, learner);
  await page.goto("/heal");

  const tile = page.getByRole("region", { name: "Thở 4 7 8" });
  await tile.getByRole("button", { name: "Bắt đầu thở" }).click();

  await expect(tile.getByText("Hít vào", { exact: true })).toBeVisible();
  await expect(tile.locator('[aria-current="step"]')).toHaveText("Hít vào 4s");
  const tick = tile.locator(".tick");
  await expect(tick).toHaveText("4");
  await expect(tick).toHaveText("3", { timeout: 2500 });
  await expect(tick).toHaveText("2", { timeout: 2500 });
  // Đang thở không hiện đồng hồ chạy
  await expect(tile.getByText("Thở 4 · 7 · 8", { exact: true })).toBeVisible();

  await tile.getByRole("button", { name: "Dừng lại" }).click();
  await expect(tile.getByText("Nghỉ")).toBeVisible();
  await expect(tile.getByText(/^Lần này 0:0[2-4]$/)).toBeVisible();
  await expect(tile.locator('[aria-current="step"]')).toHaveCount(0);
  await expect(tile.getByText("Thở 4 · 7 · 8", { exact: true })).toBeVisible();
});

// Bấm thẳng vào quả cầu cũng bắt đầu / dừng như nút chính (issue #1).
test("bấm vào quả cầu để bắt đầu và dừng bài thở", async ({ page, context }) => {
  const learner = await createUser({ label: "learner-breath-orb", role: "learner" });
  await signIn(context, learner);
  await page.goto("/heal");

  const tile = page.getByRole("region", { name: "Thở 4 7 8" });
  await tile.getByRole("button", { name: "Quả cầu thở, bấm để bắt đầu" }).click();
  await expect(tile.locator('[aria-current="step"]')).toHaveText("Hít vào 4s");
  await expect(tile.getByRole("button", { name: "Dừng lại" })).toBeVisible();

  await tile.getByRole("button", { name: "Quả cầu thở, bấm để dừng" }).click();
  await expect(tile.getByText("Nghỉ", { exact: true })).toBeVisible();
  await expect(tile.getByRole("button", { name: "Bắt đầu thở" })).toBeVisible();
});
