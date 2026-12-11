import { defineConfig, devices } from "@playwright/test";
import { E2E_BASE_URL, serverEnv } from "./e2e/env";

// `npm run test:e2e`: build + chạy server riêng ở cổng 3300 trên cơ sở dữ liệu tạm `academy_e2e` (xem e2e/env.ts).
// Chỉ cài Chromium: `npx playwright install chromium`. Không nằm trong `npm run check` để check luôn nhanh.
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.ts",
  globalSetup: "./e2e/global-setup.ts",
  globalTeardown: "./e2e/global-teardown.ts",
  // Các luồng dùng chung một cơ sở dữ liệu tạm: chạy lần lượt cho chắc, mỗi luồng tự tạo người dùng riêng.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: { baseURL: E2E_BASE_URL, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run build && npx next start -p 3300",
    url: `${E2E_BASE_URL}/login`,
    env: serverEnv(),
    timeout: 300_000,
    reuseExistingServer: false,
    stdout: "ignore",
    stderr: "pipe",
  },
});
