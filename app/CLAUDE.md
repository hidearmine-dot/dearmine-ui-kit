# DEARMINE Academy — bộ não dự án

File này là điểm vào cho mọi AI viết code trong dự án. Đọc hết file này trước, rồi đọc các file nó trỏ tới theo đúng thứ tự.

## Dự án là gì

Trang nội bộ của DEARMINE để **học tập, làm việc và tịnh tâm**: chứa khoá học, slide, video, tài liệu; nhân viên học ngay trên trang trong một "không gian" có cảnh nền, nhạc, đồng hồ tập trung, ghi chú.

- Người dùng: nhân viên DEARMINE (vài chục người). Hai vai: **Admin** (đăng học liệu, giao khoá, xem tiến độ) và **Học viên**.
- Giao diện: đã chốt bằng mockup trong `mockup/`. **Mockup là chuẩn giao diện** — app thật phải giống nó.
- Ngôn ngữ giao diện: tiếng Việt, xưng "bạn / mình".

## Quyết định đã chốt (không tự đổi)

| Việc | Chốt |
|---|---|
| Nơi chạy | Máy chủ riêng (VPS), Docker Compose |
| Đăng nhập | Google, chỉ email được phép mới vào |
| Học liệu | **Chỉ dán link** Google Drive / Docs / Sheets / Slides / YouTube. Không tải file lên app. |
| Nhạc, ảnh nền | File tĩnh có sẵn trong `mockup/audio`, `mockup/images` — chép sang app |
| Ngoài phạm vi bản 1 | Nối TEAM.DEARMINE, bán khoá ra ngoài, app điện thoại, chat, chấm bài tự luận |

Muốn đổi một trong các dòng trên: dừng lại, hỏi người phụ trách, không tự quyết.

## Công nghệ

Next.js (App Router) + TypeScript · PostgreSQL + Drizzle ORM · Auth.js (Google) · CSS thuần chép từ mockup (không Tailwind) · Zustand cho trạng thái "không gian" · Zod kiểm dữ liệu · Vitest · Docker Compose + Caddy.

Chi tiết và lý do: `.claude/rules/tech-defaults.md`.

## Thứ tự đọc

1. `CLAUDE.md` (file này)
2. `.claude/rules/workflow.md` — cách làm việc, định nghĩa "xong"
3. `.claude/rules/tech-defaults.md` — công nghệ, cấu trúc thư mục, quy ước code
4. `.claude/rules/design.md` — quy tắc giao diện
5. `docs/project-overview-pdr.md` — yêu cầu từng tính năng
6. `docs/system-architecture.md` — kiến trúc, đường dẫn, phân quyền, xử lý link
7. `docs/database-schema.md` — toàn bộ bảng dữ liệu
8. `docs/implementation-plan.md` — **việc cần làm, theo từng giai đoạn** (làm theo file này)
9. `docs/deployment-guide.md` — khi tới giai đoạn triển khai
10. `docs/codebase-summary.md` — bản đồ mockup → app (tra khi chép giao diện)

## Điều phối theo model (chỉ cho Claude Code)

Mỗi giai đoạn được code bởi một agent con có model riêng — cột "Model" trong bảng đầu `docs/implementation-plan.md`. Khi người dùng bảo "làm giai đoạn N" (hoặc "làm tiếp"), **phiên chính không tự code** mà làm điều phối:

1. Đọc bảng đầu `docs/implementation-plan.md`: lấy giai đoạn N (hoặc giai đoạn đầu chưa xong), model, có ★ không. Giai đoạn trước chưa xong → dừng, báo người dùng.
2. Giao cho agent đúng model bằng công cụ Agent: `academy-builder-sonnet` / `academy-builder-opus` / `academy-builder-fable`. Lời giao chỉ cần: "Làm giai đoạn N theo docs/implementation-plan.md. Nhánh gốc: <nhánh>." cộng bất cứ câu trả lời nào người dùng đã đưa cho "Câu hỏi mở".
3. Nhận báo cáo. Tự kiểm lại tối thiểu: `cd web && npm run check`, xem ô việc và "Nhật ký" đã cập nhật.
4. Giai đoạn có ★ → gọi `academy-reviewer` với số giai đoạn và tên nhánh. Báo "CẦN SỬA" → giao lại đúng agent code kèm danh sách lỗi, rồi soát lại. Tối đa 2 vòng; còn lỗi thì báo người dùng.
5. Báo người dùng: kết quả, việc họ cần tự làm (khoá Google, `.env`, thử đăng nhập…), câu hỏi mở. Đánh dấu `[x]` cột Trạng thái khi đã đạt. **Không tự sang giai đoạn sau.**

