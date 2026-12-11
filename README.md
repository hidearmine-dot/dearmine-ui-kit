# DEARMINE UI kit — không gian học & làm việc

Repo có hai phần:

| Thư mục | Là gì |
|---|---|
| gốc repo (`index.html`, `css/`, `js/`) | **UI kit**: giao diện mẫu tĩnh, mở là chạy, dữ liệu giả |
| `app/` | **Toàn bộ code app thật** (Next.js + PostgreSQL + Drizzle + Auth.js Google, Docker Compose + Caddy). Không kèm dữ liệu thật, khoá hay mật khẩu — tự tạo `.env` theo `.env.example` |

Muốn dựng app đầy đủ: đọc `app/README.md` rồi `app/CLAUDE.md`. Cấu trúc cơ sở dữ liệu: `app/docs/database-schema.md`
(mã nguồn bảng: `app/web/src/db/schema/`, migration: `app/web/drizzle/`).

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
