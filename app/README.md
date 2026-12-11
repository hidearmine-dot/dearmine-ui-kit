# DEARMINE Academy

Không gian học tập, làm việc và tịnh tâm của DEARMINE: nơi đặt toàn bộ khoá học, slide, video, tài liệu nội bộ.
Lấy cảm hứng bố cục từ beeziee.com (cảnh nền toàn màn hình, bảng kính nổi, dock dọc) — nội dung, hình và mã đều tự làm.

## Trạng thái

Mockup bấm được là chuẩn giao diện (`mockup/`). App thật (`web/`, Next.js + PostgreSQL) đã code xong các giai đoạn 0–10 theo [docs/implementation-plan.md](docs/implementation-plan.md); app đã cài trên VPS của DEARMINE cho tên miền `academy.example.com` (sau Caddy chung, thư mục `/opt/academy-app`; việc còn chờ người phụ trách: trỏ DNS, điền khoá Google — xem "Nhật ký" GĐ9 trong plan) — cách cài, cập nhật, sao lưu: [docs/deployment-guide.md](docs/deployment-guide.md), mục "VPS dùng chung Caddy".

- Điểm vào cho AI viết code: [CLAUDE.md](CLAUDE.md) (AI không phải Claude: [AGENTS.md](AGENTS.md)).
- Bản đồ mã nguồn: [docs/codebase-summary.md](docs/codebase-summary.md).

## Chạy app trên máy lập trình

Cần Node 22 và một PostgreSQL 16. Có hai cách bật cơ sở dữ liệu; chọn một.

**Cách A — Docker** (máy có Docker):

```bash
docker compose -f deploy/docker-compose.dev.yml up -d     # PostgreSQL ở cổng 5432
```

**Cách B — PostgreSQL riêng của dự án, không Docker** (máy Windows của nhóm đang dùng cách này): dữ liệu nằm ở thư mục `.pgdata/` (cổng 5434, chỉ nghe localhost, không đưa lên git). Sau khi khởi động lại máy, bật lên trước:

```bash
"/c/Program Files/PostgreSQL/16/bin/pg_ctl.exe" -D .pgdata -l .pgdata/server.log start   # tắt: thay start bằng stop
```

Lần đầu, trong `web/`:

```bash
cd web
npm install
cp .env.example .env.local     # điền DATABASE_URL (đúng cổng 5432 hay 5434), AUTH_SECRET, khoá Google, ADMIN_EMAILS
npm run db:migrate             # tạo bảng
npm run db:seed                # dữ liệu mẫu (chạy lại nhiều lần cũng không trùng)
npm run dev                    # http://localhost:3000
```

`.env.local` không bao giờ đưa lên git. Khoá đăng nhập Google và cách bật trên tên miền thật: [docs/deployment-guide.md](docs/deployment-guide.md). Nhạc và ảnh nền là file tĩnh nằm ở `web/public/media/` (chép từ `mockup/audio`, `mockup/images/scenes`), không đưa lên git.

### Các lệnh trong `web/`

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy app, tự nạp lại khi sửa code |
| `npm run check` | Kiểm lint + kiểu + test Vitest (nhanh, không cần cơ sở dữ liệu). Phải sạch trước khi báo xong việc |
| `npm run test:e2e` | Test Playwright 3 luồng chính (xem dưới). Chậm hơn, không nằm trong `check` |
| `npm run db:generate` | Sinh migration sau khi sửa schema trong `src/db/schema/` |
| `npm run db:migrate` | Chạy migration |
| `npm run db:seed` | Nạp dữ liệu mẫu |
| `npm run build` / `npm start` | Build và chạy bản chạy thật |

### Chạy test

