import postgres from "postgres";
import { adminDatabaseUrl, E2E_DB_NAME } from "./env";

/** Xoá cơ sở dữ liệu tạm (ngắt cả kết nối của server test nếu còn). */
export default async function globalTeardown() {
  const admin = postgres(adminDatabaseUrl(), { max: 1, onnotice: () => {} });
  try {
    await admin.unsafe(`drop database if exists ${E2E_DB_NAME} with (force)`);
  } finally {
    await admin.end({ timeout: 5 });
  }
}
