import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// postgres.js chỉ mở kết nối khi có truy vấn đầu tiên, nên build/check
// vẫn chạy được khi chưa có cơ sở dữ liệu.
const url =
  process.env.DATABASE_URL ?? "postgres://academy:CHANGE_ME@localhost:5432/academy";

// Giữ một kết nối duy nhất khi Next.js nạp lại module lúc dev.
// Nhớ kèm địa chỉ: sửa DATABASE_URL trong .env.local lúc dev đang chạy thì mở kết nối mới, không dùng lại kết nối cũ.
type PgClient = ReturnType<typeof postgres>;
const globalForDb = globalThis as unknown as { pg?: { url: string; client: PgClient } };
if (globalForDb.pg && globalForDb.pg.url !== url) {
  void globalForDb.pg.client.end({ timeout: 5 }).catch(() => undefined);
  globalForDb.pg = undefined;
}
const client = globalForDb.pg?.client ?? postgres(url, { max: 10 });
if (process.env.NODE_ENV !== "production") globalForDb.pg = { url, client };

export const db = drizzle(client, { schema });

/** Giao dịch đang mở, và "kết nối thường hoặc giao dịch" — cho các hàm đọc cần chạy được trong giao dịch của nơi gọi. */
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type DbOrTx = typeof db | Tx;
