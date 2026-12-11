# Hướng dẫn cho AI: dựng app thật từ UI kit này

File này dành cho AI viết code (Claude Code, Cursor, Codex, Copilot…). Đọc hết file này, rồi `DESIGN.md`,
rồi mở `index.html` + các file trong `js/` trước khi viết bất kỳ dòng code nào.

## 0. Có sẵn app hoàn chỉnh trong `app/`

Thư mục `app/` là code app thật đã chạy (Next.js, PostgreSQL + Drizzle, đăng nhập Google, Docker). Nếu người dùng muốn
**dùng lại app gần như nguyên bản**: làm việc trong `app/`, đọc `app/CLAUDE.md` và các file nó trỏ tới (thứ tự đọc nằm ở đó),
cơ sở dữ liệu ở `app/docs/database-schema.md` + `app/web/src/db/schema/`. Cách chạy trên máy: `app/README.md`.
Triển khai: `app/docs/deployment-guide.md` (địa chỉ máy chủ, tên miền, email trong tài liệu là giá trị giả — thay bằng của bạn).
Nếu người dùng muốn **app khác, chỉ mượn giao diện**: làm theo các mục dưới, dùng UI kit ở gốc repo.

## 1. Bộ này là gì

Một **mockup bấm được**, HTML/CSS/JS thuần, không framework, không backend. Nó là **chuẩn giao diện**:
app thật phải trông và cư xử giống nó. Mọi dữ liệu là dữ liệu giả trong `js/data.js`.

Ý tưởng sản phẩm: một "không gian làm việc" duy nhất trong trình duyệt — cảnh nền + nhạc + đồng hồ tập trung
+ ghi chú dán luôn hiện, còn nội dung giữa (khoá học, bảng việc, tài liệu, xếp hạng, góc thở…) đổi theo trang.

## 2. Cách mockup chạy (đọc để hiểu trước khi chuyển)

- Mọi thứ treo trên một đối tượng toàn cục `A` (khai báo đầu `js/data.js` / `js/widgets.js`).
- `index.html` là **khung chung**: `#scene` (cảnh nền), `.brand`, `#timer-pill`, `#top` (cụm trên phải),
  `#dock` (thanh icon), `#view` (nội dung màn), `#floats` (bảng nổi), `#player` (thanh nhạc), `#toast`.
- **Định tuyến** (`js/app.js`): đọc `location.hash` dạng `#ten-man/tham-so`, gọi
  `A.screens[ten].render(arg)` (trả chuỗi HTML) rồi `mount(arg)` (gắn sự kiện). Chỉ `#view` bị thay.
- **Hành động**: phần tử có `data-act="x"` → khi bấm gọi `A.acts.x(el, event)`. Tìm `A.acts.` để thấy hết.
- **Lưu tạm**: `A.store.get/set` → localStorage (khoá `dm-…`).

| File | Chứa |
|---|---|
| `js/data.js` | Dữ liệu giả: người dùng, khoá học, bài, tài liệu, việc, xếp hạng, nhạc, câu nhắn |
| `js/icons.js` | `A.icon(tên, cỡ)` — bộ icon SVG đường nét. Chỉ dùng bộ này |
| `js/scenes.js` | Cảnh nền theo tâm trạng, `A.setScene`, ghi công ảnh |
| `js/widgets.js` | `A.store`, `A.toast`, đồng hồ tập trung `A.timer`, nhạc `A.music`, bảng nổi `A.float`, trộn âm thanh |
| `js/sticky-notes.js` | Ghi chú dán: kéo, đổi cỡ, lưu |
| `js/my-music.js` | Dán link YouTube làm nhạc, `A.ytParse` |
| `js/screens-learning.js` | Màn `home`, `courses`, `course`, `library` |
| `js/screens-classroom.js` | Màn `learn` (học bài: mục lục · nội dung nhúng · ghi chú) |
| `js/screens-team.js` | Màn `board` (bảng việc), `rank` (xếp hạng), `admin`, `login` |
| `js/screens-healing.js` | Màn `heal` (thở 4-7-8, hũ lời nhắn, cảm xúc, biết ơn) |
| `css/base.css` | Token + thành phần cơ bản |
| `css/shell.css` | Khung không gian: dock, cụm trên, thanh nhạc, bảng nổi, ghi chú, toast |
| `css/screens.css` | Bố cục từng màn |

