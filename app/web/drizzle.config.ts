import { defineConfig } from "drizzle-kit";

// drizzle-kit không tự đọc .env.local như Next.js.
try {
  process.loadEnvFile(".env.local");
} catch {
  // chưa có .env.local: dùng biến môi trường sẵn có
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgres://academy:CHANGE_ME@localhost:5432/academy",
  },
});