Agent con không hỏi được người dùng; việc cần người dùng (khoá, mật khẩu, tên miền, đăng nhập thật) sẽ nằm trong mục "Người dùng cần làm" của báo cáo — phiên chính chuyển lời.

## Cây thư mục

```
ACADEMY/
├── CLAUDE.md                 ← bộ não dự án (file này)
├── AGENTS.md                 ← trỏ về CLAUDE.md, cho AI không phải Claude
├── README.md                 ← cách xem mockup
├── .claude/
│   ├── rules/                ← quy tắc chi tiết, chia nhỏ từ CLAUDE.md
│   │   ├── workflow.md
│   │   ├── design.md
│   │   ├── tech-defaults.md
│   │   └── phase-builder.md  ← luật riêng cho agent code
│   └── agents/               ← agent code theo model + agent soát
│       ├── academy-builder-sonnet.md
│       ├── academy-builder-opus.md
│       ├── academy-builder-fable.md
│       └── academy-reviewer.md
├── docs/                     ← yêu cầu, kiến trúc, dữ liệu, plan, triển khai
├── mockup/                   ← CHUẨN GIAO DIỆN. Chỉ đọc, không sửa.
├── serve-mockup.js           ← máy chủ tĩnh để xem mockup
├── web/                      ← app thật (Next.js) — tạo ở Giai đoạn 0
└── deploy/                   ← docker-compose, Caddyfile, script sao lưu — tạo ở Giai đoạn 9
```

## Lệnh hay dùng

```bash
node serve-mockup.js                 # xem mockup: http://localhost:4173
cd web && npm run dev                # chạy app: http://localhost:3000
cd web && npm run check              # kiểm kiểu + lint + test (phải sạch trước khi báo xong)
cd web && npm run db:generate        # sinh migration sau khi sửa schema
cd web && npm run db:migrate         # chạy migration
cd web && npm run db:seed            # nạp dữ liệu mẫu
docker compose -f deploy/docker-compose.yml up -d   # chạy bản triển khai
```

## Luật cứng

1. **Làm đúng một giai đoạn mỗi lần**, theo `docs/implementation-plan.md`. Xong giai đoạn nào, chạy hết phần "Kiểm tra" của giai đoạn đó rồi mới sang giai đoạn sau.
2. **Không sửa `mockup/`.** Cần đổi giao diện thì đổi trong `web/` và ghi lại ở `docs/design-guidelines.md`.
3. **Không bịa thư viện, không tự thêm tính năng.** Thứ gì không có trong plan thì không làm (YAGNI). Thấy plan thiếu hoặc sai: ghi vào cuối `docs/implementation-plan.md` mục "Câu hỏi mở", làm phần không bị chặn.
4. **Mọi thao tác ghi dữ liệu phải kiểm quyền ở máy chủ**, không tin trình duyệt. Xem bảng phân quyền trong `docs/system-architecture.md`.
5. **Dữ liệu tịnh tâm (cảm xúc, biết ơn) là riêng tư**: chỉ chính chủ đọc được, Admin cũng không.
6. **Không đưa bí mật lên git**: `.env*`, khoá Google, mật khẩu cơ sở dữ liệu. Chỉ commit `.env.example`.
7. **Không đưa `audio/` và ảnh nền lên git** (140 MB) — xem `docs/deployment-guide.md` mục "File nhạc và ảnh".
8. File code dưới 200 dòng; tên file kebab-case, đặt tên dài cũng được miễn đọc là hiểu.
9. Chữ người dùng nhập luôn qua kiểm tra Zod ở máy chủ; không bao giờ ghép thẳng vào HTML hay SQL.
10. Báo kết quả trung thực: test lỗi thì nói lỗi, chưa kiểm thì nói chưa kiểm.
