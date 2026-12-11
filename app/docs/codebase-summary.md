# Bản đồ mã nguồn

Hai phần: **app thật** (`web/`, mục dưới đây) và **mockup** (`mockup/`, chuẩn giao diện, chỉ đọc). Cách chạy: `README.md`.

## App thật (`web/`)

Next.js 16 (App Router, TypeScript strict) · PostgreSQL + Drizzle · Auth.js v5 (Google, phiên lưu trong cơ sở dữ liệu) · CSS thuần chép từ mockup · Zustand · Zod · Vitest · Playwright. Quy ước: `.claude/rules/tech-defaults.md`.

### Gốc `web/`

| File / thư mục | Chứa gì |
|---|---|
| `package.json` | Script: `dev`, `build`, `start`, `check` (lint + typecheck + Vitest), `test:e2e` (Playwright), `db:generate`, `db:migrate`, `db:seed` |
| `next.config.ts`, `security-headers.ts` | `output: 'standalone'`, header bảo mật (CSP, HSTS do Caddy), tắt log Server Action |
| `Dockerfile`, `scripts/migrate.mjs` | Ảnh chạy thật 3 tầng; migration lúc container khởi động |
| `drizzle/`, `drizzle.config.ts` | Migration SQL sinh ra từ schema |
| `playwright.config.ts`, `e2e/` | Test e2e: `env.ts` (cổng 3300, tên cơ sở dữ liệu tạm `academy_e2e`), `global-setup/teardown.ts` (tạo + xoá cơ sở dữ liệu, migrate, seed), `db.ts` (tạo `users` + `sessions` rồi gắn cookie), các file `*.spec.ts` (3 luồng chính + bàn phím / tên đọc được + 404 + đăng xuất + bài tập rỗng) |
| `tests/` | Test Vitest cho hàm thuần (`*.test.ts`) |
| `public/media/` | Nhạc + ảnh cảnh (không đưa lên git) |

### `src/app/` — đường dẫn

| Đường dẫn | File | Ghi chú |
|---|---|---|
| gốc | `layout.tsx`, `not-found.tsx`, `global-error.tsx` | Font + CSS; 404 và lỗi ngoài lớp không gian (vẫn có cảnh nền) |
| `/login` | `login/page.tsx` | Chỉ nút Google; `?error=not-invited` / `blocked` |
| `/api/auth/*` | `api/auth/[...nextauth]/route.ts` | Auth.js |
| nhóm `(space)` | `(space)/layout.tsx`, `error.tsx`, `not-found.tsx` | Lớp không gian: cảnh, dock, cụm trên, nhạc, bảng nổi, đồng bộ cài đặt; giữ nguyên khi đổi trang |
| `/` | `(space)/page.tsx` + `components/home/home-screen.tsx` | Trang chủ: ngày, giờ, lời chào + tiện ích tự thêm (`lib/home-widgets.ts`) |
| `/courses`, `/courses/[slug]` | `(space)/courses/…` | Thư viện, chi tiết khoá |
| `/learn/[slug]/[lessonId]` | `(space)/learn/…` | Phòng học |
| `/library`, `/board`, `/rank`, `/heal` | `(space)/<tên>/page.tsx` | |
| `/admin/*` | `(space)/admin/layout.tsx` (`requireAdmin`) + `courses/`, `courses/[id]`, `library/`, `progress/`, `users/` | Quản trị |
| `src/proxy.ts` | | Chặn ngoài: chưa đăng nhập / bị khoá → `/login` (Next 16 đổi tên `middleware`) |

Mỗi trang dữ liệu chia khối bằng `<Suspense>` (không `loading.tsx` cấp trang, để 404 giữ mã 404; kiểm tra tồn tại làm **trước** Suspense). Khung "Đang tải": `components/ui/skeletons.tsx`.

### `src/components/`

| Thư mục | Chứa gì |
|---|---|
| `shell/` | Lớp không gian: `space-shell`, `scene-layer`, `dock`, `top-bar`, `user-menu`, `notification-bell`, `music-player`, `timer-pill`, `floating-panel` + các bảng nổi (`sound-mixer-panel`, `scene-picker-panel`, `my-music-panel`), `sticky-notes`, `use-space-sync` (đồng bộ cài đặt + ghi chú dán, đăng xuất xoá dữ liệu) |
| `ui/` | `icon`, `progress-bar`, `course-cover`, `toast`, `pager`, `status-sheet` (404 / lỗi), `skeletons` (Đang tải) |
| `home/`, `courses/`, `learn/`, `library/`, `board/`, `rank/`, `heal/` | Phần giao diện của từng màn học viên |
| `admin/` | Quản trị: bảng khoá, soạn chương / bài / bài tập (kéo thả `sortable`), giao khoá, tiến độ, người dùng, phòng ban, kho học liệu |

### `src/server/` — đọc và ghi dữ liệu

