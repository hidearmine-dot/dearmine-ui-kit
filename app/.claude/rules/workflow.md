# Quy tắc làm việc

## Vòng làm việc cho mỗi giai đoạn

1. Mở `docs/implementation-plan.md`, tìm giai đoạn đầu tiên chưa đánh dấu xong.
2. Đọc mục "Đọc trước" của giai đoạn đó (các phần tài liệu và file mockup liên quan).
3. Làm lần lượt từng việc trong danh sách. Xong việc nào đổi `[ ]` thành `[x]` ngay.
4. Chạy `npm run check` trong `web/`. Phải sạch.
5. Tự làm hết mục "Kiểm tra" của giai đoạn — mở trình duyệt, bấm thật, không suy đoán.
6. Viết 3–6 dòng vào mục "Nhật ký" cuối file plan: đã làm gì, lệch plan chỗ nào, còn gì chưa kiểm.
7. Dừng. Không tự sang giai đoạn sau nếu chưa được bảo.

## Định nghĩa "xong" cho một giai đoạn

- Mọi ô việc đã đánh dấu.
- `npm run check` sạch (kiểu, lint, test).
- Mọi dòng trong "Kiểm tra" đã tự tay thử và đạt.
- Giao diện so với mockup cùng màn: bố cục, khoảng cách, màu, chữ khớp ở 1440px và 375px.
- Console trình duyệt không lỗi.
- Không còn `TODO`, dữ liệu giả cứng trong code, hay `console.log` thừa.

## Khi gặp chỗ plan không nói

- Việc nhỏ, đổi lại dễ (tên biến, thứ tự trường trong form): tự chọn theo cách mockup đang làm.
- Việc ảnh hưởng dữ liệu, quyền, bảo mật, hay thêm thư viện: **không tự quyết**. Ghi câu hỏi vào mục "Câu hỏi mở" cuối `docs/implementation-plan.md`, làm tiếp phần không bị chặn.

## Khi gặp lỗi

- Tìm nguyên nhân gốc trước khi sửa. Không sửa mò, không tắt test, không `any` cho qua, không `// @ts-ignore`.
- Lỗi do thư viện đổi cách dùng: mở tài liệu chính thức của thư viện đó, không đoán theo trí nhớ.

## Kiểm tra giao diện trước khi đẩy code (BẮT BUỘC — người dùng yêu cầu 30/11/2026)

Áp dụng cho MỌI thay đổi chạm tới giao diện (CSS, bố cục, component hiển thị), kể cả sửa nhỏ, trước khi merge vào main / push / triển khai:

1. **Chạy app thật và chụp màn hình ở đủ bộ cỡ cửa sổ** — không chỉ một hai cỡ:
   `1280×720 · 1366×650 · 1440×900 · 1536×730 · 1536×864 · 1600×900 · 1920×910 · 1920×1080 · 2560×1300 · 375×812`.
   `1920×910` là màn của người dùng (Chrome toàn màn 1080p có thanh tab, app phóng 1.24 lần) — luôn phải có.
   Thử cả trường hợp dữ liệu nhiều nhất (danh sách dài, tên dài) và rỗng.
2. **Tự mở từng ảnh ra xem bằng mắt**: chữ có bị cắt / tràn / che không, ô nào to bất thường hay quá nhỏ, có cuộn không đáng có không,
   có đè thanh nhạc / dock / cụm trên không. Test xanh chưa đủ — phải nhìn ảnh.
3. **Test đo phải bắt được lỗi thật**: đo từng phần tử con nằm trọn trong khung (getBoundingClientRect), không chỉ `scrollHeight`
   (nội dung căn giữa tràn lên trên thì `scrollHeight` không thấy). Sửa lỗi giao diện thì chạy test mới trên code CŨ để chắc nó đỏ.
   Trang chủ: `e2e/home-fit-viewport.spec.ts` (`E2E_SHOTS=<thư mục> npx playwright test home-fit` để lưu ảnh).
4. Báo người dùng kèm danh sách cỡ đã thử; cỡ nào chưa thử thì nói rõ là chưa thử. Không triển khai lên web chính khi chưa qua bước 1–3.

## Git

- Nhánh theo giai đoạn: `phase-03-courses`. Commit nhỏ, kiểu conventional: `feat(courses): trang chi tiết khoá học`.
- Không commit `.env*`, `web/public/media/`, `node_modules`, file sao lưu cơ sở dữ liệu.
- Không push khi `npm run check` chưa sạch.

## Tài liệu

Sửa code làm lệch tài liệu thì sửa tài liệu trong cùng lần đó:
- đổi bảng dữ liệu → `docs/database-schema.md`
- đổi đường dẫn, quyền, cách xử lý link → `docs/system-architecture.md`
- đổi màu, chữ, bố cục → `docs/design-guidelines.md`
