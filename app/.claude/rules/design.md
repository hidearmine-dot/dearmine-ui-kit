# Quy tắc giao diện

Chuẩn giao diện là `mockup/`. Token màu, chữ, bo góc: `docs/design-guidelines.md`. File này chỉ ghi luật phải giữ khi chuyển sang app thật.

## Cách chuyển mockup sang app

1. **Chép nguyên CSS**, không viết lại: `mockup/css/base.css`, `shell.css`, `screens.css` → `web/src/styles/`. Giữ nguyên tên class. Không Tailwind, không CSS-in-JS.
2. **Chép nguyên cấu trúc HTML** của từng màn từ file JS tương ứng trong `mockup/js/` (bảng tra ở `docs/codebase-summary.md`), đổi thành JSX.
3. Logic trong mockup (đồng hồ, kéo thả, trộn tiếng, phân tích link YouTube) đã chạy đúng — chuyển sang TypeScript, giữ nguyên cách tính.
4. Sau khi chép một màn: mở mockup và app cạnh nhau ở cùng cỡ cửa sổ, so bằng mắt.

## Luật không được phá

- **Không có trang nền trắng.** Mọi màn nằm trong lớp "không gian": cảnh nền toàn màn hình + bảng kính mờ. Kể cả trang đăng nhập, trang lỗi, trang 404.
- **Cảnh nền, nhạc, đồng hồ, bảng nổi không được tải lại khi đổi trang.** Chúng nằm trong layout dùng chung, trang con chỉ thay phần `#view`.
- **Điều hướng bằng icon** ở dock trái; không thêm menu chữ, không thêm thanh bên.
- Dock, cụm trên phải, thanh nhạc: giữ đúng kích thước và khoảng lùi `--edge` như `shell.css`.
- Bảng nổi nào cũng kéo được bằng tiêu đề; ghi chú dán kéo bằng thanh trên, đổi cỡ ở góc.
- Slide, tài liệu, bảng tính hiển thị trong khung nền kem `#f8f1e6` hoặc khung nhúng bo góc 18px, tỉ lệ 16:9.
- Màu nhấn duy nhất là hổ phách `--amber`. Hồng `--rose` cho việc gấp, xanh `--sage` cho việc đã xong. Không thêm màu nhấn mới.
- Chữ: Fraunces cho tiêu đề, Be Vietnam Pro cho nội dung. Tải bằng `next/font` để không phụ thuộc mạng ngoài lúc chạy.
- Icon: dùng đúng bộ đường nét trong `mockup/js/icons.js` (chuyển thành một component `Icon`). Không trộn bộ icon khác.

## Trạng thái phải có ở mọi màn có dữ liệu

| Trạng thái | Cách hiện |
|---|---|
| Đang tải | Khung kính mờ giữ đúng kích thước, bên trong là các thanh mờ nhấp nháy nhẹ. Không dùng vòng xoay toàn màn hình. |
| Rỗng | Một câu nhẹ nhàng + một nút hành động. Ví dụ: "Chưa có khoá nào được giao cho bạn. Xem thư viện nhé." |
| Lỗi | Câu nói rõ điều gì hỏng và làm gì tiếp, kèm nút "Thử lại". Không hiện mã lỗi kỹ thuật. |
| Thành công | Thông báo nổi (`.toast`) 2 giây ở dưới giữa. |

## Lời lẽ

- Ngắn, ấm, không ra lệnh, không dấu chấm than dồn dập. Xưng "bạn", app tự xưng "mình".
- Nút ghi đúng việc nó làm: "Xong bài, học tiếp", "Đăng khoá học" — không "OK", "Gửi".
- Lỗi do người dùng: nói cách sửa. "Link này không phải link YouTube. Thử dán lại nhé."

## Truy cập và thiết bị

- Mọi nút chỉ có icon phải có `aria-label` tiếng Việt và chú thích khi di chuột.
- Dùng được bằng bàn phím: Tab đi đúng thứ tự, thấy rõ viền focus, Esc đóng bảng nổi và thoát chế độ tập trung.
- Tôn trọng `prefers-reduced-motion`: tắt chuyển động.
- Phải dùng được ở 375px (dock thành thanh ngang phía dưới) và từ 1440px trở lên.
- Chữ trên cảnh nền luôn có lớp tối phía sau đủ để đọc (đã có `.scene-shade`).