## 3. Luật khi chuyển sang app thật

1. **Chép nguyên CSS, giữ nguyên tên class.** Không viết lại bằng Tailwind / thư viện component — sẽ lệch giao diện.
2. **Chép nguyên cấu trúc HTML** của từng màn từ chuỗi trong `screens-*.js`, đổi thành JSX/template.
3. **Giữ nguyên logic đã chạy đúng** (đồng hồ, kéo thả bảng nổi, trộn tiếng, phân tích link YouTube) — chỉ đổi cú pháp.
4. **Khung không gian không được tải lại khi đổi trang**: cảnh nền, nhạc, đồng hồ, bảng nổi nằm ở layout dùng chung;
   trang con chỉ thay phần `#view`. Trạng thái của chúng để trong một store phía trình duyệt, lưu localStorage.
5. **Không có trang nền trắng** — kể cả đăng nhập, lỗi, 404.
6. **Một màu nhấn** `--amber`; `--rose` cho việc gấp, `--sage` cho đã xong. Không thêm màu nhấn.
7. Mỗi màn có dữ liệu phải có 4 trạng thái: đang tải (thanh mờ trong khung kính), rỗng, lỗi + "Thử lại", thành công (toast).
8. Sau khi làm xong một màn: mở mockup và app cạnh nhau cùng cỡ cửa sổ (1440×900 và 375×812), so bằng mắt.
9. Dữ liệu giả trong `js/data.js` chỉ là ví dụ **hình dạng** dữ liệu — tự thiết kế cơ sở dữ liệu của riêng mình, không chép cứng.

## 4. Bộ công nghệ gợi ý (đổi được)

Next.js (App Router) + TypeScript · CSS thuần chép từ `css/` · Zustand (+persist) cho trạng thái không gian ·
một CSDL bất kỳ (PostgreSQL + Drizzle/Prisma) · đăng nhập Google qua Auth.js · `@dnd-kit` cho kéo thả (chạy cả cảm ứng) ·
`next/font` để tải Fraunces + Be Vietnam Pro.

Ánh xạ gợi ý:

```
app/layout.tsx                 font + CSS toàn cục
app/login/page.tsx             ← A.screens.login
app/(space)/layout.tsx         ← khung trong index.html (scene, dock, top, player, floats, toast)
app/(space)/page.tsx           ← A.screens.home
app/(space)/courses/…          ← courses, course
app/(space)/learn/[id]/[bài]   ← learn
app/(space)/library, board, rank, heal, admin
components/shell/*             ← widgets.js, scenes.js, sticky-notes.js, my-music.js
components/ui/icon.tsx         ← icons.js
stores/space-store.ts          ← A.store, A.music, A.timer, bảng nổi đang mở
```

## 5. Thứ tự làm đề xuất (mỗi bước làm xong, chạy thử, rồi mới sang bước sau)

1. Khởi tạo dự án, chép CSS + font + ảnh nền, dựng component `Icon`.
2. Khung không gian: cảnh nền, dock, cụm trên, thanh nhạc, đồng hồ, bảng nổi, ghi chú dán — chưa cần CSDL.
3. Đăng nhập + bảng người dùng.
4. Từng màn theo nhu cầu của bạn (khoá học, bảng việc…), mỗi màn: thiết kế bảng dữ liệu → đọc → ghi → 4 trạng thái.
5. Kiểm giao diện ở nhiều cỡ màn, bàn phím (Tab, Esc), `prefers-reduced-motion`.

## 6. Khi không chắc

Giao diện: làm theo mockup. Dữ liệu, quyền, bảo mật: hỏi người dùng, không tự quyết.
Mọi thao tác ghi phải kiểm quyền ở máy chủ; chữ người dùng nhập luôn được kiểm tra trước khi lưu.
