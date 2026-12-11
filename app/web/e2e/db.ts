import { randomBytes } from "node:crypto";
import type { BrowserContext } from "@playwright/test";
import postgres from "postgres";
import { E2E_BASE_URL, SESSION_COOKIE, testDatabaseUrl } from "./env";

// Đăng nhập trong test: tạo sẵn một dòng `users` + `sessions` trong cơ sở dữ liệu test rồi gắn cookie phiên vào trình duyệt.
// Không có đường đăng nhập phụ nào trong code chạy thật — Auth.js (phiên lưu trong DB) tự nhận cookie này.

export const sql = postgres(testDatabaseUrl(), { max: 2, onnotice: () => {} });

export type TestUser = { id: string; email: string; name: string; token: string };

let counter = 0;
/** Email test luôn ở miền `.invalid` (không bao giờ là địa chỉ thật). */
export function uniqueEmail(label: string): string {
  counter += 1;
  return `${label}-${Date.now().toString(36)}-${counter}@test.invalid`;
}

export async function createDepartment(name: string): Promise<string> {
  const [row] = await sql<{ id: string }[]>`
    insert into departments (name, sort) values (${name}, 99) on conflict (name) do update set name = excluded.name returning id`;
  return row.id;
}

/** Tạo người dùng đang hoạt động + một phiên còn hạn 1 ngày. */
export async function createUser(opts: { label: string; role: "admin" | "learner"; name?: string; departmentId?: string }): Promise<TestUser> {
  const email = uniqueEmail(opts.label);
  const name = opts.name ?? `E2E ${opts.label}`;
  const [user] = await sql<{ id: string }[]>`
    insert into users (email, name, role, status, department_id)
    values (${email}, ${name}, ${opts.role}, 'active', ${opts.departmentId ?? null}) returning id`;
  const token = randomBytes(24).toString("hex");
  await sql`insert into sessions (session_token, user_id, expires) values (${token}, ${user.id}, now() + interval '1 day')`;
  return { id: user.id, email, name, token };
}

/** Gắn cookie phiên vào một ngữ cảnh trình duyệt. */
export async function signIn(context: BrowserContext, user: TestUser): Promise<void> {
  await context.addCookies([{ name: SESSION_COOKIE, value: user.token, url: E2E_BASE_URL, httpOnly: true, sameSite: "Lax" }]);
}
