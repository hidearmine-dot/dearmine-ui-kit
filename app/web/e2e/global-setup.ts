import { execFileSync } from "node:child_process";
import postgres from "postgres";
import { adminDatabaseUrl, E2E_DB_NAME, testDatabaseUrl } from "./env";

/** Tạo cơ sở dữ liệu tạm, chạy migration (đúng script triển khai) và nạp dữ liệu mẫu (đúng `db:seed`). */
export default async function globalSetup() {
  const admin = postgres(adminDatabaseUrl(), { max: 1, onnotice: () => {} });
  try {
    await admin.unsafe(`drop database if exists ${E2E_DB_NAME} with (force)`);
    await admin.unsafe(`create database ${E2E_DB_NAME}`);
  } finally {
    await admin.end({ timeout: 5 });
  }
  const env = { ...process.env, DATABASE_URL: testDatabaseUrl() };
  execFileSync(process.execPath, ["scripts/migrate.mjs"], { env, stdio: "inherit" });
  execFileSync(process.execPath, ["node_modules/tsx/dist/cli.mjs", "src/db/seed.ts"], { env, stdio: "inherit" });
}
