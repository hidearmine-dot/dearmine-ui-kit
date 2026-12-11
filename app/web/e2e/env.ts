// Cấu hình dùng chung cho test e2e (Playwright). Test chạy trên MỘT CƠ SỞ DỮ LIỆU TẠM (`academy_e2e`) nằm trên cùng
// PostgreSQL với DATABASE_URL của máy lập trình (hoặc E2E_ADMIN_DATABASE_URL), và một server `next start` riêng ở cổng 3300.
// Không bao giờ chạm cơ sở dữ liệu `academy` thật: tên cơ sở dữ liệu test luôn bị ép về `academy_e2e`.

export const E2E_PORT = 3300;
export const E2E_BASE_URL = `http://localhost:${E2E_PORT}`;
export const E2E_DB_NAME = "academy_e2e";
/** Cookie phiên của Auth.js v5 khi chạy http (không có tiền tố __Secure-). */
export const SESSION_COOKIE = "authjs.session-token";

function loadDotEnvLocal() {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // không có .env.local: dùng biến môi trường sẵn có
  }
}

function baseUrl(): URL {
  loadDotEnvLocal();
  const raw = process.env.E2E_ADMIN_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!raw) throw new Error("Thiếu DATABASE_URL (web/.env.local) hoặc E2E_ADMIN_DATABASE_URL: cần để tìm máy chủ PostgreSQL chạy test.");
  return new URL(raw);
}

/** Địa chỉ để tạo / xoá cơ sở dữ liệu test (kết nối vào cơ sở dữ liệu `postgres`). */
export function adminDatabaseUrl(): string {
  const u = baseUrl();
  u.pathname = "/postgres";
  return u.toString();
}

/** Địa chỉ cơ sở dữ liệu test. */
export function testDatabaseUrl(): string {
  const u = baseUrl();
  u.pathname = `/${E2E_DB_NAME}`;
  return u.toString();
}

/** Biến môi trường của server test: trỏ vào cơ sở dữ liệu test, khoá đăng nhập giả (không có đường đăng nhập Google). */
export function serverEnv(): Record<string, string> {
  return {
    DATABASE_URL: testDatabaseUrl(),
    AUTH_SECRET: "e2e-only-secret-not-used-anywhere-else",
    AUTH_URL: E2E_BASE_URL,
    AUTH_TRUST_HOST: "true",
    AUTH_GOOGLE_ID: "e2e-unused",
    AUTH_GOOGLE_SECRET: "e2e-unused",
    ALLOWED_EMAIL_DOMAINS: "",
    ADMIN_EMAILS: "",
    NEXT_TELEMETRY_DISABLED: "1",
    PORT: String(E2E_PORT),
  };
}
