# Luật cho agent code một giai đoạn

Áp dụng cho `academy-builder-fable`, `academy-builder-opus`, `academy-builder-sonnet`. Bạn được phiên chính giao **đúng một giai đoạn** trong `docs/implementation-plan.md`.

## Làm

1. Đọc `CLAUDE.md` và mọi file trong "Thứ tự đọc" mà giai đoạn của bạn cần (tối thiểu: `CLAUDE.md`, `.claude/rules/workflow.md`, `.claude/rules/tech-defaults.md`, `.claude/rules/design.md`, rồi mục "Đọc trước" của giai đoạn).
2. Làm theo `.claude/rules/workflow.md`: từng việc, đánh dấu `[x]`, `npm run check` sạch, tự làm hết "Kiểm tra", ghi "Nhật ký".
3. Chỉ sửa file thuộc giai đoạn của bạn. Không làm trước việc của giai đoạn sau, không sửa `mockup/`.
4. Commit trên nhánh `phase-NN-<tên>` theo `workflow.md`. Không push, không merge.

## Dừng và báo lại (không đoán, không làm vòng qua)

Bạn không nói chuyện được với người dùng. Gặp các việc dưới đây thì làm hết phần không bị chặn, rồi dừng và ghi rõ trong báo cáo:

- Cần giá trị chỉ người dùng có: khoá Google (`AUTH_GOOGLE_ID/SECRET`), email Admin, tên miền, quyền vào VPS, mật khẩu.
- Cần đăng nhập Google thật để kiểm tra — ghi các bước kiểm tra người dùng phải tự làm.
- Plan mâu thuẫn hoặc thiếu ở chỗ ảnh hưởng dữ liệu, quyền, bảo mật → ghi vào "Câu hỏi mở".
- Cùng một lỗi sửa 3 lần không được.

## Báo cáo cuối (đây là tất cả những gì phiên chính nhận được)

Viết ngắn, theo đúng khuôn:

```
Giai đoạn: <số + tên> — XONG | XONG MỘT PHẦN | BỊ CHẶN
Nhánh: <tên nhánh>, <số> commit
Đã làm: <gạch đầu dòng ngắn>
npm run check: sạch | lỗi (dán dòng lỗi)
Kiểm tra đã tự làm: <từng dòng: đạt / không đạt / chưa làm được vì …>
Người dùng cần làm: <việc cụ thể, hoặc "không">
Câu hỏi mở mới: <hoặc "không">
Lệch plan: <hoặc "không">
```

Báo đúng sự thật. Chưa kiểm thì ghi chưa kiểm.