- **Test đơn vị (Vitest):** `npm run check`. Chỉ kiểm hàm thuần (xử lý link, tiến độ, chuỗi ngày, quy tắc giao khoá…), không chạm cơ sở dữ liệu.
- **Test e2e (Playwright):** một lần cài trình duyệt `npx playwright install chromium`, rồi `npm run test:e2e`. Lệnh này tự: tạo cơ sở dữ liệu tạm `academy_e2e` trên cùng máy chủ PostgreSQL với `DATABASE_URL` (chạy migration + seed lên đó), build app và chạy một server riêng ở **cổng 3300** trỏ vào cơ sở dữ liệu tạm, chạy các luồng (học xong một bài; Admin tạo + đăng khoá; Admin giao khoá → học viên thấy việc và thông báo; bàn phím + tên đọc được; đường 404; đăng xuất tắt tiếng nền), rồi xoá cơ sở dữ liệu tạm. **Không chạm cơ sở dữ liệu `academy` thật** và không tắt dev server ở cổng 3000. Đăng nhập trong test: tạo sẵn dòng `users` + `sessions` rồi gắn cookie phiên — không có đường đăng nhập phụ trong code chạy thật. Cần quyền tạo / xoá cơ sở dữ liệu cho tài khoản trong `DATABASE_URL` (hoặc đặt `E2E_ADMIN_DATABASE_URL`).

### Chạy bản triển khai thử trên máy

```bash
cp deploy/.env.example deploy/.env      # điền giá trị (hướng dẫn trong deployment-guide.md)
docker compose -f deploy/docker-compose.yml up --build
```

File này là bản tự có Caddy (VPS trống / máy cá nhân). Bản đang chạy thật dùng `deploy/shared-caddy/compose.yml`.

## Xem mockup (chuẩn giao diện)

```bash
node serve-mockup.js
```

Mở http://localhost:4173 . Cũng có thể mở thẳng `mockup/index.html` bằng trình duyệt.

## Các màn của app

| Đường dẫn | Màn | Ai vào được |
|---|---|---|
| `/login` | Đăng nhập Google | Ai cũng vào được |
| `/` | Không gian: lời chào, học tiếp, việc hôm nay, đồng hồ | Đã đăng nhập |
| `/courses`, `/courses/<slug>` | Thư viện khoá, chi tiết khoá | Đã đăng nhập (khoá nháp chỉ Admin) |
| `/learn/<slug>/<bài>` | Phòng học | Đã đăng nhập |
| `/library` | Kho học liệu | Đã đăng nhập |
| `/board` | Bảng việc kéo thả | Đã đăng nhập |
| `/rank` | Xếp hạng + số liệu của tôi | Đã đăng nhập |
| `/heal` | Góc tịnh tâm (riêng tư) | Đã đăng nhập |
| `/admin/courses`, `/admin/library`, `/admin/progress`, `/admin/users` | Quản trị | Chỉ Admin (học viên thấy 404) |

## Các màn của mockup

| Hash | Màn |
|---|---|
| `#home` | Không gian: lời chào, học tiếp, việc hôm nay, đồng hồ tập trung, lời nhắn |
| `#courses` | Thư viện khoá học (lọc chủ đề, tìm kiếm) |
| `#course/<id>` | Chi tiết khoá: chương, bài, tiến độ |
| `#learn/<id>/<số bài>` | Phòng học: slide / video / tài liệu / bài tập + mục lục + ghi chú |
| `#library` | Kho học liệu lẻ: thư mục, loại file, ghim, xem nhanh |
| `#board` | Bảng việc kéo thả |
| `#rank` | Xếp hạng + báo cáo học tập |
| `#heal` | Góc tịnh tâm: thở 4-7-8, hũ lời nhắn, ghi cảm xúc, biết ơn |
| `#admin` | Quản trị: đăng khoá, thêm bài, giao phòng ban, theo dõi tiến độ |
| `#login` | Đăng nhập |

Bảng nổi (mở từ dock): Ghi chú nhanh, Đồng hồ tập trung, Âm thanh, Nhạc của tôi, Cảnh nền.