| Loại | File (mỗi nhóm một file) |
|---|---|
| `queries/` (ĐỌC, Server Component gọi) | `courses`, `learn` (đáp án đúng chỉ đọc qua `getQuizAnswerKey`), `learnable` (điều kiện SQL "học viên thấy bài này"), `library`, `work` (việc, thông báo), `home`, `stats`, `leaderboard`, `healing` (**chỗ duy nhất** đọc `healing_logs`, chỉ của người phiên), `space`, `admin-courses`, `admin-progress`, `admin-users` |
| `actions/` (GHI, Server Action: `requireUser`/`requireAdmin` → Zod → kiểm quyền → ghi → revalidate → `{ok}`) | `learn` (`completeLesson`, `submitQuiz`, `saveLessonNote`), `library` (`togglePin`), `tasks`, `notifications`, `stats` (`logFocusSession`), `healing`, `space`, `auth`; quản trị: `admin-courses`, `admin-lessons`, `admin-quiz`, `admin-categories`, `admin-library`, `admin-assignments`, `admin-users`, `admin-departments`; hàm dùng chung không có `"use server"`: `admin-helpers`, `assignment-helpers`, `task-helpers` |

### `src/lib/`, `src/db/`, `src/stores/`, `src/data/`

| Chỗ | Chứa gì |
|---|---|
| `lib/auth.ts`, `auth-events.ts`, `access-rules.ts` | Auth.js, `requireUser`/`requireAdmin`, sự kiện tạo người dùng, quy tắc ai được vào |
| `lib/embed-url.ts`, `lesson-source.ts`, `resource-source.ts` | Link Drive / YouTube / Docs → link nhúng; loại bài / tài liệu theo link |
| `lib/course-progress.ts`, `course-order.ts`, `slug.ts` | % tiến độ, bài học tiếp, chấm bài tập, bài ẩn (`isLearnableLesson`), thứ tự kéo thả |
| `lib/dates.ts`, `streak.ts`, `stats-rules.ts`, `pomodoro.ts` | Ngày giờ Việt Nam, chuỗi ngày, xếp hạng + huy hiệu, đồng hồ |
| `lib/assignment-rules.ts`, `task-board.ts`, `user-admin-rules.ts`, `pagination.ts` | Quy tắc giao khoá, bảng việc, quản lý người dùng, phân trang |
| `lib/space-sync.ts`, `music-controller.ts`, `ambient-audio.ts`, `scene-art.ts`, `drag-window.ts`, `css-zoom.ts`, `safe-error.ts`, `fonts.ts` | Đồng bộ không gian, nhạc, tiếng nền WebAudio, tranh cảnh SVG, kéo bảng nổi, bù zoom, log lỗi không lộ dữ liệu riêng tư, font |
| `lib/validation/` | Schema Zod theo nhóm (`learn`, `admin-courses`, `library`, `assignments`, `users`, `work`, `healing`, `space`, `stats`) |
| `db/schema/` | `users`, `courses`, `progress`, `library`, `work`, `space` (23 bảng, xem `docs/database-schema.md`); `db/index.ts` kết nối; `seed.ts` + `seed-data.ts` dữ liệu mẫu |
| `stores/` | Zustand: `space-store` (cảnh, nhạc, bảng nổi, ghi chú dán — persist `dm-space`), `timer-store`, `toast-store` |
| `data/` | `scenes`, `music`, `ambient-sounds`, `quotes`, `healing` |
| `styles/` | `base.css`, `shell.css`, `screens.css` (chép từ mockup) + `work.css` (bảng việc, quản trị, Đang tải) + `home.css` (trang chủ kiểu thêm tiện ích) + `fonts.css` |

### Luật dữ liệu riêng tư

`healing_logs` chỉ xuất hiện trong `db/schema`, `server/queries/healing.ts`, `server/actions/healing.ts`; không báo cáo, xếp hạng hay trang Admin nào đọc. Số vòng thở của huy hiệu "Tĩnh tâm" lấy qua `getMyBreathRoundsTotal()`.

## Mockup (`mockup/`) — chuẩn giao diện, chỉ đọc

Chạy: `node serve-mockup.js` → http://localhost:4173. Một trang, đổi màn bằng hash.

