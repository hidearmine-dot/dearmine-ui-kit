import type { NextConfig } from "next";
import { securityHeaders } from "./security-headers";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  /* Cố ý KHÔNG bật cacheComponents / partialPrefetching (chốt 23/11/2026): gần như mọi trang đọc phiên đăng nhập,
     giữ cách render động mặc định cho đơn giản. Next.js bản lớn kế tiếp sẽ bật bắt buộc — xem "Quyết định đã chốt" trong docs/implementation-plan.md. */
  logging: {
    /* Next 16 mặc định in mỗi lần gọi Server Action kèm tham số ra terminal lúc dev — tức là chữ biết ơn, cảm xúc,
       nội dung ghi chú. Tắt theo docs/system-architecture.md mục "Bảo mật" (không ghi dữ liệu riêng tư vào log). */
    serverFunctions: false,
  },

  // Bản triển khai chạy bằng `node server.js` trong .next/standalone (xem web/Dockerfile).
  output: "standalone",
  // Không tự khai "X-Powered-By: Next.js".
  poweredByHeader: false,

  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders(isDev) }];
  },
};

export default nextConfig;