**Ghi chú** (`mockup/js/sticky-notes.js`): kiểu Sticky Notes — nhiều tờ, mỗi tờ kéo đi được, đổi cỡ ở góc phải dưới, đổi màu, ẩn hoặc xoá; tất cả lưu trên trình duyệt và mở lại đúng chỗ. Mọi bảng nổi khác cũng kéo được bằng tiêu đề.

**Nhạc của tôi** (`mockup/js/my-music.js`): dán link YouTube (video hoặc playlist) để nghe riêng bằng trình phát nhúng của YouTube; lưu 8 link gần nhất trên trình duyệt. Cần mạng, có thể có quảng cáo, video bị chủ kênh chặn nhúng thì không phát. Thu nhỏ bảng thì nhạc vẫn phát, đóng bảng là tắt.

## Cấu trúc

```
mockup/
  index.html
  css/  base.css (token, nút, kính mờ) · shell.css (cảnh, dock, bảng nổi) · screens.css (từng màn)
  js/   data.js (dữ liệu mẫu) · icons.js · scenes.js (cảnh SVG) · widgets.js (đồng hồ, âm thanh, bảng nổi)
        screens-learning.js · screens-classroom.js · screens-team.js · screens-healing.js · app.js (định tuyến)
serve-mockup.js   máy chủ tĩnh nhỏ
docs/design-guidelines.md
```

## Cái gì là thật, cái gì là mẫu (trong mockup)

- Chạy thật: chuyển màn, đổi cảnh, nhạc theo tâm trạng, đồng hồ Pomodoro, lật slide (cả phím ← →), kéo thả bảng việc, lọc/tìm, ghim, ghi chú và cảm xúc (lưu trên trình duyệt), bài thở, 4 tiếng nền (mưa, sóng, gió, suối — sinh bằng WebAudio).
- Chỉ là hình: đăng nhập, 4 tiếng nền còn lại, mở file PDF/PPTX/video/Google Docs thật, đăng khoá học, thông báo, xếp hạng.

## Ảnh nền và nhạc (đã tải về máy, không cần mạng)

Ba tâm trạng — **Lo-fi · Jazz · Thư giãn** — mỗi tâm trạng có 4 ảnh nền và một danh sách nhạc riêng. Đổi tâm trạng ở bảng Âm thanh sẽ đổi cả hai.

| Thứ | Nằm ở | Nguồn và giấy phép |
|---|---|---|
| 12 ảnh nền + 12 ảnh nhỏ | `mockup/images/scenes/` | Unsplash — dùng miễn phí. Tên tác giả hiện ở góc phải dưới. |
| 6 bài Lo-fi | `mockup/audio/lofi/` | Pixabay — dùng miễn phí, không bắt buộc ghi tên. Tác giả: alex-morgan, danyvin, ZephiraMusic. |
| 5 bài Jazz, 5 bài Thư giãn | `mockup/audio/jazz/`, `mockup/audio/relax/` | Kevin MacLeod (incompetech.com) — **CC BY 4.0, bắt buộc ghi tên tác giả** (đã ghi trên thanh nhạc và bảng Âm thanh). |

- Danh sách ảnh ở đầu `mockup/js/scenes.js`, danh sách nhạc ở `A.moods` trong `mockup/js/data.js`.
- Thiếu file ảnh thì tự chuyển sang tranh SVG vẽ sẵn.
- Thứ duy nhất còn cần mạng: hai phông chữ Google Fonts (mất mạng thì dùng phông có sẵn của máy).
- Tổng dung lượng khoảng 140 MB (nhạc 132 MB, ảnh 8 MB) — nếu đưa lên git nên cân nhắc Git LFS hoặc để ngoài kho mã.

## Việc tiếp theo

Nối với TEAM.DEARMINE, bán khoá ra ngoài, app điện thoại, chat, chấm bài tự luận: ngoài phạm vi bản 1 (xem [CLAUDE.md](CLAUDE.md)).