| File | Chứa gì |
|---|---|
| `index.html` | Khung trang: lớp cảnh, logo, đồng hồ nổi, cụm trên, dock, `#view`, `#floats`, thanh nhạc |
| `css/base.css` | Token màu / chữ / bo góc, nút, nhãn, ô nhập, thanh tiến độ, ảnh bìa khoá, hiệu ứng vào màn |
| `css/shell.css` | Cảnh nền, hạt chuyển động, logo, cụm trên, dock, thanh nhạc, đồng hồ nổi, bảng nổi, ghi chú dán, kích thước theo màn hình |
| `css/screens.css` | Kiểu riêng từng màn |
| `js/data.js` | Dữ liệu mẫu: khoá, tài liệu, việc, xếp hạng, lời nhắn, tiếng nền, danh sách nhạc theo tâm trạng |
| `js/icons.js` | Bộ icon SVG nét mảnh |
| `js/scenes.js` | 12 ảnh nền theo tâm trạng, 4 tranh SVG vẽ bằng code, hạt chuyển động, `setScene` |
| `js/widgets.js` | Lưu localStorage, thông báo nổi, đồng hồ Pomodoro, tiếng nền WebAudio, bảng Âm thanh và Cảnh nền, thanh nhạc |
| `js/my-music.js` | Bảng "Nhạc của tôi": phân tích link YouTube, nhúng, lưu link |
| `js/sticky-notes.js` | Ghi chú dán + kéo thả dùng chung cho mọi bảng nổi |
| `js/screens-learning.js` | Màn Không gian, Thư viện khoá, Chi tiết khoá, Kho học liệu |
| `js/screens-classroom.js` | Màn Phòng học (slide / video / tài liệu / quiz mẫu) |
| `js/screens-team.js` | Màn Bảng việc, Xếp hạng, Quản trị, Đăng nhập |
| `js/screens-healing.js` | Màn Góc tịnh tâm |
| `js/app.js` | Dựng dock và cụm trên, định tuyến hash, toàn màn hình |
| `audio/`, `images/scenes/` | 16 bài nhạc, 12 ảnh nền + ảnh nhỏ (không đưa lên git) |

## Mockup → app: chép từ đâu sang đâu

| Trong mockup | Sang app (`web/src/`) |
|---|---|
| `css/*.css` | `styles/*.css` (giữ nguyên tên class) |
| `js/icons.js` | `components/ui/icon.tsx` |
| `js/scenes.js` (danh sách + vẽ SVG) | `data/scenes.ts`, `components/shell/scene-layer.tsx` |
| `js/data.js` → `A.moods`, `A.sounds`, `A.quotes` | `data/music.ts`, `data/ambient-sounds.ts`, `data/quotes.ts` |
| `js/data.js` → khoá, tài liệu, chủ đề | `db/seed.ts` |
| `js/widgets.js` → đồng hồ | `stores/timer-store.ts`, `components/shell/timer-pill.tsx` |
| `js/widgets.js` → WebAudio, bảng Âm thanh | `components/shell/sound-mixer-panel.tsx` |
| `js/widgets.js` → thanh nhạc | `components/shell/music-player.tsx` |
| `js/widgets.js` → bảng Cảnh nền | `components/shell/scene-picker-panel.tsx` |
| `js/my-music.js` → `parse()` | `lib/embed-url.ts` (phần YouTube) |
| `js/my-music.js` → giao diện | `components/shell/my-music-panel.tsx` |
| `js/sticky-notes.js` | `components/shell/sticky-notes.tsx`, `components/shell/floating-panel.tsx` (phần kéo thả) |
| `js/app.js` → dock, cụm trên | `components/shell/dock.tsx`, `top-bar.tsx` |
| `js/screens-learning.js` → `home` | `app/(space)/page.tsx` |
| `js/screens-learning.js` → `courses`, `course` | `app/(space)/courses/…`, `components/courses/` |
| `js/screens-learning.js` → `library` | `app/(space)/library/page.tsx`, `components/library/` |
| `js/screens-classroom.js` | `app/(space)/learn/[slug]/[lessonId]/page.tsx`, `components/learn/` |
| `js/screens-team.js` → `board` | `app/(space)/board/page.tsx`, `components/board/` |
| `js/screens-team.js` → `rank` | `app/(space)/rank/page.tsx`, `components/rank/` |
| `js/screens-team.js` → `admin` | `app/(space)/admin/…`, `components/admin/` |
| `js/screens-team.js` → `login` | `app/login/page.tsx` |
| `js/screens-healing.js` | `app/(space)/heal/page.tsx`, `components/heal/` |

## Chỗ mockup làm tạm — app thật phải làm khác

| Mockup | App thật |
|---|---|
| Slide là HTML giả sinh theo tên bài | Khung nhúng Google Slides / Drive thật |
| Video là khung đen có nút | Khung nhúng YouTube / Drive |
| Quiz 1 câu cứng, chấm ở trình duyệt | Câu hỏi trong cơ sở dữ liệu, chấm ở máy chủ |
| Tiến độ = con số cứng trong `data.js` | Tính từ `lesson_progress` |
| Kéo thả bảng việc bằng HTML5 (không chạy cảm ứng) | dnd-kit |
| Form quản trị mất chữ khi thêm bài | Form có trạng thái, không vẽ lại cả màn |
| Bật nhạc nền không tắt YouTube | Hai nguồn loại trừ nhau cả hai chiều |
| Bảng nổi không nhớ vị trí; ghi chú chỉ lưu trên máy | Ghi chú và cài đặt đồng bộ theo tài khoản |
| Đăng nhập có ô email | Chỉ nút Google |
| Phóng nội dung bằng `zoom` ở màn rộng | Giữ nguyên (đã chốt với mockup) |
