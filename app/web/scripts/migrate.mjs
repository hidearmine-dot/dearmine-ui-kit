// Chạy migration khi container `web` khởi động, TRƯỚC `node server.js` (xem web/Dockerfile).
//
// Vì sao không dùng `drizzle-kit migrate`: bản standalone của Next chỉ mang theo thư viện lúc chạy, không có drizzle-kit
// (devDependency, kéo theo esbuild). `drizzle-orm/postgres-js/migrator` đọc đúng thư mục drizzle/ và ghi cùng bảng
// drizzle.__drizzle_migrations như drizzle-kit, nên máy lập trình (npm run db:migrate) và máy chủ dùng chung một lịch sử.
//
// File .mjs thuần: chạy thẳng bằng node, không cần biên dịch. Lỗi → thoát mã khác 0 → web không lên (xem docker compose logs web).
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const MIGRATIONS_FOLDER = fileURLToPath(new URL("../drizzle", import.meta.url));
const WAIT_ATTEMPTS = 10;
const WAIT_MS = 3000;

// Chỉ những lỗi "cơ sở dữ liệu chưa sẵn sàng" mới đáng chờ; sai mật khẩu, sai tên cơ sở dữ liệu thì dừng ngay.
const NOT_READY = new Set(["ECONNREFUSED", "ECONNRESET", "ENOTFOUND", "EAI_AGAIN", "ETIMEDOUT", "CONNECT_TIMEOUT", "57P03"]);

const errorCode = (error) => (error && typeof error === "object" && "code" in error ? String(error.code) : "");

/**
 * Không bao giờ in DATABASE_URL (có mật khẩu) — chỉ in mã lỗi, câu báo của PostgreSQL và đoạn đầu câu SQL hỏng.
 * Drizzle bọc lỗi truy vấn: lỗi thật của PostgreSQL nằm ở `cause`, câu SQL ở `query`.
 */
function describe(error) {
  const root = error instanceof Error && error.cause instanceof Error ? error.cause : error;
  const code = errorCode(root);
  // Lỗi kết nối: câu báo gốc chứa tên máy lấy từ DATABASE_URL — địa chỉ viết sai có thể làm lộ một mẩu mật khẩu, nên không in.
  if (NOT_READY.has(code)) return `${code}: không kết nối được tới máy chủ cơ sở dữ liệu (kiểm tra dịch vụ db và các biến POSTGRES_* trong .env)`;
  const message = root instanceof Error ? root.message : String(root);
  const query = error && typeof error === "object" && typeof error.query === "string" ? error.query.replace(/\s+/g, " ").trim() : "";
  return `${code ? `${code}: ` : ""}${message}${query ? ` | câu lệnh: ${query.slice(0, 160)}${query.length > 160 ? "…" : ""}` : ""}`;
}

/** Địa chỉ hỏng (ví dụ mật khẩu có ký tự / hay #) thì báo ngay, không chờ kết nối vô ích. */
function isPostgresUrl(url) {
  try {
    const u = new URL(url);
    return (u.protocol === "postgres:" || u.protocol === "postgresql:") && u.hostname !== "" && u.pathname.length > 1;
  } catch {
    return false;
  }
}

async function waitForDatabase(sql) {
  for (let attempt = 1; ; attempt++) {
    try {
      await sql`select 1`;
      return;
    } catch (error) {
      const code = errorCode(error);
      if (!NOT_READY.has(code) || attempt >= WAIT_ATTEMPTS) throw error;
      console.log(`[migrate] Cơ sở dữ liệu chưa sẵn sàng (${code}), thử lại ${attempt}/${WAIT_ATTEMPTS - 1}…`);
      await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
    }
  }
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("[migrate] Thiếu biến môi trường DATABASE_URL.");
    return 1;
  }

  if (!isPostgresUrl(url)) {
    console.error("[migrate] DATABASE_URL sai định dạng (cần dạng postgres://người-dùng:mật-khẩu@máy:cổng/tên; mật khẩu chỉ gồm chữ và số).");
    return 1;
  }

  // Một kết nối là đủ; tắt thông báo NOTICE cho log gọn.
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  try {
    await waitForDatabase(sql);
    await migrate(drizzle(sql), { migrationsFolder: MIGRATIONS_FOLDER });
    console.log("[migrate] Migration xong.");
    return 0;
  } catch (error) {
    console.error(`[migrate] Migration lỗi — ${describe(error)}`);
    return 1;
  } finally {
    await sql.end({ timeout: 5 }).catch(() => undefined);
  }
}

process.exit(await main());
