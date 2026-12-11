# Ảnh chạy thật của DEARMINE Academy — build nhiều tầng, chạy bản `output: "standalone"` bằng người dùng không phải root.
# Build từ thư mục web/ (deploy/docker-compose.yml đặt context: ../web).
# Nhạc và ảnh nền KHÔNG nằm trong ảnh: docker-compose gắn deploy/media vào /app/public/media.

FROM node:22-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# --- Tầng 1: cài thư viện (được nhớ đệm chừng nào package-lock.json chưa đổi) ---
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# --- Tầng 2: build. Không cần biến môi trường hay cơ sở dữ liệu (kết nối chỉ mở khi có truy vấn đầu tiên). ---
# Dịch vụ `seed` trong docker-compose cũng dùng tầng này (có đủ src/ và tsx để chạy npm run db:seed).
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# public/media: tạo sẵn chỗ gắn thư mục nhạc + ảnh (repo không có public/ vì media không nằm trong git).
RUN mkdir -p public/media && npm run build

# --- Tầng 3: ảnh chạy. Chỉ có bản standalone + file tĩnh + thứ cần để chạy migration. ---
FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000
# Docker đặt HOSTNAME = mã container; server.js đọc biến này để chọn địa chỉ nghe → ép về 0.0.0.0 cho Caddy gọi tới được.
ENV HOSTNAME=0.0.0.0

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

# Migration lúc khởi động (scripts/migrate.mjs). Bản standalone chỉ chép những file thư viện mà app thật sự nạp,
# nên chép nguyên hai gói script cần — cả hai không phụ thuộc gói nào khác lúc chạy.
COPY --from=deps /app/node_modules/drizzle-orm ./node_modules/drizzle-orm
COPY --from=deps /app/node_modules/postgres ./node_modules/postgres
COPY drizzle ./drizzle
COPY scripts/migrate.mjs ./scripts/migrate.mjs

# Người dùng `node` (uid 1000) có sẵn trong ảnh gốc. File trong /app thuộc root, chỉ đọc với `node`;
# riêng .next/cache là chỗ duy nhất Next có thể cần ghi lúc chạy.
RUN mkdir -p .next/cache && chown node:node .next/cache
USER node
EXPOSE 3000

# Kiểm sống: trang đăng nhập là trang công khai duy nhất, không cần phiên và không chạm cơ sở dữ liệu.
# start-period đủ dài cho migration lúc khởi động (chờ db tối đa ~30 giây). Chỉ để `docker ps` báo healthy / unhealthy.
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/login').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]

# Migration lỗi → không chạy server → container thoát (xem `docker compose logs web`).
# `exec` để node nhận thẳng tín hiệu dừng của Docker và tắt êm.
CMD ["sh", "-c", "node scripts/migrate.mjs && exec node server.js"]
