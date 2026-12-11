# Câu lệnh mẫu để dán cho AI

Mở thư mục này trong công cụ AI (Claude Code, Cursor…) rồi dán lần lượt.

**Bước 0 — cho AI hiểu bộ giao diện**
> Đọc AGENTS.md, DESIGN.md, index.html và toàn bộ js/, css/. Tóm tắt lại cho mình: khung không gian gồm những gì,
> có những màn nào, dữ liệu mỗi màn cần những trường gì. Chưa viết code.

**Bước 1 — lên kế hoạch cho app của mình**
> App của mình dùng để: <mô tả 3–5 câu: ai dùng, làm việc gì, cần những màn nào, bỏ màn nào>.
> Dựa vào AGENTS.md, viết kế hoạch chia giai đoạn (mỗi giai đoạn chạy thử được) và thiết kế bảng dữ liệu.
> Hỏi mình những chỗ chưa rõ trước khi chốt.

**Bước 2 — dựng khung**
> Làm giai đoạn 1 và 2 trong kế hoạch: khởi tạo dự án, chép CSS, dựng khung không gian giống hệt mockup.
> Xong thì chạy app, chụp màn hình 1440×900 và 375×812, so với mockup.

**Bước 3 trở đi — từng màn**
> Làm màn <tên>: chép HTML từ A.screens.<tên> trong js/, nối dữ liệu thật, đủ 4 trạng thái tải / rỗng / lỗi / thành công.

---

## Dùng lại cả app (thư mục `app/`)

> Đọc app/CLAUDE.md và mọi file trong mục "Thứ tự đọc" của nó, cùng app/docs/database-schema.md.
> Tóm tắt: app có những tính năng gì, cơ sở dữ liệu gồm những bảng nào, cần cài gì để chạy trên máy mình. Chưa sửa code.

> Hướng dẫn mình chạy app trên máy theo app/README.md: cài PostgreSQL, tạo .env.local, migrate, seed, npm run dev.

> Mình muốn đổi app thành: <mô tả>. Lên kế hoạch sửa theo từng giai đoạn, giữ nguyên giao diện.
