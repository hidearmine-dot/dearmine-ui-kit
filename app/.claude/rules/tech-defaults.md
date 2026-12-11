# Công nghệ mặc định

Không thêm thư viện ngoài bảng này nếu chưa hỏi. Luôn cài **bản ổn định mới nhất** và đọc tài liệu chính thức của bản đó trước khi dùng — đừng viết theo trí nhớ, cú pháp các thư viện này đổi thường xuyên.

## Bộ công nghệ

| Lớp | Dùng | Vì sao |
|---|---|---|
| Khung web | Next.js, App Router, TypeScript `strict` | Một dự án lo cả giao diện lẫn máy chủ; layout dùng chung giữ được cảnh nền và nhạc khi đổi trang |
| Cơ sở dữ liệu | PostgreSQL 16 | Chạy tốt trên VPS, sao lưu đơn giản bằng `pg_dump` |
| Truy vấn | Drizzle ORM + drizzle-kit | Schema viết bằng TypeScript, migration là file SQL đọc được |
| Đăng nhập | Auth.js (next-auth) + nhà cung cấp Google + Drizzle adapter, phiên lưu trong cơ sở dữ liệu | Không tự viết đăng nhập |
| Kiểm dữ liệu | Zod | Dùng chung cho form và máy chủ |
| Trạng thái "không gian" | Zustand (+ `persist` vào localStorage) | Cảnh, nhạc, đồng hồ, bảng nổi cần sống qua các trang |
| Giao diện | CSS thuần chép từ `mockup/css/` | Mockup đã chốt; viết lại bằng Tailwind chỉ sinh sai lệch |
| Kéo thả bảng việc | `@dnd-kit/core` + `@dnd-kit/sortable` | Chạy được cả cảm ứng (mockup dùng kéo thả HTML5, không chạy trên điện thoại) |
| Test | Vitest (logic), Playwright (vài luồng chính) | |
| Chạy thật | Docker Compose: `web` + `db` + `caddy` | Caddy tự cấp HTTPS |

**Không dùng:** Tailwind, thư viện component (MUI, shadcn…), Redux, tRPC, GraphQL, Prisma, Supabase, dịch vụ lưu file, hàng đợi, Redis. Bản 1 không cần.

## Cấu trúc `web/`

```
web/
├── src/
│   ├── app/
│   │   ├── layout.tsx                     ← font, CSS toàn cục
│   │   ├── login/page.tsx                 ← đăng nhập (nền cảnh, không có dock)
│   │   ├── (space)/                       ← nhóm có lớp "không gian", bắt buộc đã đăng nhập
│   │   │   ├── layout.tsx                 ← cảnh nền, dock, cụm trên, thanh nhạc, bảng nổi
│   │   │   ├── page.tsx                   ← Không gian (trang chủ)
│   │   │   ├── courses/page.tsx
│   │   │   ├── courses/[slug]/page.tsx
│   │   │   ├── learn/[slug]/[lessonId]/page.tsx
│   │   │   ├── library/page.tsx
│   │   │   ├── board/page.tsx
│   │   │   ├── rank/page.tsx
│   │   │   ├── heal/page.tsx
│   │   │   └── admin/…                    ← chỉ Admin
│   │   └── api/auth/[...nextauth]/route.ts
│   ├── components/
│   │   ├── shell/        ← scene-layer, dock, top-bar, music-player, timer-pill, floating-panel,
│   │   │                    sound-mixer-panel, scene-picker-panel, my-music-panel, sticky-notes
│   │   ├── ui/           ← icon, button, chip, field, progress-bar, course-cover, toast, empty-state
│   │   ├── courses/  learn/  library/  board/  rank/  heal/  admin/
│   ├── db/
│   │   ├── schema/       ← mỗi nhóm bảng một file (users.ts, courses.ts, progress.ts, …)
│   │   ├── index.ts      ← kết nối
│   │   └── seed.ts       ← dữ liệu mẫu lấy từ mockup/js/data.js
│   ├── server/
│   │   ├── queries/      ← hàm ĐỌC, mỗi nhóm một file (courses.ts, progress.ts, …)
│   │   └── actions/      ← Server Action GHI, mỗi nhóm một file
│   ├── lib/
│   │   ├── auth.ts               ← cấu hình Auth.js, hàm requireUser(), requireAdmin()
│   │   ├── embed-url.ts          ← biến link Drive/YouTube thành link nhúng
│   │   ├── streak.ts  dates.ts   ← tính chuỗi ngày, giờ Việt Nam
│   │   └── validation/           ← schema Zod
│   ├── stores/           ← space-store.ts (cảnh, nhạc, bảng nổi), timer-store.ts
│   ├── data/             ← scenes.ts, music.ts, ambient-sounds.ts, quotes.ts (chép từ mockup)
│   └── styles/           ← base.css, shell.css, screens.css
├── public/media/         ← audio/, images/scenes/ (KHÔNG commit)
├── drizzle/              ← migration sinh ra
├── tests/
├── .env.example
└── package.json
```

## Quy ước code

- **Mặc định là Server Component.** Chỉ thêm `"use client"` cho thứ cần tương tác (dock, thanh nhạc, bảng nổi, form, kéo thả).
- **Đọc dữ liệu:** Server Component gọi hàm trong `server/queries/`. Không tự viết API route để đọc.
- **Ghi dữ liệu:** chỉ qua Server Action trong `server/actions/`. Mỗi action theo đúng khuôn:
  1. `const user = await requireUser()` (hoặc `requireAdmin()`)
  2. `const input = schema.parse(raw)` (Zod)
  3. kiểm quyền trên chính bản ghi (ví dụ: việc này có phải của `user.id` không)
  4. ghi cơ sở dữ liệu
  5. `revalidatePath(...)`
  6. trả `{ ok: true, ... }` hoặc `{ ok: false, message: 'câu tiếng Việt cho người dùng' }` — không ném lỗi thô ra giao diện.
- **Không** viết SQL ghép chuỗi. Chỉ dùng Drizzle.
- Khoá chính: `uuid` sinh ở cơ sở dữ liệu. Thời gian: `timestamptz`. Ngày theo giờ Việt Nam: tính bằng `lib/dates.ts` (`Asia/Ho_Chi_Minh`), không dùng giờ máy chủ.
- Tên: file kebab-case; component PascalCase; bảng và cột snake_case; biến camelCase.
- Một file dưới 200 dòng. Dài hơn thì tách.
- Chữ giao diện viết thẳng tiếng Việt trong component (chưa cần đa ngôn ngữ).
- Lỗi: `try/catch` ở biên (action, lời gọi mạng); ghi log máy chủ bằng `console.error` kèm ngữ cảnh; trả câu thân thiện cho người dùng.

## Biến môi trường (`.env.example`)

```
DATABASE_URL=postgres://academy:CHANGE_ME@db:5432/academy
AUTH_SECRET=                      # openssl rand -base64 32
AUTH_URL=https://academy.example.com
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=
ALLOWED_EMAIL_DOMAINS=            # ví dụ: dearmine.com  (để trống = chỉ cho email được mời)
ADMIN_EMAILS=                     # email đầu tiên được làm Admin, cách nhau bằng dấu phẩy
```

## Lệnh `package.json` phải có

`dev`, `build`, `start`, `lint`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `check` (= lint + typecheck + test), `db:generate`, `db:migrate`, `db:seed`.
