# DEARMINE UI kit — không gian học & làm việc

Repo có hai phần:

| Thư mục | Là gì |
|---|---|
| gốc repo (`index.html`, `css/`, `js/`) | **UI kit**: giao diện mẫu tĩnh, mở là chạy, dữ liệu giả |
| `app/` | **Toàn bộ code app thật** (Next.js + PostgreSQL + Drizzle + Auth.js Google, Docker Compose + Caddy). Không kèm dữ liệu thật, khoá hay mật khẩu — tự tạo `.env` theo `.env.example` |

Muốn dựng app đầy đủ: đọc `app/README.md` rồi `app/CLAUDE.md`. Cấu trúc cơ sở dữ liệu: `app/docs/database-schema.md`
(mã nguồn bảng: `app/web/src/db/schema/`, migration: `app/web/drizzle/`).

### Chạy app đầy đủ trên máy (đã thử từ bản clone sạch)

Cần Node 22 + PostgreSQL 16.

```bash
git clone https://github.com/hidearmine-dot/dearmine-ui-kit.git
cd dearmine-ui-kit/app/web
npm ci
npx next typegen                         # bắt buộc 1 lần trên bản clone mới, nếu không typecheck báo thiếu PageProps
cp .env.example .env.local               # điền DATABASE_URL, AUTH_SECRET (openssl rand -base64 32),
                                         # AUTH_GOOGLE_ID/SECRET, ADMIN_EMAILS = email Google của bạn
mkdir -p public/media/images && cp -r ../../images/scenes public/media/images/   # ảnh nền
npm run db:migrate                       # tạo bảng
npm run db:seed                          # dữ liệu mẫu
npm run check                            # lint + typecheck + test
npm run dev                              # http://localhost:3000
```

- **Đăng nhập cần khoá Google OAuth của riêng bạn** (Google Cloud Console → OAuth client, redirect
  `http://localhost:3000/api/auth/callback/google`). Hướng dẫn chi tiết: `app/docs/deployment-guide.md`.
- **Nhạc không kèm** (file nặng): bỏ mp3 vào `public/media/audio/<lofi|jazz|relax>/` và khai báo trong `src/data/music.ts`.
- Triển khai lên VPS bằng Docker: `app/deploy/` + `app/docs/deployment-guide.md`.

Bộ giao diện mẫu (HTML/CSS/JS thuần, không framework, không backend) cho một "không gian làm việc":
cảnh nền toàn màn hình, bảng kính mờ nổi, dock icon bên trái, nhạc nền, đồng hồ tập trung, ghi chú dán,
bảng việc kéo thả, góc thở / tịnh tâm.

Tất cả dữ liệu trong bộ này là **dữ liệu giả** viết sẵn trong `js/data.js`. Không có máy chủ, không có cơ sở dữ liệu.

## Chạy thử

Cách 1 — mở thẳng `index.html` bằng Chrome.
Cách 2 — chạy máy chủ tĩnh nhỏ (cần Node):

```bash
node serve.js      # http://localhost:4173
```

Cần mạng để tải font Google (Fraunces, Be Vietnam Pro). Bộ này không kèm file nhạc nên nút phát sẽ im;
muốn có nhạc, thêm file vào `audio/<tâm-trạng>/<tên>.mp3` và khai báo trong `js/data.js` (`A.trackInfo`).

## Cấu trúc

```
index.html          khung chung: cảnh nền, dock, cụm trên phải, thanh nhạc, vùng #view
css/base.css        token màu/chữ/bo góc + thành phần cơ bản (.glass .btn .chip .field .tag …)
css/shell.css       khung "không gian": dock, cụm trên, thanh nhạc, bảng nổi, ghi chú dán, toast
css/screens.css     bố cục từng màn
js/icons.js         bộ icon đường nét (A.icon(name, size))
js/scenes.js        cảnh nền theo tâm trạng + ghi công ảnh Unsplash
js/widgets.js       đồng hồ tập trung, bảng nổi kéo được, trộn âm thanh
js/sticky-notes.js  ghi chú dán (kéo, đổi cỡ, lưu localStorage)
js/my-music.js      dán link YouTube làm nhạc riêng
js/screens-*.js     các màn: học, lớp học, nhóm, tịnh tâm
js/app.js           dock, định tuyến theo #hash, bắt hành động data-act
js/data.js          dữ liệu giả
images/scenes/      ảnh nền (Unsplash)
```

Màn có sẵn (đổi bằng `#hash`): `#home`, `#courses`, `#course/<id>`, `#learn/<id>/<bài>`, `#library`,
`#board`, `#rank`, `#heal`, `#admin`, `#login`.

## Dùng lại

- **Chỉ lấy "khung không gian"**: chép `css/base.css` + `css/shell.css`, `index.html`, `js/icons.js`,
  `js/scenes.js`, `js/widgets.js`, `js/app.js` → thay `js/screens-*.js` bằng màn của bạn.
  Mỗi màn là `A.screens.ten = { render(arg) { return '<html>'; }, mount(arg) {} }`.
- **Thêm mục trên dock**: sửa mảng `dock` đầu `js/app.js` (`[hash, icon, chú thích]`).
- **Thêm cảnh nền**: bỏ `<id>.jpg` (2400px), `<id>-1200.jpg`, `<id>-thumb.jpg` vào `images/scenes/`,
  thêm một dòng trong `js/scenes.js`.
- **Đổi màu**: chỉ sửa biến `:root` đầu `css/base.css`.
- Chuyển sang React/Next: giữ nguyên tên class và CSS, đổi chuỗi HTML trong `screens-*.js` thành JSX.

Quy tắc thiết kế: xem `DESIGN.md`.

## Bản quyền nội dung

Ảnh nền lấy từ Unsplash (giấy phép Unsplash), tên tác giả hiện ở góc phải dưới. Font từ Google Fonts (OFL).
