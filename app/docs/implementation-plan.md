# Plan code — DEARMINE Academy

Làm **từng giai đoạn, theo thứ tự**. Mỗi giai đoạn: đọc "Đọc trước" → làm hết việc → chạy `npm run check` → tự làm hết "Kiểm tra" → ghi "Nhật ký" cuối file → dừng.
Quy tắc làm việc: `.claude/rules/workflow.md`.

Tình trạng: `[ ]` chưa làm · `[x]` xong.

| # | Giai đoạn | Kết quả | Model | Trạng thái |
|---|---|---|---|---|
| 0 | Khởi tạo | App trống chạy được, có cơ sở dữ liệu | sonnet | [x] |
| 1 | Lớp không gian | Cảnh, dock, nhạc, đồng hồ, bảng nổi, ghi chú dán — chưa cần đăng nhập | opus | [x] |
| 2 | Đăng nhập + dữ liệu nền | Google, phân vai, toàn bộ bảng, dữ liệu mẫu | fable ★ | [x] |
| 3 | Khoá học + phòng học | Học viên học được và lưu tiến độ | opus | [x] |
| 4 | Quản trị khoá học | Admin soạn và xuất bản khoá | opus | [x] |
| 5 | Kho học liệu | Học viên tra, ghim, xem tài liệu; Admin quản lý kho | sonnet | [x] |
| 6 | Giao khoá, bảng việc, thông báo | | fable ★ | [x] |
| 7 | Trang chủ, xếp hạng, báo cáo | | opus | [x] |
| 8 | Góc tịnh tâm + đồng bộ không gian | | opus ★ | [x] |
| 9 | Triển khai VPS | Chạy thật trên tên miền có HTTPS | fable ★ | [ ] |
| 10 | Rà soát cuối | | sonnet ★ | [x] |

**Model** = agent code giai đoạn đó: `sonnet` → `academy-builder-sonnet`, `opus` → `academy-builder-opus`, `fable` → `academy-builder-fable` (định nghĩa trong `.claude/agents/`).
**★** = sau khi code xong, phiên chính gọi thêm `academy-reviewer` (model fable) để soát. Giai đoạn 8 có ★ vì đụng dữ liệu riêng tư.
AI không phải Claude: cột này chỉ là gợi ý mức khó, bỏ qua được.

---

## Giai đoạn 0 — Khởi tạo

**Đọc trước:** `CLAUDE.md`, `.claude/rules/tech-defaults.md`.

- [x] `git init` ở gốc dự án (nếu chưa có). `.gitignore`: `node_modules`, `.next`, `.env*` (trừ `.env.example`), `web/public/media/`, `mockup/audio/`, `mockup/images/`, `*.dump`.
- [x] Tạo app Next.js trong `web/`: TypeScript strict, App Router, thư mục `src/`, ESLint, **không** Tailwind.
- [x] Cài: `drizzle-orm`, `drizzle-kit`, `postgres` (trình điều khiển), `next-auth` + adapter Drizzle của Auth.js, `zod`, `zustand`, `@dnd-kit/core`, `@dnd-kit/sortable`, `vitest`. Bản ổn định mới nhất.
- [x] Thêm đủ script trong `package.json` theo `tech-defaults.md`.
- [x] `web/.env.example` theo `tech-defaults.md`.
- [x] `deploy/docker-compose.dev.yml`: chỉ một dịch vụ `db` (postgres:16, cổng 5432, volume riêng) để chạy máy cá nhân.
- [x] `src/db/index.ts` kết nối; `drizzle.config.ts`.
- [x] Chép `mockup/css/*.css` → `web/src/styles/`, nạp trong `app/layout.tsx`. Nạp font Fraunces + Be Vietnam Pro bằng `next/font/google`, gán vào biến CSS `--display`, `--body`.
- [x] Chép `mockup/audio/` → `web/public/media/audio/`, `mockup/images/scenes/` → `web/public/media/images/scenes/`.
- [x] `components/ui/icon.tsx`: chuyển bộ icon từ `mockup/js/icons.js`.

**Kiểm tra**
- `docker compose -f deploy/docker-compose.dev.yml up -d` rồi `npm run dev` → `http://localhost:3000` hiện một trang trống nền tối, đúng hai font.
- `npm run check` sạch. `git status` không thấy file nhạc, ảnh, `.env`.

---

## Giai đoạn 1 — Lớp không gian

**Đọc trước:** `.claude/rules/design.md`; `docs/system-architecture.md` mục "Hai lớp giao diện"; mockup: `index.html`, `js/app.js`, `js/widgets.js`, `js/scenes.js`, `js/my-music.js`, `js/sticky-notes.js`, `css/shell.css`.

Giai đoạn này chưa có đăng nhập và cơ sở dữ liệu: mọi thứ lưu localStorage.

- [x] `data/scenes.ts`, `data/music.ts`, `data/ambient-sounds.ts`, `data/quotes.ts` chép từ mockup. Đường dẫn file: `/media/…`.
- [x] `stores/space-store.ts` (Zustand + persist): `sceneId`, `musicMood`, `trackIndex`, `volume`, `ambientLevels`, `openPanels`, `youtubeLinks`, `stickyNotes`. `stores/timer-store.ts`: `secondsLeft`, `mode`, `running`, `roundsToday`.
- [x] `components/shell/scene-layer.tsx`: ảnh nền mờ dần khi đổi, thiếu ảnh thì vẽ tranh SVG; hạt chuyển động cho tranh vẽ; dòng ghi tên tác giả ảnh.
- [x] `dock.tsx`: đúng 12 nút và thứ tự như mockup; nút trang đang mở sáng màu; chú thích khi di chuột; dưới 760px thành thanh ngang.
- [x] `top-bar.tsx`: giờ, chuỗi ngày (tạm số cứng 0), cúp → `/rank`, chuông, avatar.
- [x] `music-player.tsx`: một thẻ `<audio>` duy nhất; phát, dừng, trước, sau, tự sang bài, thanh tiến độ.
- [x] `floating-panel.tsx`: khung bảng nổi dùng chung — kéo bằng tiêu đề, nổi lên khi bấm, nút đóng, Esc đóng bảng trên cùng.
- [x] `sound-mixer-panel.tsx` (đổi tâm trạng, âm lượng, 4 tiếng WebAudio), `scene-picker-panel.tsx`, `my-music-panel.tsx` (dừng nhạc nền khi phát YouTube **và** tắt YouTube khi bấm phát nhạc nền).
- [x] `timer-pill.tsx` + logic 25/5 phút.
- [x] `sticky-notes.tsx`: nhiều tờ, kéo, đổi cỡ, đổi màu (mặc định kính tối), ẩn, xoá có hỏi lại, tối đa 30 tờ.
- [x] Toàn màn hình: nút dock + phím F.
- [x] `app/(space)/layout.tsx` ghép tất cả; `app/(space)/page.tsx` tạm một tiêu đề; tạo trang tạm cho mọi đường dẫn trong dock để thử chuyển trang.
- [x] Test Vitest: logic đồng hồ (hết giờ → đổi chế độ, đếm phiên).

**Kiểm tra**
- Đặt mockup và app cạnh nhau ở 1440px và 375px: dock, cụm trên, thanh nhạc, 4 bảng nổi, ghi chú dán khớp.
- Bật nhạc → bấm qua 5 trang trên dock: nhạc không ngắt, cảnh không nháy, bảng đang mở vẫn mở.
- Đổi tâm trạng Jazz → nhạc và ảnh cùng đổi. Tải lại trang → cảnh, tâm trạng, âm lượng, ghi chú dán còn nguyên.
- Dán một link YouTube thật → nghe được; bấm phát nhạc nền → YouTube tắt.
- Kéo một ghi chú và bảng Âm thanh bằng chuột; trên điện thoại (hoặc chế độ giả lập cảm ứng) kéo được ghi chú.

---

## Giai đoạn 2 — Đăng nhập + dữ liệu nền

**Đọc trước:** `docs/database-schema.md` (toàn bộ); `docs/system-architecture.md` mục "Đăng nhập", "Phân quyền"; `docs/project-overview-pdr.md` mục 1.

- [x] Viết **toàn bộ** schema Drizzle theo `database-schema.md`, chia file như đã ghi. `db:generate` → `db:migrate`. (`db:migrate` chạy thành công 23/11/2026 trên PostgreSQL riêng của dự án, cổng 5434.)
- [x] `lib/auth.ts`: Auth.js + Google + adapter; callback `signIn` (miền được phép hoặc có lời mời), gán vai từ `ADMIN_EMAILS`, lấy phòng ban từ lời mời; `requireUser()`, `requireAdmin()`.
- [x] `middleware.ts` theo `system-architecture.md`. (Next.js 16 đổi tên quy ước thành `src/proxy.ts`.)
- [x] `/login`: giao diện như mockup màn đăng nhập, **chỉ nút Google** (bỏ ô email). Xử lý `?error=not-invited`.
- [x] Avatar trên phải: bảng nhỏ có tên, vai, nút "Đăng xuất"; Admin thấy thêm "Quản trị".
- [x] `db/seed.ts` theo mục "Dữ liệu mẫu". (Chạy 2 lần 23/11/2026: lần 1 thêm 5 phòng ban, 6 chủ đề, 8 khoá, 5 thư mục, 14 tài liệu; lần 2 thêm 0.)
- [x] `lib/dates.ts` (ngày và đầu tháng theo giờ Việt Nam) + test.
- [x] `admin/layout.tsx` gọi `requireAdmin()`.

**Kiểm tra**
- Chưa đăng nhập vào `/courses` → về `/login`. Đăng nhập Google bằng email được phép → vào `/`.
- Email không được phép → thấy màn "chưa được mời", không có dòng `users` nào được tạo.
- Email trong `ADMIN_EMAILS` → `role = admin`. Học viên vào `/admin` → 404.
- Đặt `status = blocked` trong cơ sở dữ liệu → lần tải trang kế bị đưa về `/login`.
- `npm run db:seed` chạy hai lần liên tiếp không lỗi, không sinh trùng.

---

## Giai đoạn 3 — Khoá học + phòng học

**Đọc trước:** `project-overview-pdr.md` mục 3, 4; `system-architecture.md` mục "Xử lý link"; mockup: `js/screens-learning.js`, `js/screens-classroom.js`.

- [x] `lib/embed-url.ts` + test cho **mọi dòng** trong bảng "Xử lý link", kèm các ca sai: máy chủ lạ, ID có ký tự lạ, chuỗi rỗng, `javascript:`.
- [x] `server/queries/courses.ts`: danh sách khoá (kèm % của tôi, cờ bắt buộc, cờ mới), một khoá theo slug (kèm chương, bài, bài nào tôi đã xong), bài trước / sau.
- [x] `/courses`: lưới thẻ, lọc chủ đề, tìm kiếm (lọc ở trình duyệt vì ít khoá), trạng thái rỗng.
- [x] `/courses/[slug]`: như mockup; khoá nháp mà không phải Admin → 404.
- [x] `components/learn/lesson-embed.tsx`: khung nhúng theo loại; phát hiện không tải được thì hiện hướng dẫn chia sẻ + "Mở trong tab mới".
- [x] `components/learn/quiz-player.tsx` + action `submitQuiz`: chấm ở máy chủ, **không gửi `correct_index` về trình duyệt**; đạt từ 70%; lưu điểm cao nhất.
- [x] `/learn/[slug]/[lessonId]`: ba cột, mục lục, ghi chú bài (action `saveLessonNote`, tự lưu sau 1 giây), nút "Xong bài, học tiếp" (action `completeLesson`), chế độ tập trung, phím ← →.
- [x] `completeLesson`: ghi `lesson_progress` (không ghi đè `completed_at` nếu đã có), trả về bài kế tiếp.
- [x] (bổ sung 23/11/2026 từ lượt soát GĐ2) Trang 404 và trang lỗi theo giao diện không gian: `app/(space)/not-found.tsx` (trong lớp không gian, giữ dock, cảnh, nhạc), `app/not-found.tsx` và `app/global-error.tsx` (ngoài lớp, vẫn có cảnh nền, không trang trắng). Chữ tiếng Việt nhẹ nhàng + nút về Không gian. Đọc cách đặt file 404/lỗi của Next 16 trong `node_modules/next/dist/docs/`.

**Kiểm tra**
- Vào một khoá mẫu → Bắt đầu học → xong 2 bài → thoát → vào lại: nút thành "Học tiếp", đúng bài thứ 3, % đúng.
- Bài video YouTube, bài Google Slides, bài Google Docs đều hiện trong khung.
- Làm quiz sai hết → báo chưa đạt, bài chưa xong. Làm lại đúng → xong. Mở công cụ mạng của trình duyệt: không thấy đáp án đúng trong dữ liệu trả về.
- Ghi chú bài: gõ, tải lại → còn. Đăng nhập người khác → không thấy.
- Đổi `lessonId` trên thanh địa chỉ sang bài của khoá khác → 404.

---

## Giai đoạn 4 — Quản trị khoá học

**Đọc trước:** `project-overview-pdr.md` mục 10; mockup: màn Quản trị trong `js/screens-team.js`.

- [x] `/admin/courses`: bảng khoá (tên, chủ đề, trạng thái, số bài, số người đã xong), nút "Tạo khoá".
- [x] `/admin/courses/[id]`: sửa tên, mô tả, chủ đề, người hướng dẫn, màu bìa; slug tự sinh từ tên (không dấu, duy nhất), sửa được.
- [x] Soạn chương và bài: thêm, đổi tên, xoá, kéo sắp thứ tự (ghi lại `sort` cho cả khoá). Form bài: dán link → gọi `toEmbed` → tự điền loại + hiện xem trước; link sai → báo lỗi, không lưu.
- [x] Soạn quiz: thêm / sửa / xoá câu, 2–6 lựa chọn, chọn đáp án đúng.
- [x] Xuất bản (đặt `published_at` lần đầu) / gỡ / xoá mềm. Không cho xuất bản khoá chưa có bài.
- [x] Quản lý chủ đề (thêm, đổi tên, sắp xếp, xoá khi không còn khoá).
- [x] Mọi action bắt đầu bằng `requireAdmin()`.

**Kiểm tra**
- Tạo khoá mới 2 chương 4 bài (video, slides, doc, quiz) → xuất bản → đăng nhập học viên: thấy khoá có nhãn "Mới", học được hết.
- Dán link không hợp lệ → form báo lỗi tiếng Việt. Dán link file Drive → phải tự chọn loại.
- Kéo đổi thứ tự bài → phòng học đi theo thứ tự mới.
- Gọi thẳng một action quản trị bằng phiên học viên → bị từ chối.

---

## Giai đoạn 5 — Kho học liệu

**Đọc trước:** `project-overview-pdr.md` mục 5; mockup: phần Kho học liệu trong `js/screens-learning.js`.

- [x] `/library`: thư mục trái, lọc loại, danh sách (đã ghim lên đầu), xem trước phải, "Mở xem" mở khung nhúng lớn trong bảng phủ.
- [x] Action `togglePin`.
- [x] `/admin/library`: thêm / sửa / xoá mềm tài liệu và thư mục; form dán link như ở bài học.

**Kiểm tra**
- Ghim 2 tài liệu → lên đầu; người khác đăng nhập không thấy ghim đó.
- Lọc thư mục + loại ra đúng; thư mục rỗng hiện câu trạng thái rỗng.
- Học viên không thấy nút thêm / sửa.

---

## Giai đoạn 6 — Giao khoá, bảng việc, thông báo

**Đọc trước:** `project-overview-pdr.md` mục 6, 7; `database-schema.md` bảng `course_assignments`, `tasks`, `notifications`.

- [x] Trong `/admin/courses/[id]`: khối "Giao khoá" — chọn cả công ty / phòng ban / người, hạn tuỳ chọn. Action `assignCourse`: trong một giao dịch tạo `course_assignments`, tạo `tasks` + `notifications` cho từng người thuộc phạm vi (bỏ qua người đã có việc của lần giao này).
- [x] Người mới đăng nhập lần đầu: sinh việc cho các lần giao `scope='all'` và phòng ban của họ.
- [x] `/board`: ba cột, kéo thả bằng dnd-kit (chuột và cảm ứng), thêm việc, đổi tên tại chỗ, xoá. Action `moveTask`, `createTask`, `renameTask`, `deleteTask` — đều kiểm việc là của tôi.
- [x] Nối tiến độ: trong `completeLesson`, việc gắn khoá đó chuyển `doing` khi xong bài đầu, `done` khi xong cả khoá.
- [x] Nút "Thêm vào việc cần học" ở Kho học liệu.
- [x] Chuông: số chưa đọc, danh sách 20 gần nhất, bấm → đi tới `link` và đánh dấu đã đọc; "Đánh dấu đã đọc hết".
- [x] `/admin/progress`: chọn khoá → bảng người được giao × % × hạn, lọc phòng ban; nút "Nhắc người chưa học" (chặn nếu `last_reminded_at` < 24 giờ).
- [x] Nhãn "Bắt buộc" ở thư viện lấy từ khoá được giao cho tôi.
- [x] `/admin/users` (bổ sung 23/11/2026 — `project-overview-pdr.md` mục 1 và 10 có, plan cũ quên): danh sách người dùng (tên, email, vai, phòng ban, trạng thái, lần cuối vào), phân trang 50; mời email kèm phòng ban (`invites`); đổi vai, đổi phòng ban, khoá / mở khoá. Không cho Admin tự hạ vai hay tự khoá chính mình; không cho hạ Admin cuối cùng. Ghi `users.last_seen_at` khi người dùng tải trang, tối đa một lần mỗi 10 phút (xem "Quyết định đã chốt"). Email mời lưu chữ thường. Quản lý phòng ban (thêm, đổi tên, sắp xếp, xoá khi không còn ai).

**Kiểm tra**
- Mời một email kèm phòng ban → người đó đăng nhập lần đầu: vào được, đúng phòng ban, có việc của các khoá đã giao cho phòng đó.
- Khoá một học viên → lần tải trang kế của họ bị đưa về `/login`. Mở khoá → vào lại được.
- Admin duy nhất thử tự hạ vai / tự khoá → bị chặn kèm lời giải thích.
- Admin giao một khoá cho một phòng ban, hạn 3 ngày nữa → học viên phòng đó: chuông +1, bảng việc có thẻ mới kèm hạn, thư viện có nhãn "Bắt buộc". Học viên phòng khác: không có gì.
- Giao lại cùng khoá cùng phòng → không sinh việc trùng.
- Học xong bài đầu → thẻ sang "Đang học"; xong cả khoá → "Đã xong".
- Kéo thẻ trên điện thoại được. Tải lại trang thứ tự vẫn giữ.
- Bấm "Nhắc" hai lần liền → lần hai bị chặn kèm lời giải thích.

---

## Giai đoạn 7 — Trang chủ, xếp hạng, báo cáo

**Đọc trước:** `project-overview-pdr.md` mục 8; `database-schema.md` mục "Công thức tính"; mockup: màn Không gian và Xếp hạng.

- [x] `lib/streak.ts` (hàm thuần nhận danh sách ngày) + test: liên tiếp, đứt quãng, hôm nay chưa học, rỗng, qua ranh giới nửa đêm giờ VN.
- [x] Action `logFocusSession` gọi khi hết một phiên tập trung.
- [x] `server/queries/stats.ts`: giờ học theo khoảng, 7 ngày gần nhất, khoá đã xong, chuỗi ngày, điểm quiz trung bình, bảng xếp hạng tháng, huy hiệu.
- [x] `/` (Không gian): lời chào theo giờ, vòng tuần, "Học tiếp" (bài chưa xong gần nhất của khoá học gần nhất; chưa học gì → gợi ý khoá bắt buộc hoặc khoá mới nhất), "Việc hôm nay" (việc `todo`/`doing` có hạn hôm nay hoặc quá hạn, tối đa 3), đồng hồ, lời nhắn hôm nay.
- [x] `/rank`: bục top 3, hạng 4–10, dòng "Bạn" nếu ngoài top 10, biểu đồ tuần, 3 số, huy hiệu.
- [x] Cụm trên: chuỗi ngày thật.

**Kiểm tra**
- Xong 3 bài tổng 60 phút hôm nay → `/rank` hiện 1 giờ hôm nay, tổng tháng tăng đúng 1 giờ.
- Tài khoản mới chưa học gì: trang chủ và `/rank` hiện trạng thái rỗng tử tế, không lỗi, không chia cho 0.
- Chuỗi ngày: sửa ngày trong cơ sở dữ liệu để tạo 3 ngày liên tiếp → hiện 3; xoá ngày giữa → hiện 1.
- Người `blocked` không xuất hiện trong xếp hạng.

---

## Giai đoạn 8 — Góc tịnh tâm + đồng bộ không gian

**Đọc trước:** `project-overview-pdr.md` mục 2 (dòng cuối), 9; `system-architecture.md` mục "Đồng bộ trạng thái"; mockup: `js/screens-healing.js`.

- [x] `/heal`: thở 4-7-8, hũ lời nhắn, cảm xúc, ba điều biết ơn — như mockup.
- [x] Action `saveHealingLog` (ghi đè bản của hôm nay), `addBreathRounds`. Query chỉ đọc theo `user_id` của phiên.
- [x] Action `saveUserSettings`, `saveStickyNotes`; nạp khi đăng nhập; lưu trễ 1 giây; quy tắc bản nào mới hơn thì thắng.
- [x] Rà lại: không query nào trong `server/queries/` hay trang Admin nào chạm `healing_logs` của người khác.

**Kiểm tra**
- Chọn cảm xúc + viết 3 điều → tải lại còn; sang ngày khác (đổi ngày hệ thống hoặc sửa dữ liệu) → form trống.
- Đổi cảnh + tạo 2 ghi chú dán ở trình duyệt A → mở trình duyệt B cùng tài khoản: thấy đúng cảnh và 2 ghi chú.
- Tìm toàn bộ mã nguồn chữ `healingLogs`: chỉ xuất hiện trong schema, query / action của `/heal`, và phép đếm vòng thở của chính chủ.

---

## Giai đoạn 9 — Triển khai VPS

**Đọc trước:** `docs/deployment-guide.md`. Làm đúng theo file đó.

- [x] `web/Dockerfile` (build nhiều tầng, chạy bằng `output: 'standalone'`, người dùng không phải root).
- [x] `deploy/docker-compose.yml`, `deploy/Caddyfile`, `deploy/backup.sh`, `deploy/.env.example`.
- [x] Header bảo mật trong `next.config` theo `system-architecture.md`.
- [x] Thử trên máy: `docker compose -f deploy/docker-compose.yml up --build` chạy được bằng `http://localhost`. *(Lệch: máy lập trình không có Docker → chạy đúng file này trên VPS thành project thử riêng `academy-localtest`, Caddy chỉ nghe `127.0.0.1:8088` thay cho cổng 80, rồi gỡ sạch — 27/11/2026, xem Nhật ký.)*
- [x] (bổ sung 27/11/2026) Bản cho VPS dùng chung Caddy: `deploy/shared-caddy/compose.yml` + `Caddyfile.snippet`; cài thật ở `/opt/academy-app` trên VPS DEARMINE (build, migration, media, `.env`, cron sao lưu, khối `academy.example.com` trong Caddyfile chung).
- [ ] Người phụ trách: trỏ bản ghi A `academy.example.com` → `<IP-VPS>`; tạo OAuth client Google; điền `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ADMIN_EMAILS` vào `/opt/academy-app/.env`; rồi làm nốt các mục "Kiểm tra sau khi triển khai" cần trình duyệt (ổ khoá HTTPS, đăng nhập Google, nhạc, khung nhúng).

**Kiểm tra:** danh sách cuối `deployment-guide.md`.

---

## Giai đoạn 10 — Rà soát cuối

- [x] Playwright, 3 luồng. Đăng nhập trong test: script tạo sẵn một dòng `users` + `sessions` trong cơ sở dữ liệu test rồi gắn cookie phiên vào trình duyệt — **không** thêm đường đăng nhập phụ vào code chạy thật. Luồng: (1) học viên → học xong một bài → tiến độ tăng; (2) Admin tạo và xuất bản một khoá; (3) Admin giao khoá → học viên thấy việc và thông báo.
- [x] Đi hết mọi màn ở 375px và 1440px, so với mockup; sửa lệch.
- [x] Dùng bàn phím đi hết một luồng học; kiểm `aria-label` các nút icon.
- [x] Mọi màn có đủ 4 trạng thái trong `.claude/rules/design.md`. "Đang tải" làm bằng `<Suspense>` cho từng khối dữ liệu, **không** dùng `loading.tsx` cấp trang (xem "Quyết định đã chốt"); kiểm lại các đường 404 vẫn trả mã 404.
- [x] (bổ sung từ lượt soát bản gộp 8+9) `server/queries/stats.ts` bỏ hàm riêng `totalBreathRounds(userId)`, gọi `getMyBreathRoundsTotal()` của `queries/healing.ts` để chỉ một chỗ chạm `healing_logs` (khớp `docs/system-architecture.md`). Sau sửa, tìm chữ `healingLogs` chỉ ra schema + `queries/healing.ts` + `actions/healing.ts`.
- [x] (bổ sung từ lượt soát bản gộp 8+9) Đăng xuất khi đang bật tiếng nền: `flushAndClearSpace` trong `components/shell/use-space-sync.ts` phải đặt mọi tiếng nền về 0 trước khi xoá store (hiện sang `/login` tiếng mưa vẫn kêu).
- [x] (bổ sung từ GĐ6) Ở 375px ô chọn phòng ban trên `/admin/users` bị cắt ("Chưa xếp phòn…", select giới hạn 112px): cho rộng theo nội dung hoặc xuống dòng.
- [x] (bổ sung từ GĐ4) Học viên không thấy bài tập chưa có câu hỏi trong khoá đang đăng: lọc ở query phòng học, mục lục, số bài, % tiến độ, "Học tiếp". Có test.
- [x] Cập nhật `README.md` (cách chạy app, không chỉ mockup) và `docs/codebase-summary.md`.

---

## Câu hỏi mở

Ghi vào đây khi plan không nói rõ. Mỗi câu: giai đoạn, câu hỏi, đang tạm làm thế nào.

- (trống — câu của GĐ4–GĐ7 đã được phiên chính tự chốt, xem bên dưới)

## Phiên chính tự chốt — chờ người phụ trách duyệt lại

GĐ9:

- **GĐ9 — HSTS** 6 tháng (không gồm tên miền con) đặt ở Caddy; trình duyệt bỏ qua khi chạy http://localhost.
- **GĐ9 — `/media/*` cache 7 ngày** ở Caddy (ghi đè `max-age=0` của app). Thay nhạc / ảnh thì đặt tên file mới, kẻo người dùng cũ thấy bản cũ tới 7 ngày.
- **GĐ9 — Giữ Node 22** trong ảnh Docker cho khớp máy lập trình. **Phải nâng lên Node 24 trước tháng 4/2027** (Node 22 hết hỗ trợ).
- **GĐ9 — CSP dùng `'unsafe-inline'`**, không nonce (lý do trong `web/security-headers.ts`).
- **GĐ9 — Bản chạy thật dùng Caddy chung của VPS** (27/11/2026, cách làm do phiên chính giao theo ý người phụ trách): Academy ở `/opt/academy-app`, PostgreSQL 16 riêng (không dùng postgres:18 chung), dịch vụ tên `academy-web` trên mạng `shared_web`. Agent tự chọn thêm: HSTS theo đoạn `(common)` của Caddyfile chung (**1 năm**, không phải 6 tháng); giới hạn bộ nhớ web 768 MB / db 512 MB; **không nạp dữ liệu mẫu** lên bản thật; sao lưu 19:00 UTC (02:00 giờ Việt Nam); healthcheck của `web` gọi `/login` (không thêm đường `/api/health`); `deploy/docker-compose.yml` đổi tên project thành `academy-standalone`.

Gộp nhánh (23/11/2026): `phase-08-heal` (do một phiên khác làm, người phụ trách bảo dùng luôn) và `phase-09-deploy` được gộp vào nhánh `integrate-08-09` (từ `phase-07-home-rank`).

GĐ7 (giữ đúng như agent đã làm):

- **GĐ7 — Ai có hạng.** Chỉ người `active` có giờ học trong tháng (> 0 phút) mới lên bảng; người chưa học tháng này không xếp hạng (dòng "Bạn" hiện hạng "–"). Hoà giờ → số khoá đã xong (tính **mọi thời điểm**, không riêng tháng này) → tên. Admin cũng được xếp như mọi người.
- **GĐ7 — Huy hiệu "Bền bỉ" xét chuỗi dài nhất từng có** (≥ 7), không phải chuỗi hiện tại, để đạt rồi không mất khi chuỗi đứt. Đổi lại dễ (`computeBadges` nhận `bestStreak`). "Người chia sẻ" = đã đăng ≥ 1 tài liệu Kho học liệu còn chưa xoá (không tính khoá học). "Tĩnh tâm" đọc tổng `breath_rounds` của chính người xem (GĐ8 mới ghi nên hiện luôn chưa đạt).
- **GĐ7 — Vòng 7 ngày ở trang chủ sáng khi ngày đó có học** (xong ≥ 1 bài hoặc ≥ 1 phiên tập trung, cùng quy tắc chuỗi ngày). Mockup sáng khi ≥ 1 giờ học — với dữ liệu thật học 20–30 phút/ngày sẽ không bao giờ sáng. Biểu đồ ở `/rank` là 7 ngày gần nhất (cột cuối là hôm nay), không phải tuần T2–CN cố định.
- **GĐ7 — "Học tiếp"**: khoá có bài xong gần nhất mà còn bài chưa xong (khoá gần nhất đã xong hết thì lấy khoá gần nhất kế đó); chưa học dở khoá nào → khoá được giao chưa xong (mới đăng trước), không có thì khoá mới đăng nhất chưa xong; hết sạch → ô rỗng + nút xem thư viện. Chỉ xét khoá đã đăng, chưa xoá.
- **GĐ7 — `logFocusSession` không nhận số phút từ trình duyệt** (máy chủ ghi 25 phút, giờ kết thúc = lúc gọi) và bỏ qua lời gọi nếu người đó đã có một phiên tập trung kết thúc trong 20 phút trước (hai tab cùng chạy đồng hồ chỉ ghi một phiên, gọi thẳng action nhiều lần không sinh hàng loạt). Phiên nghỉ không ghi. Phiên tập trung chỉ tính vào chuỗi ngày, không tính vào giờ học.
- **GĐ7 — Cập nhật chuỗi ngày ở cụm trên**: `completeLesson`, `submitQuiz`, `logFocusSession` gọi `revalidatePath("/", "layout")` nên layout của lớp không gian vẽ lại ngay sau khi ghi (đã thấy số đổi không cần tải lại, đồng hồ và nhạc không ngắt). Hệ quả: các trang khác trong nhóm cũng bị đánh dấu cần vẽ lại — không sao vì mọi trang đều render động.

GĐ6 (giữ đúng như agent đã làm; riêng "huỷ giao khoá": chưa làm, để người phụ trách quyết có cần không):

- **GĐ6 — Chưa có "huỷ giao khoá".** Plan chỉ có giao. Giao nhầm thì hiện không gỡ được trên giao diện (phải xoá dòng `course_assignments` trong cơ sở dữ liệu; việc đi theo tự xoá). Tạm làm: khối "Giao khoá" không chọn sẵn phạm vi nào (không thể bấm nhầm thành "Cả công ty"). Có cần thêm nút huỷ giao không?
- **GĐ6 — Một người, một khoá, một việc.** Plan ghi "bỏ qua người đã có việc của lần giao này"; yêu cầu sản phẩm ghi "một việc cho mỗi khoá". Tạm làm theo yêu cầu sản phẩm: người thuộc cả "cả công ty" lẫn "phòng ban" của cùng một khoá chỉ có **một** việc, mang hạn gần nhất trong các lần giao đang áp dụng (khớp cột "Hạn" ở bảng tiến độ).
- **GĐ6 — Giao lại cùng khoá cùng phạm vi** = dùng lại lần giao cũ: cập nhật hạn (để trống ô hạn là bỏ hạn), bù việc + thông báo cho người chưa có. Người đã có việc không nhận thông báo lần hai.
- **GĐ6 — Người mới / đổi phòng ban / mở khoá cũng nhận thông báo.** Plan chỉ nói "sinh việc" cho người mới. Tạm làm: cùng một hàm bù việc chạy ở ba chỗ (đăng nhập lần đầu, Admin đổi phòng ban, Admin mở khoá) và mỗi việc mới kèm một thông báo "Bạn được giao khoá…". Người đang bị khoá không nhận việc lúc giao; mở khoá thì được bù.
- **GĐ6 — Chỉ giao / nhắc được khoá đã đăng.** Khoá nháp → từ chối kèm lời giải thích (học viên mở link sẽ ra 404). Khoá bị gỡ sau khi giao: việc còn trên bảng nhưng mất link; người mới vào không nhận việc của khoá đang gỡ.
- **GĐ6 — Việc được giao không xoá được** (đổi tên, kéo cột thì được). Tiến độ Admin xem lấy từ bài đã học, không lấy từ cột trên bảng, nên kéo tay sang "Đã xong" không làm sai báo cáo.
- **GĐ6 — Hạn không được là ngày đã qua** (so theo ngày Việt Nam).
- **GĐ6 — "Nhắc" tính theo khoá, không theo từng lần giao:** mốc 24 giờ là lần nhắc mới nhất trong mọi lần giao của khoá; nhắc xong ghi mốc cho tất cả. Người nhận: mọi người đang hoạt động được giao mà chưa đủ 100% (kể cả Admin nếu Admin cũng được giao).
- **GĐ6 — Xoá phòng ban** bị chặn khi còn người thuộc phòng hoặc còn lời mời (chưa vào) gắn phòng. Các lần giao khoá cho riêng phòng đó bị xoá theo (ràng buộc sẵn có của bảng), hộp hỏi lại có nói rõ.
- **GĐ6 — Mời email đã có tài khoản:** vẫn cho (để họ đăng nhập lại được nếu trước đó lời mời bị xoá), nhưng phòng ban của lời mời lấy theo phòng ban hiện tại của người đó. Không cho Admin tự xoá lời mời của chính mình.
- **GĐ6 — Chuông hiện cả trên điện thoại** (mockup ẩn chuông dưới 760px): không hiện thì người dùng điện thoại không có cách nào đọc thông báo. Đã đo ở 375px: cụm trên vẫn vừa.
- **GĐ6 — Link trong thông báo lưu theo đường dẫn khoá lúc gửi.** Đã cho `saveCourseInfo` (GĐ4) sửa luôn link các thông báo cũ khi Admin đổi đường dẫn khoá. Tên việc ("Học khoá “…”") thì giữ tên lúc giao.
- **GĐ6 — Sửa một lỗi của GĐ4 khi dùng lại:** trên màn từ 1500px (`#view` phóng 1,12 / 1,24) các hàng kéo thả (chương, bài, chủ đề, thư mục) dịch chuyển lố 12–24% so với con trỏ. Đã chia lại theo hệ số zoom trong `components/admin/sortable.tsx` (dùng chung `lib/css-zoom.ts` với bảng việc). Ở zoom 1 không đổi gì.

GĐ5 (giữ đúng như agent đã làm):

- **GĐ5 — Loại tài liệu và tên chip.** Làm: link YouTube / Slides / Docs / Sheets tự biết loại; file Drive chọn PDF / Slide / Video (không có "tài liệu"). Chip lọc và thẻ xem trước ghi "Slide" (không "PowerPoint" như mockup) vì cột `resource_type` gộp Google Slides và PowerPoint thành `slides`. Đổi lại dễ (`RESOURCE_FILTER_NAME` trong `lib/resource-source.ts`).
- **GĐ5 — Thứ tự danh sách tài liệu.** Bảng `resources` không có cột sắp xếp. Làm: đã ghim lên đầu → `updated_at` mới nhất → tên. 14 tài liệu mẫu cùng `updated_at` nên đang ra theo chữ cái, không theo thứ tự trong mockup. Muốn Admin tự xếp tay thì cần thêm cột `sort` (đổi schema).
- **GĐ5 — Tài liệu không thư mục.** `folder_id` cho rỗng nên form có "Chưa xếp thư mục"; tài liệu đó chỉ hiện ở "Tất cả". Xoá thư mục chỉ chặn khi còn tài liệu chưa xoá mềm.
- **GĐ5 — Nút "Thêm vào việc cần học"** trong thẻ xem trước của mockup chưa làm: plan xếp nó vào GĐ6 (cần bảng `tasks` + bảng việc).
- **GĐ5 — Tách `NameListManager` từ `CategoryManager`** (GĐ4): danh sách tên đổi tên / kéo sắp xếp / xoá dùng chung cho chủ đề và thư mục (GĐ6 dùng tiếp cho phòng ban). `CategoryManager` giờ chỉ là lớp mỏng; đã thử lại thêm / đổi tên / xoá chủ đề, vẫn chạy.

GĐ4:

Người phụ trách bảo chạy tự động hết; phiên chính chọn phương án an toàn, đơn giản. Agent làm theo như quyết định đã chốt, trừ khi người phụ trách đổi.

- **GĐ4 — Hàng chuyển màn quản trị:** từ GĐ5, `admin/layout.tsx` có một hàng chip (Khoá học · Kho học liệu · rồi Tiến độ · Người dùng ở GĐ6), chip màn đang mở sáng màu, cùng kiểu `.chips` của mockup. `/admin` vẫn chuyển tới `/admin/courses`. Không làm trang tổng quan riêng.
- **GĐ4 — Xoá bài / chương giữ xoá hẳn** (không làm xoá mềm cho bài): hộp xác nhận nói rõ mất tiến độ. Hệ quả chấp nhận: giờ học / xếp hạng (GĐ7) của người đã học bài đó giảm theo.
- **GĐ4 — Bài tập trống trong khoá đang đăng:** học viên không thấy bài tập chưa có câu hỏi (lọc ở query phòng học, mục lục, số bài, % tiến độ). Việc này làm ở GĐ10.
- **GĐ4 — Kéo xuyên chương:** không làm; chuyển chương bằng ô "Thuộc chương".
- (GĐ8: các câu đã chốt trong nhánh phase-08-heal, xem "Quyết định đã chốt" và Nhật ký GĐ8)

GĐ10 (tự chọn của agent code, chờ người phụ trách duyệt lại):

- **GĐ10 — "Ẩn bài tập chưa có câu hỏi" áp cho mọi người xem khoá ĐANG ĐĂNG, kể cả Admin** khi xem bằng màn học viên; màn soạn của Admin và khoá nháp vẫn hiện đủ. Số "đã xong" ở bảng khoá và bảng tiến độ Admin tính cùng quy tắc (không đòi người học một bài họ không thấy). Điều kiện SQL ở `server/queries/learnable.ts`, bản hàm thuần `isLearnableLesson` ở `lib/course-progress.ts` — hai bản phải giữ khớp.
- **GĐ10 — Test e2e chạy trên bản `next build` + `next start` (cổng 3300)**, không phải `next dev`: dev server cổng 3000 đang giữ khoá `.next/dev`, hai `next dev` cùng thư mục không chạy được. `next start` in cảnh báo "không hợp với `output: standalone`" nhưng chạy bình thường. `test:e2e` build lại mỗi lần (~30 giây). Thêm 3 spec ngoài 3 luồng plan: bàn phím + tên đọc được, đường 404 (mã 404), đăng xuất tắt tiếng nền, bài tập rỗng (tổng 7 file, 8 test).
- **GĐ10 — Trang chi tiết không có khung "Đang tải" cho khối chính**: `/courses/[slug]` và phòng học cần kết quả truy vấn khoá để biết có 404 hay không (phải trả mã 404 nên không đặt trong `<Suspense>`). Phòng học vẫn có khung tải cho cột giữa + ghi chú; mục lục hiện ngay.
- **GĐ10 — Xoá `components/ui/placeholder-sheet.tsx`** (trang tạm của GĐ1, không còn nơi dùng).

Rà soát logic 25/11/2026 (nhánh `audit-01-logic`): 6 lựa chọn tự chốt ở `docs/audit-261125-de-xuat.md` mục 2 — chờ duyệt.

## Quyết định đã chốt

Người phụ trách đã duyệt; agent làm theo, không mở lại.

- **23/11/2026 — Auth.js v5:** dùng `next-auth@5` (đang beta, bản đã cài `5.0.0-beta.32`) cùng `@auth/drizzle-adapter`. Không dùng v4. Viết theo tài liệu của v5 (cấu hình trong `auth.ts`, export `auth`, `signIn`, `signOut`, `handlers`), không theo ví dụ v4.
- **23/11/2026 — Tắt Cache Components:** bỏ `cacheComponents` và `partialPrefetching` khỏi `web/next.config.ts`, dùng cách render động mặc định. Không dùng `"use cache"`. Lý do: gần như mọi trang đọc phiên đăng nhập. Lưu ý: tài liệu Next 16 ghi bản lớn kế tiếp sẽ bật bắt buộc hai chế độ này — khi nâng cấp Next phải làm thêm một giai đoạn chuyển đổi.
- **23/11/2026 — `created_by` được rỗng:** `courses.created_by`, `resources.created_by` cho phép rỗng (`on delete set null`). Dữ liệu mẫu để rỗng; khoá / tài liệu Admin tạo trong app luôn ghi người tạo.
- **23/11/2026 — Admin luôn được vào:** email trong `ADMIN_EMAILS` được đăng nhập kể cả khi không thuộc `ALLOWED_EMAIL_DOMAINS` và không có lời mời.
- **23/11/2026 — Vai không tự đổi khi đăng nhập:** `ADMIN_EMAILS` chỉ xét lúc tạo người dùng lần đầu. Đổi vai về sau chỉ qua màn `/admin/users` (GĐ6). Trước GĐ6, nếu Admin đầu tiên lỡ thành học viên (ví dụ câu gán vai lỗi đúng lần đăng nhập đầu), sửa tay: `update users set role='admin' where email='…'`.
- **23/11/2026 — `last_seen_at` ghi ở GĐ6:** cập nhật cùng lúc làm `/admin/users`, tối đa một lần mỗi 10 phút cho mỗi người (không ghi ở mỗi yêu cầu).
- **23/11/2026 — Không có `loading.tsx` cấp trang:** không đặt `loading.tsx` trong `(space)` hay route con nào có `notFound()`, để trang 404 giữ đúng mã 404. Trạng thái "Đang tải" làm bằng `<Suspense>` bọc **từng khối dữ liệu** bên trong trang (khung kính + thanh mờ giữ đúng kích thước) — việc này thuộc GĐ10. Đây là ngoại lệ có chủ đích với dòng "Đang tải" trong `.claude/rules/design.md`.
- **23/11/2026 — Bài tập chỉ báo điểm:** sau khi nộp chỉ báo điểm và số câu đúng, không chỉ ra câu nào sai, để không lộ đáp án qua các lần làm lại.
- **23/11/2026 — Đăng xuất thì xoá dữ liệu không gian trong trình duyệt (GĐ8):** bấm "Đăng xuất" → cố gửi nốt thay đổi chưa lưu (chờ tối đa 2 giây), đưa store không gian về mặc định rồi xoá `dm-space` khỏi localStorage, sau đó mới đăng xuất ở máy chủ. Đồng hồ tập trung không lưu localStorage nên không có gì để xoá. Lần đăng nhập sau nạp lại từ máy chủ.

## Nhật ký

Mỗi giai đoạn xong ghi 3–6 dòng: ngày, đã làm, lệch plan, chưa kiểm.

- **GĐ0 (23/11/2026)**: git init, nhánh `phase-00-init`; app Next.js 16.4.6 trong `web/`; cài đủ thư viện, script, `.env.example`, `deploy/docker-compose.dev.yml`, `src/db/index.ts` (kết nối lười, build chạy được khi chưa có DB), `drizzle.config.ts`; chép CSS, font next/font (kèm subset vietnamese), nhạc, ảnh cảnh, `Icon`. `npm run check` + `npm run build` sạch; dev: trang nền #0b1220, h1 Fraunces, p Be Vietnam Pro, console không lỗi.
- Lệch plan: thêm `tsx` (chạy `db:seed`), `@types/node@22` (khớp Node 22, vitest 5 đòi), `vitest.config.mts`, 1 test icon, `src/db/seed.ts` tạm, trang `/` có tiêu đề + 1 dòng chữ tạm (để thấy hai font). `.gitignore` thêm `.claude/settings.local.json`.
- Chưa kiểm: kết nối PostgreSQL thật (máy không có Docker, mật khẩu của người dùng); `docker compose` chưa chạy; chưa chụp được màn hình (chỉ đo bằng computed style).
- **GĐ1 (23/11/2026)**: nhánh `phase-01-space` (từ `phase-00-init`). `data/*` 4 file, `stores/space-store.ts` (persist `dm-space`, đọc localStorage sau khi gắn React để không lệch HTML máy chủ), `timer-store.ts`, `toast-store.ts`; `lib/pomodoro.ts` (hàm thuần) + test, `lib/scene-art.ts`, `lib/music-controller.ts`, `lib/ambient-audio.ts`, `lib/drag-window.ts` (pointer events, chạy chuột lẫn cảm ứng), `lib/embed-url.ts` (mới phần YouTube) + test; `components/shell/*` đủ theo plan; `(space)/layout.tsx` + trang tạm `/`, `/courses`, `/library`, `/board`, `/heal`, `/admin`, `/rank`. `npm run check` + `npm run build` sạch.
- Đã sửa chỗ mockup làm tạm: bật nhạc nền tắt YouTube và ngược lại; tiếng nền đã lưu bật lại ở lần bấm/gõ đầu (trình duyệt chặn tự phát).
- Lệch plan / mockup: thêm `stores/toast-store.ts`, `components/ui/toast.tsx`, `components/ui/placeholder-sheet.tsx`, `components/shell/{space-shell,sticky-note,fullscreen}.tsx`; viên đồng hồ có icon cho nút Đặt lại / Ẩn (mockup để nút rỗng); bảng "Nhạc của tôi" nút thu nhỏ đổi thành dấu + khi đang thu; chuông chưa có chấm đỏ và báo "Chưa có thông báo nào"; avatar hiện icon + "Bạn" (chưa đăng nhập); đồng hồ tập trung không lưu qua lần tải lại (giống mockup).
- Kiểm trong trình duyệt (bảng Browser của app Claude, giả lập 1440×900 và 375×812): đo DOM dock / cụm trên / thanh nhạc / 4 bảng nổi khớp mockup từng px; nhạc thật không nghe được — kiểm bằng `audio.paused`, `currentTime` tăng, iframe YouTube có mặt. Kéo cảm ứng kiểm bằng PointerEvent `pointerType:'touch'` giả lập, chưa thử ngón tay thật. Toàn màn hình: bảng Browser không cho phóng (mockup cũng vậy) — chỉ kiểm được phím F / nút gọi `requestFullscreen`.
- Bảng nổi trên điện thoại không kéo được vì `shell.css` của mockup ghim `.float` bằng `!important` ở ≤760px (giữ nguyên như mockup); ghi chú dán kéo được.
- **GĐ2 (23/11/2026) — XONG PHẦN CODE, CHƯA KIỂM VỚI CƠ SỞ DỮ LIỆU**: nhánh `phase-02-auth` (từ `phase-01-space`). Schema 23 bảng chia 6 file + migration `drizzle/0000_*.sql`; `lib/auth.ts` (Auth.js v5, Google, adapter Drizzle, phiên trong DB, `requireUser` / `requireAdmin`), `lib/access-rules.ts` (quy tắc ai được vào, hàm thuần) + test, `src/proxy.ts`, `/login`, `server/actions/auth.ts`, `components/shell/user-menu.tsx`, `admin/layout.tsx`, `lib/dates.ts` + test, `db/seed.ts` + `db/seed-data.ts`. `npm run check` (48 test) + `npm run build` sạch.
- Lệch plan: `middleware.ts` → `src/proxy.ts` (Next 16 đổi tên); proxy đọc phiên trong DB ở mỗi yêu cầu (để người bị khoá không bị chuyển vòng giữa `/` và `/login`); thêm `?error=blocked`; `created_by` của `courses` / `resources` cho rỗng; email trong `ADMIN_EMAILS` luôn được vào; dock ẩn nút Quản trị với học viên; link mẫu dùng 4 link công khai (YouTube + Slides + Docs + Sheets) thay vì 2; `db/index.ts` mở lại kết nối khi `DATABASE_URL` đổi lúc dev. Xem "Câu hỏi mở".
- Đã kiểm (không cần DB): chưa đăng nhập vào `/courses`, `/admin`, POST `/board` → 307 về `/login`; màn `/login` khớp khung mockup (400px, nút 330×43) ở 928px, ba trạng thái (thường / chưa được mời / bị khoá) hiện đúng chữ; console không lỗi mới.
- **Chưa kiểm** (chờ `web/.env.local` có `DATABASE_URL`, `AUTH_SECRET`, khoá Google): `db:migrate`, `db:seed` hai lần, đăng nhập Google thật, email bị từ chối không sinh dòng `users`, vai Admin, học viên vào `/admin` ra 404, `blocked` bị đưa về `/login`, bảng tài khoản dưới avatar, màn đăng nhập ở 375px / 1440px (khung Browser đang ẩn nên không chụp được).
- **GĐ2 — chạy cơ sở dữ liệu (23/11/2026, phiên chính)**: tạo PostgreSQL 16 riêng cho dự án trong `.pgdata/` (cổng 5434, chỉ nghe localhost, mật khẩu ngẫu nhiên lưu trong `web/.env.local`) thay vì dùng server 5432 của máy. `db:migrate` đạt; `db:seed` 2 lần đạt (lần 2 thêm 0). Kiểm quyền bằng phiên thử tạo thẳng trong DB: chưa đăng nhập → `/login`; học viên `/courses` 200, `/admin` 404; admin `/admin` 200; đã đăng nhập vào `/login` → `/`; học viên bị khoá → `/login?error=blocked`. Dữ liệu thử đã xoá (users 0, sessions 0).
- Chưa kiểm: đăng nhập Google thật (chưa có `AUTH_GOOGLE_ID/SECRET`), email ngoài danh sách bị từ chối, gán vai Admin từ `ADMIN_EMAILS`, bảng menu avatar trên giao diện.
- **GĐ2 — đăng nhập Google thật (23/11/2026)**: khoá OAuth tạo trong dự án Google Cloud `dearmine-academy` (tài khoản admin@example.com), màn đồng ý External – Testing, người thử: dev@example.com. Người dùng đăng nhập thành công; DB có 1 `users` (dev@example.com, `role=admin`, `active`), 1 `accounts` google, 1 phiên còn hạn. **GĐ2 xong.**
- Chưa kiểm bằng tay: email ngoài danh sách bị từ chối bằng Google thật (Google chặn trước ở chế độ Testing; logic app đã có test), menu avatar trên điện thoại. Thêm người dùng thật về sau: thêm email vào danh sách người thử trong Google Cloud, hoặc chuyển ứng dụng sang Production.
- **GĐ3 (23/11/2026)**: nhánh `phase-03-courses` (từ `phase-02-auth`). `lib/embed-url.ts` thêm `toEmbed` (YouTube, Slides, Docs, Sheets, Drive; `openUrl` dựng lại từ ID) + 40 ca test; `lib/course-progress.ts` (%, bài học tiếp, chấm quiz, nhãn Mới, giờ, tìm không dấu) + test; `lib/validation/learn.ts`; `server/queries/courses.ts`, `server/queries/learn.ts`; `server/actions/learn.ts` (`completeLesson`, `submitQuiz`, `saveLessonNote`); `/courses`, `/courses/[slug]`, `/learn/[slug]/[lessonId]` + `components/courses/*`, `components/learn/*`, `components/ui/{course-cover,progress-bar,status-sheet}.tsx`; `(space)/not-found.tsx`, `(space)/error.tsx`, `app/not-found.tsx`, `app/global-error.tsx`; `lib/fonts.ts` (font dùng chung cho layout gốc và global-error). `npm run check` (105 test) + `npm run build` sạch.
- Lệch plan: thêm `(space)/error.tsx` (lỗi trong lớp không gian, có "Thử lại"); không có `loading.tsx` (xem "Câu hỏi mở"); bài tập chưa đạt thì nút "Xong bài" khoá và `completeLesson` từ chối ở máy chủ; ← → chuyển bài (mockup dùng để lật slide giả); tìm khoá không cần gõ dấu; khung nhúng không tải xong sau 15 giây → lớp phủ hướng dẫn (không gỡ khung). CSS thêm cuối `screens.css` (ghi ở `design-guidelines.md`).
- Đã kiểm (phiên thử tạo trong DB, email `@test.invalid`, trình duyệt ở `phase3.localhost` / `phaseb.localhost` để không đụng cookie của tài khoản thật): học 2 bài → thoát → "Học tiếp" đúng bài 3, 29%; bấm lại bài đã xong không đổi `completed_at`; quiz sai hết → "Chưa đạt, 0%", bài chưa xong; làm đúng → đạt 100%, lần sai sau vẫn giữ 100%; phản hồi action và HTML trang không có đáp án; ghi chú còn sau tải lại, lưu ngay khi rời bài, người khác không thấy; `lessonId` khoá khác / sai dạng, khoá lạ, khoá nháp với học viên → 404 (Admin xem được nháp); gọi thẳng action với bài nháp, bài tập chưa đạt, ghi chú > 20 000 ký tự, không có phiên → bị từ chối; nhãn "Bắt buộc" hiện đúng người được giao; 404 / lỗi trong và ngoài lớp không gian (tạm tạo trang ném lỗi rồi xoá). Đo DOM so mockup ở 1440 và 375: khớp từng px trừ chỗ chữ khác. Dữ liệu thử đã xoá hết (còn 1 người dùng thật).
- Chưa kiểm bằng mắt: khung Browser bị ẩn nên không chụp được màn hình; nội dung Google / YouTube **không tải được trong khung Browser lúc ẩn** (khung lazy không vẽ) — đã kiểm `src` đúng link nhúng, không có header CSP nào của app chặn (chưa có CSP tới GĐ9), và link nhúng trả 200 không kèm `X-Frame-Options` khi gọi bằng curl. Lớp phủ 15 giây đã thấy hiện đúng. Cần người dùng mở thử một bài video / slide / doc trên máy thật.
- **GĐ3 — phiên chính kiểm lại (23/11/2026)**: `npm run check` sạch (105 test); dữ liệu thử đã xoá (1 người dùng, 0 tiến độ, 0 ghi chú, 0 giao khoá). Mở bằng Chrome đã đăng nhập tài khoản Admin: YouTube, Google Slides, Google Sheets, Google Docs đều hiện nội dung thật trong khung nhúng; thư viện khoá hiện đủ 8 khoá. Không bấm "Xong bài" (không đổi tiến độ tài khoản thật). **GĐ3 xong.**
- **GĐ4 (23/11/2026)**: nhánh `phase-04-admin-courses` (từ `phase-03-courses`). `lib/slug.ts`, `lib/lesson-source.ts` (link ↔ loại bài, file Drive phải chọn video / slide / tài liệu), `lib/course-order.ts` (đánh số lại cả khoá, từ chối thứ tự thiếu / thừa / lặp), `lib/validation/admin-courses.ts` + 23 test; `server/queries/admin-courses.ts`; action `admin-courses.ts`, `admin-lessons.ts`, `admin-quiz.ts`, `admin-categories.ts` (+ `admin-helpers.ts`); `/admin` → `/admin/courses`; `/admin/courses`, `/admin/courses/[id]`; `components/admin/*` (kéo thả dnd-kit có tay nắm + bàn phím, `useOptimistic`). CSS thêm cuối `screens.css`. Không đổi schema. `npm run check` sạch (128 test).
- Lệch plan / thêm: chặn đăng khoá có bài tập chưa có câu hỏi, chặn xoá câu cuối khi khoá đang đăng; chuyển bài sang chương khác bằng ô trong form (không kéo xuyên chương); "Tạo khoá" sinh nháp có sẵn "Chương 1". Xem "Câu hỏi mở". Bug tự bắt khi thử: truy vấn con trong câu một bảng bị Drizzle bỏ tên bảng (đếm khoá theo chủ đề ra 0, mọi bài tập bị coi là rỗng) → đổi sang nối bảng.
- Đã kiểm (người dùng thử `@test.invalid`, phiên tạo trong DB, trình duyệt ở `phase4.localhost` / `phase4b.localhost`): tạo khoá → sửa tên / chủ đề / mô tả, slug đi theo tên, slug trùng khoá mẫu → `-2`, để trống → sinh lại; 2 chương 4 bài (YouTube, Slides, Docs, bài tập 2 câu); link lạ → lỗi tiếng Việt, nút lưu khoá; link file Drive → bắt chọn loại; đăng khi chưa có bài / bài tập rỗng → bị chặn; đăng → học viên thấy nhãn "Mới", học hết 4 bài, bài tập đạt 100%, HTML không có đáp án; bảng quản trị hiện "1 người" đã xong; kéo bài bằng bàn phím → DB đổi `sort`, phòng học đi theo; đổi chỗ chương (gọi action) → phòng học đi theo; thứ tự sai / có bài lạ → từ chối; chuyển bài sang chương khác; đổi tên chương; thêm rồi xoá bài, chương; sửa / xoá câu hỏi, chặn xoá câu cuối khi đang đăng; gỡ → học viên 404, đăng lại giữ `published_at`; xoá mềm → mất khỏi bảng, học viên và Admin đều 404; chủ đề: thêm, trùng tên bị chặn (ô trả về tên cũ), đổi tên, sắp xếp (gọi action, thư viện đổi thứ tự lọc, đã trả lại như cũ), xoá; xoá chủ đề còn khoá bị chặn ở máy chủ; học viên gọi thẳng `unpublishCourse`, `createCategory` → lỗi 404, không ghi gì; học viên vào `/admin/*` → 404. 375px: không tràn ngang. Console không lỗi (chỉ cảnh báo cũ `allowfullscreen` của khung nhúng GĐ3). Dữ liệu thử đã xoá; 8 khoá mẫu + 6 chủ đề giống hệt trước khi thử (so dấu vân tay); còn 1 người dùng thật.
- **Chưa kiểm**: kéo bằng chuột / cảm ứng thật — khung Browser bị ẩn nên trang không vẽ (`requestAnimationFrame` đứng), dnd-kit không chạy được; kéo bằng bàn phím đã chạy được lúc khung còn vẽ. Chưa so bằng mắt với mockup (không chụp được màn hình khi khung ẩn). Cần người dùng mở `/admin/courses/<khoá>` trên máy thật, kéo thử một bài và một chương bằng chuột.
- **GĐ5 (23/11/2026)**: nhánh `phase-05-library` (từ `phase-04-admin-courses`). `lib/resource-source.ts` (link ↔ loại tài liệu, cùng khuôn `lesson-source.ts`; file Drive chọn PDF / Slide / Video) + 22 test (tổng 148); `lib/validation/library.ts`; `server/queries/library.ts`; action `togglePin` (`server/actions/library.ts`) và `admin-library.ts` (tài liệu: lưu, xoá mềm; thư mục: thêm, đổi tên, sắp xếp, xoá); `/library` (`components/library/*`: duyệt + lọc + ghim, thẻ xem trước, bảng phủ "Mở xem" vẽ bằng portal), `/admin/library` (`components/admin/{admin-resource-list,resource-form,folder-manager}.tsx`), hàng chip chuyển màn trong `admin/layout.tsx` (`admin-nav.tsx`, bọc `.admin-shell`). CSS thêm cuối `screens.css`. Không đổi schema. `npm run check` sạch.
- Lệch plan / mockup: xem "Câu hỏi mở" (chip "Slide", thứ tự danh sách, tài liệu không thư mục, chưa có "Thêm vào việc cần học", tách `NameListManager` từ `CategoryManager` của GĐ4). Nút ghim là nút riêng (mockup lồng nút trong nút).
- Đã kiểm (người dùng thử `@test.invalid`, phiên tạo trong DB, trình duyệt ở `phase5.localhost` / `phase5b` / `phase5c`): ghim 2 tài liệu → lên đầu, tải lại còn; học viên khác không thấy ghim; lọc thư mục × loại ra đúng, thư mục rỗng và lọc ra rỗng hiện câu rỗng; "Mở xem" mở khung nhúng 16:9 (YouTube), Esc đóng; học viên không thấy "Đăng học liệu", `/admin/library` → 404; Admin: link sai bị chặn ở form và ở máy chủ, file Drive bắt chọn loại, thêm / sửa (đổi loại, đổi thư mục) / xoá mềm tài liệu, tài liệu mới hiện ở kho của học viên rồi biến khi xoá; thư mục: thêm, trùng tên bị chặn, đổi tên, kéo bàn phím đổi thứ tự (đã trả lại), xoá khi rỗng, nút xoá mờ khi còn tài liệu, máy chủ chặn xoá thư mục còn tài liệu; học viên / không phiên gọi thẳng 6 action quản trị → lỗi 404 / về `/login`, DB không đổi; `togglePin` với id lạ, sai dạng, tài liệu đã xoá mềm → báo lỗi, ghim chỉ ghi dòng của người gọi. 375px: không tràn ngang, form và bảng phủ vừa khung. Chip quản trị sáng đúng màn. Dữ liệu thử đã xoá: 14 tài liệu + 5 thư mục mẫu giống hệt trước khi thử (so dấu vân tay cả nội dung lẫn `updated_at`), 0 ghim, còn 1 người dùng thật.
- **Chưa kiểm**: kéo thư mục bằng chuột / cảm ứng thật (chỉ thử bằng bàn phím, như GĐ4); so từng px với mockup ở 1440 / 375 chỉ bằng ảnh chụp thường và đo DOM (khung Browser chập chờn khi bị tab khác lấn); khung nhúng Google Drive thật (link thử là ID giả nên chỉ kiểm `src`, YouTube thì thấy khung); Esc khi có bảng nổi đang mở cùng bảng phủ.
- **GĐ6 (23/11/2026)**: nhánh `phase-06-assign` (từ `phase-05-library`). Hàm thuần + test: `lib/task-board.ts` (thứ tự kéo thả, cột theo tiến độ, nhãn hạn), `lib/assignment-rules.ts` (ai được giao, hạn gần nhất, 24 giờ nhắc, chữ thông báo, link trong app), `lib/user-admin-rules.ts` (tự hạ vai / tự khoá / Admin cuối, nhịp 10 phút của `last_seen_at`), `lib/pagination.ts`, `lib/css-zoom.ts`, thêm hàm ngày giờ vào `lib/dates.ts`; `lib/validation/{work,assignments,users}.ts`. Máy chủ: `server/actions/assignment-helpers.ts` (tạo việc + thông báo, bù việc cho một người, tính lại hạn), `task-helpers.ts`, action `admin-assignments.ts` (`assignCourse`, `remindLearners`), `tasks.ts` (`createTask`, `renameTask`, `moveTask`, `deleteTask`, `addResourceTask`), `notifications.ts`, `admin-users.ts`, `admin-departments.ts`; query `work.ts`, `admin-progress.ts`, `admin-users.ts`; `lib/auth-events.ts` (sự kiện tạo người dùng + `last_seen_at`). Giao diện: `/board` (`components/board/*`), chuông (`components/shell/notification-bell.tsx`), khối "Giao khoá" trong `/admin/courses/[id]`, `/admin/progress`, `/admin/users`, nút "Thêm vào việc cần học", chip Tiến độ + Người dùng, `components/ui/pager.tsx`, `styles/work.css`. Không đổi schema. `npm run check` sạch (205 test), `npm run build` sạch.
- Lệch plan / thêm: xem 13 dòng GĐ6 ở "Câu hỏi mở" (chưa có huỷ giao; một người một khoá một việc; giao lại = cập nhật hạn + bù người thiếu; bù việc khi đổi phòng ban / mở khoá; chỉ giao khoá đã đăng; việc được giao không xoá được; chuông hiện trên điện thoại; sửa lỗi zoom của danh sách kéo thả GĐ4…). `completeLesson` / `submitQuiz` giờ ghi tiến độ và chuyển cột việc trong một giao dịch. Sau khi thêm route mới phải chạy `npx next typegen` (hoặc `npm run build`) thì `npm run check` mới nhận `PageProps` của route đó.
- Đã kiểm trên cơ sở dữ liệu thật bằng người dùng thử `@test.invalid` (phiên tạo thẳng trong DB, trình duyệt ở `phase6.localhost` / `phase6a` / `phase6b`, phòng ban thử "P6 Thử A/B"): giao một khoá cho một phòng ban hạn 3 ngày → 2 người phòng đó có chuông +1, thẻ mới kèm hạn, nhãn "Bắt buộc"; người phòng khác và tài khoản thật không có gì; giao lại → không sinh trùng, đổi hạn thì thẻ chưa xong đổi theo; học xong bài đầu → "Đang học", xong cả khoá (qua bài tập) → "Đã xong"; bảng việc: thêm, đổi tên tại chỗ, xoá, kéo đổi cột và đổi thứ tự, tải lại vẫn giữ; "Thêm vào việc cần học" (bấm lần hai bị báo đã có); chuông: mở, bấm một dòng → tới trang khoá + đã đọc, "Đánh dấu đã đọc hết", Esc đóng; `/admin/progress`: bảng %, lọc phòng ban, "Nhắc" lần một gửi cho 1 người chưa xong, lần hai bị chặn kèm giờ được nhắc lại; `/admin/users`: mời email viết hoa → lưu chữ thường kèm phòng ban, mời trùng bị chặn, đổi phòng ban → người đó nhận việc của phòng mới, khoá → lần tải trang kế về `/login?error=blocked`, mở khoá → vào lại, tự hạ vai / tự khoá → bị chặn kèm lời giải thích và ô chọn trở về như cũ, nâng rồi hạ vai người khác, xoá lời mời (hộp hỏi lại nói rõ hệ quả), không tự xoá lời mời của mình; phòng ban: thêm, trùng tên, đổi tên, xoá, chặn xoá khi còn người; `last_seen_at` ghi một lần, tải thêm 6 trang không đổi, quá 10 phút mới ghi lại, `updated_at` không đổi. Gọi thẳng action: học viên gọi 8 action quản trị → lỗi 404, không phiên → về `/login`, cơ sở dữ liệu không đổi; người khác sửa / kéo / xoá việc, mở thông báo không phải của mình → bị từ chối; dữ liệu sai (cột lạ, vị trí âm, id sai dạng, tên rỗng / quá dài, hạn đã qua / ngày không có thật, khoá nháp, phòng ban / người không tồn tại, email sai dạng) → từ chối bằng câu tiếng Việt. 375px: bảng việc, người dùng, tiến độ, khối giao khoá không tràn ngang; cụm trên vẫn vừa khi có chuông. So khung mockup ở 1440px bằng đo DOM: khung, cột, thẻ khớp từng px.
- Đã kiểm trên **cơ sở dữ liệu nháp riêng** (`academy_p6test`, tạo rồi xoá trong cùng buổi; bản build chạy tạm ở cổng 3055, đã tắt) để không đụng tài khoản thật: giao **cả công ty** (mọi người đang hoạt động nhận việc, người bị khoá thì không, mở khoá được bù); giao chồng phòng ban lên cả công ty → vẫn một việc, hạn gần nhất; hai lần giao cùng lúc → một lần giao, không việc trùng; cố ý làm hỏng bước ghi thông báo → không còn lại lần giao hay việc nào (một giao dịch); cột ban đầu theo tiến độ đã có (học dở → "Đang học", đã xong → "Đã xong"); nhắc cả công ty chỉ tới người chưa xong, mốc 24 giờ đúng từng phút; hai Admin hạ vai / khoá nhau cùng lúc → luôn còn một Admin, yêu cầu thứ hai nhận câu "Admin cuối cùng". **Người mới đăng nhập lần đầu** (không đăng nhập Google được): chèn một dòng `users` như adapter làm rồi gọi thẳng hàm `onUserCreated` của sự kiện `createUser` — đúng phòng ban từ lời mời, vai Admin theo `ADMIN_EMAILS`, có việc + thông báo của khoá giao cả công ty và giao phòng ban, gọi lại lần hai không sinh trùng.
- Dữ liệu thử đã xoá hết: 8 khoá, chương, bài, câu hỏi, 6 chủ đề, 5 thư mục, 14 tài liệu, 5 phòng ban mẫu và dòng tài khoản thật giống hệt trước khi thử (so dấu vân tay); 0 việc, 0 thông báo, 0 lần giao, 0 lời mời; còn 1 người dùng thật. Chưa lần nào giao "cả công ty" trên dữ liệu thật. Riêng `last_seen_at` của tài khoản thật đã có giá trị: tính năng mới ghi khi trình duyệt của người đó tải trang trong lúc dev server chạy code mới.
- **Chưa kiểm**: đăng nhập Google thật của một email được mời (chỉ gọi thẳng hàm sự kiện); kéo bằng chuột / ngón tay thật — khung Browser bị ẩn nên không bấm, không chụp được, đã thử bằng sự kiện chuột, cảm ứng (giữ rồi kéo, vuốt nhanh không kéo) và bàn phím do mã tạo ra, kể cả ở bố cục xếp dọc 375px và màn 1600px có zoom; chưa so bằng mắt với mockup (chỉ đo DOM); chưa thử trên Safari / Firefox.
- **GĐ6 — sửa sau soát (23/11/2026)**: (1) bỏ `-webkit-backdrop-filter` tự viết ở `.glass` / `.sticky` (bản build gộp còn mỗi dòng có tiền tố nên Chromium mất blur; giờ trình biên dịch CSS tự thêm tiền tố, cả 8 rule kính trong `.next/static/chunks/*.css` có `backdrop-filter` không tiền tố); (2) deadlock "mở khoá người" ↔ "giao khoá": khoá dòng Admin / người / khoá học bằng `FOR NO KEY UPDATE` (không chặn khoá ngoại chèn vào), bù việc khoá dòng việc theo thứ tự id như `moveTask` — DB nháp `academy_p6test` (tạo rồi xoá): dựng đúng thứ tự khoá thì `FOR UPDATE` ra `deadlock detected`, `NO KEY UPDATE` thì không; 6×40 vòng song song khoá / mở khoá + giao cả công ty + đổi phòng + nhắc + kéo thẻ: 0 lỗi; 40 vòng hai Admin hạ / khoá nhau: luôn còn đúng 1 Admin; (3) `/admin/users` email và "lần cuối vào" mỗi thứ một dòng, không cắt ở 1440 / 375; (4) `/admin/progress` dưới 760px tên một hàng (257px ở 375), thanh + hạn hàng dưới. Dữ liệu thử `@test.invalid` còn sót ở DB thật đã dọn (dữ liệu thật không đổi, so dấu vân tay).
- **GĐ7 (23/11/2026)**: nhánh `phase-07-home-rank` (từ `phase-06-assign`). Hàm thuần + test: `lib/streak.ts` (`activeDays`, `countStreak`, `longestStreak`), `lib/stats-rules.ts` (lời chào, 7 ngày, cộng phút theo ngày VN, chiều cao cột không chia 0, sắp xếp + top 10 + dòng "Bạn", huy hiệu, lời nhắn), thêm `vnHour`, `weekdayShort`, `vnLongDay`, `dayOfMonth`, `monthOf` vào `lib/dates.ts` — 29 test mới (tổng 234). Máy chủ: `server/queries/stats.ts` (ngày có học, chuỗi, khoá đã xong theo người, điểm bài tập TB, số liệu của tôi, vòng tuần), `server/queries/leaderboard.ts` (bảng tháng), `server/queries/home.ts` (học tiếp, việc hôm nay, số phiên tập trung hôm nay), action `logFocusSession` (`server/actions/stats.ts`, `lib/validation/stats.ts`). Giao diện: `/` (`components/home/*`), `/rank` (`components/rank/*`), chuỗi ngày thật ở cụm trên (layout tính, truyền qua `SpaceShell` → `TopBar`), viên đồng hồ gọi `logFocusSession` khi hết phiên tập trung; `completeLesson` / `submitQuiz` vẽ lại layout. CSS thêm cuối `screens.css`. Không đổi schema. `npm run check` + `npm run build` sạch.
- Lệch plan / tự chọn: xem 6 dòng GĐ7 ở "Câu hỏi mở" (ai có hạng, "Bền bỉ" theo chuỗi dài nhất, vòng tuần sáng theo ngày có học, cách chọn "Học tiếp", chặn ghi phiên tập trung dày hơn 20 phút, vẽ lại layout). Plan ghi bảng xếp hạng nằm trong `stats.ts`; tách ra `leaderboard.ts` cho file dưới 200 dòng.
- Đã kiểm (người thử `p7-*@test.invalid`, phiên tạo trong DB, trình duyệt ở `phase7` / `phase7me` / `phase7o2.localhost`): tài khoản mới → trang chủ gợi ý khoá mới nhất, "Việc hôm nay" rỗng, `/rank` câu rỗng + 0 giờ, 6 cột tối thiểu, "—" điểm, không lỗi console; bấm "Xong bài" 3 bài 22 + 18 + 20 phút trên giao diện → `/rank` "Hôm nay 1 giờ", tháng 0,3 → 1,3 giờ, lên hạng 1; chuỗi ở cụm trên đổi 0 → 1 ngay khi bấm (không tải lại); 3 ngày liên tiếp (bằng phiên tập trung, rồi bằng ngày xong bài sửa trong DB) → 3, xoá ngày giữa → 1, vòng tuần sáng đúng ngày; người bị khoá có 122 phút không lên bảng; 11 người có giờ → top 10 + ⋯ + dòng "Bạn" hạng 12; khoá được giao → ô "Khoá được giao cho bạn"; việc hôm nay: chỉ hôm nay + quá hạn (hồng), bỏ việc đã xong / tương lai / không hạn, tối đa 3; huy hiệu Khởi đầu + điểm TB 80% đúng; "Tĩnh tâm" chỉ tính vòng thở của chính mình (người khác 50 vòng không ảnh hưởng). Đồng hồ thật (tăng tốc nhịp trong trình duyệt): hết phiên → 1 dòng `focus_sessions` 25 phút, chuỗi 0 → 1 và "Đã xong 1 phiên hôm nay" đổi ngay, đồng hồ sang 05:00 nghỉ. Gọi thẳng `logFocusSession`: lần hai trong 20 phút → không ghi; `kind` lạ → từ chối; `minutes` gửi kèm bị bỏ qua; không phiên → về `/login`. Đo DOM so mockup ở 1440 và 375: khung `.home` và `.rankv` khớp từng px (trừ chỗ chữ khác); 375px không tràn ngang.
- Dữ liệu thử đã xoá (14 người thử, tiến độ, phiên tập trung, việc, vòng thở xoá theo); khoá, bài, tài liệu, phòng ban và tài khoản thật giống hệt trước khi thử (so dấu vân tay), tài khoản thật không có tiến độ / việc nào.
- **Chưa kiểm**: so bằng mắt (khung Browser bị ẩn nên không chụp được ảnh mockup; app chụp được một lần ở 1440px, trông khớp); đồng hồ chạy đủ 25 phút thật (chỉ thử bằng cách tăng tốc nhịp); qua nửa đêm khi đang mở trang (chỉ có test hàm thuần).
- **GĐ8 (23/11/2026)**: nhánh `phase-08-heal` (từ `phase-03-courses`), làm song song khi GĐ4–7 chưa xong (người dùng đồng ý). `/heal` thật: `components/heal/{breath-tile,message-jar,healing-journal}.tsx`, `data/healing.ts`; `server/queries/healing.ts` + `server/actions/healing.ts` (hàm không nhận user id, tự lấy người của phiên); đồng bộ không gian: `lib/space-sync.ts` (quy tắc bản mới hơn thắng, có test), `server/queries/space.ts`, `server/actions/space.ts`, `components/shell/use-space-sync.ts`, store `dm-space` lên bản 2 (`ownerId`, `sync`); `lib/safe-error.ts` (log lỗi không kèm dữ liệu riêng tư). Không đổi schema, **không có migration mới**. Không thêm CSS. `npm run check` (124 test) + `npm run build` sạch.
- Lệch plan / tự chọn: "Đã thở N vòng" = tổng mọi ngày (như mockup); `saveHealingLog` từ chối khi form mở từ hôm trước; ghi chú dán lưu bằng cách thay cả danh sách; localStorage của tài khoản khác bị bỏ khi đăng nhập (không đẩy sang tài khoản mới); `updateSticky` không đánh dấu "chưa lưu" khi không có gì đổi; chữ gợi ý ghi chú dán đổi (ghi ở `design-guidelines.md`). Câu hỏi mở: đăng xuất có xoá localStorage không.
- Đã kiểm (dev cổng 3008, 2 người dùng thử `@test.invalid` + phiên tạo thẳng trong DB, Chrome không giao diện qua puppeteer, đã xoá sau khi thử): chọn "Ổn" + 3 điều → tải lại còn, DB 1 dòng hôm nay; dời bản ghi về hôm qua → form trống; thở 20 giây → 1 vòng, DB `breath_rounds = 1`, tải lại còn 1; trình duyệt A đổi cảnh "Rừng sương" + 2 ghi chú → trình duyệt B (localStorage trống) cùng tài khoản thấy đúng cảnh + 2 ghi chú; B sửa ghi chú, B đổi cảnh → A tải lại thấy bản của B; trình duyệt A đổi sang người thứ hai → không thấy ghi chú của người đầu, DB người thứ hai không có gì; localStorage bản 1: máy chủ trống → đẩy lên, máy chủ có → máy chủ thắng. `/heal` đo DOM khớp mockup từng px ở 1440 và 375. Console chỉ có `favicon.ico` 404 (có từ trước). Tìm `healingLogs`: chỉ schema, `server/queries/healing.ts`, `server/actions/healing.ts`.
- Chưa kiểm: gọi `saveHealingLog` sau nửa đêm với form của hôm trước (không đổi được giờ máy chủ; logic một dòng so ngày); hai máy cùng sửa khi mất mạng; trên điện thoại thật. Rà "không trang Admin nào chạm `healing_logs`" mới đúng cho nhánh này — các trang Admin của GĐ4/6/7 làm sau phải giữ luật đó.
- **GĐ8 — sửa sau lượt soát vòng 1 (23/11/2026)**: (1) tab cũ sau khi đổi tài khoản đẩy dữ liệu người trước sang người sau → mọi action lưu của `/heal` và không gian nhận kèm `ownerId`, khác người của phiên thì từ chối, trình duyệt tải lại; (2) tab mở sẵn thay cả danh sách ghi chú làm mất tờ tạo ở máy khác → gửi kèm `baseAt`, máy chủ khoá dòng `users` của người đó, bản hiện tại khác `baseAt` thì không ghi và trả bản máy chủ (áp cho cả cài đặt); (3) ô ghi chú dán có `maxLength` 20 000, lưu lỗi báo một thông báo nổi. Thêm test `isBaseCurrent`, `notesVersion`, `metaAfterSave`, trường bắt buộc (131 test). Tái hiện lại bằng Chrome không giao diện: cả 3 ca đã hết (người sau không nhận dòng nào; tờ của máy Y còn, tab X lấy bản mới + thông báo; mất mạng → 1 thông báo, có mạng lại → lưu được); chạy lại các kiểm tra cũ vẫn đạt. Vẫn không có migration.
- **GĐ8 — 3 việc chốt sau soát vòng 2 (23/11/2026)**: (1) đăng xuất gửi nốt thay đổi chưa lưu rồi xoá dữ liệu không gian khỏi localStorage (`flushAndClearSpace` trong `use-space-sync.ts`, gọi từ `user-menu.tsx`) — kiểm: gõ ghi chú rồi đăng xuất ngay → DB có đủ chữ vừa gõ, về `/login`, `dm-space` chỉ còn giá trị mặc định (màn đăng nhập đọc lại store nên ghi lại bản mặc định, không còn ghi chú / link / chủ); (2) `next.config.ts` thêm `logging.serverFunctions: false` (theo tài liệu Next 16) — kiểm: `next dev` và `next start` lưu chữ biết ơn, terminal không còn dòng `ƒ saveHealingLog(…)` nào; **GĐ9 sửa `next.config.ts` để thêm header thì giữ khối `logging` này**; (3) `/heal` đặt key theo `ownerId` + ngày cho form và theo `ownerId` cho ô thở. `npm run check` sạch (131 test), `next build` sạch. Dữ liệu thử đã xoá.
- **GĐ9 (23/11/2026, chạy song song từ `phase-03-courses`, worktree riêng)**: `web/next.config.ts` (standalone, header bảo mật qua `web/security-headers.ts` + test), `web/Dockerfile` 3 tầng chạy user `node`, `web/scripts/migrate.mjs` (migration lúc khởi động bằng `drizzle-orm` migrator, lỗi thì không bật server), `deploy/` (docker-compose, Caddyfile, backup.sh, .env.example, .gitignore, .gitattributes). Kiểm không cần Docker: bản standalone chạy thật ở cổng 3100 (header, phân quyền, nhúng YouTube/Slides không bị CSP chặn, nhạc 206), migrate trên DB tạm, backup.sh với docker giả, pg_dump/pg_restore thật trên DB tạm. Lượt soát (Fable): ĐẠT.
- Lệch plan: CSP dùng `'unsafe-inline'` (không nonce), thêm `form-action`/`object-src`/`base-uri`/`X-Frame-Options`; dịch vụ `seed` theo profile; tên file sao lưu có giờ-phút-giây; chép media xong phải `docker compose restart web`. Phiên chính thêm vào Caddyfile: HSTS 6 tháng, `/media/*` cache 7 ngày (chưa chạy thử Caddy).
- Chưa kiểm: `docker compose up --build` (máy không có Docker), HTTPS thật, mọi mục "Kiểm tra sau khi triển khai" trên VPS.
- **GĐ10 (23/11/2026)**: nhánh `phase-10-final` (từ `integrate-08-09`). (1) `stats.ts` bỏ `totalBreathRounds`, gọi `getMyBreathRoundsTotal()` → `healingLogs` chỉ còn ở schema, `queries/healing.ts`, `actions/healing.ts`; (2) `flushAndClearSpace` gọi `silenceAllAmbient()` (`lib/ambient-audio.ts`) ngay đầu — mọi tiếng nền về 0 trước khi xoá store; (3) `/admin/users` ở 375px ô phòng ban rộng theo chữ (thực ra chữ là "Chưa xếp phòng", không bị cắt nữa); (4) bài tập chưa có câu hỏi trong khoá đang đăng bị ẩn ở mục lục, số bài, %, "Học tiếp", `completeLesson`/`submitQuiz`, tiến độ Admin, giao khoá, xếp hạng khoá xong + test `tests/learnable-lesson.test.ts`; (5) "Đang tải" bằng `<Suspense>` cho từng khối dữ liệu ở trang chủ, `/courses`, `/library`, `/board`, `/rank`, `/heal`, bốn trang `/admin/*`, `/admin/courses/[id]`, phòng học (`components/ui/skeletons.tsx`), không có `loading.tsx`; (6) Playwright: `@playwright/test` (devDependency) + Chromium, `web/playwright.config.ts`, `web/e2e/`, script `npm run test:e2e`; (7) `README.md` + `docs/codebase-summary.md` viết lại.
- GĐ10 — lỗi tự bắt: truy vấn con đếm câu hỏi viết bằng cột Drizzle trong truy vấn một bảng bị bỏ tên bảng nên so nhầm `quiz_questions.id` (mọi bài tập bị coi là rỗng) — spec `hidden-empty-quiz` bắt được; đổi sang tên bảng viết thẳng (giống lỗi đã gặp ở GĐ4).
- GĐ10 — đã kiểm: `npm run check` sạch (278 test); `npm run test:e2e` xanh (8 test, 7 file, cơ sở dữ liệu tạm `academy_e2e` tạo và xoá mỗi lần, `academy` thật không đụng); 404 trả đúng mã 404 (học viên vào `/admin/*`, khoá / bài lạ, uuid sai, đường lạ; Admin vào khoá lạ), chưa đăng nhập → 307 `/login`; khung "Đang tải" thấy được thật (khoá bảng để câu truy vấn đứng chờ: `/courses`, `/board`, `/library`, `/admin/users` ở 1440 và 375, có `aria-busy`); bàn phím đi hết luồng học (Tab → thẻ khoá → Enter → Bắt đầu học → ← → → Tập trung / Esc → Xong bài), có viền focus; mọi nút / link / ô nhập ở 8 màn học viên + 5 màn Admin có tên đọc được (kiểm bằng mã); đăng xuất tắt tiếng nền (có spec).
- GĐ10 — so mockup bằng **ảnh chụp** (Chromium không giao diện, ghép mockup | app, dữ liệu thử trong cơ sở dữ liệu tạm): 1440px — Không gian, Khoá học, Chi tiết khoá, Phòng học, Kho học liệu, Bảng việc, Xếp hạng, Tịnh tâm, Đăng nhập, Quản trị khoá; 375px — Không gian, Khoá học, Phòng học, Kho học liệu, Bảng việc, Xếp hạng, Người dùng, Tiến độ. Khớp bố cục, khoảng cách, màu, chữ; chỉ khác chỗ đã chốt (dock học viên không có nút Quản trị, vòng 7 ngày trượt theo hôm nay, màn Admin nhiều hơn mockup). Các màn còn lại (Chi tiết khoá 375, Tịnh tâm 375, Đăng nhập 375, Soạn khoá, Kho học liệu Admin ở cả hai cỡ) **chỉ đo DOM** (không tràn ngang: `scrollWidth` = `clientWidth` ở 375 và 1440, console không lỗi trừ cảnh báo quyền của khung YouTube). Các bảng nổi (Ghi chú, Âm thanh, Nhạc, Cảnh nền) không so lại — đã đo ở GĐ1.
- GĐ10 — chưa kiểm: `docker compose up --build` (GĐ9, máy không có Docker); đăng nhập Google thật; kéo thả bằng chuột / ngón tay thật; các màn chỉ đo DOM nói trên chưa nhìn ảnh.
- **GĐ10 — sửa sau lượt soát cuối (23/11/2026, phiên chính)**: (1) "Nhắc người chưa học" đếm số bài theo `LEARNABLE_LESSON` như bảng tiến độ (trước đó người đã học hết bài nhìn thấy vẫn bị nhắc khi khoá có bài tập rỗng); (2) test bàn phím chờ bài 2 vẽ xong rồi mới bấm ← (trước đó chập chờn ~1/10); (3) `.shots/` vào `web/.gitignore` và bỏ khỏi ESLint. `npm run check` sạch (0 cảnh báo), `test:e2e` 8/8, test bàn phím lặp 5 lần 10/10. DB thật còn 1 người dùng, 0 người thử, 0 DB tạm. **GĐ10 xong.**
- **Rà soát logic toàn app (25/11/2026, nhánh `audit-01-logic`)**: 4 agent soát song song (quyền + riêng tư, dữ liệu + đồng thời, lớp không gian, luồng học + link) → 3 agent sửa trong worktree riêng, phiên chính gộp + kiểm. Sửa 28 lỗi đã tái hiện được (nặng nhất: nhạc nền dừng sau mỗi bài; ghi chú bài bị ghi đè sau Back; xoá khoá để lại việc kẹt; quiz chấm theo vị trí câu; phiên của người bị xoá lời mời tự gia hạn mãi; log in nguyên văn ghi chú). Thêm 7 chỉ mục (migration 0001). `npm run check` sạch (355 test), `test:e2e` 8/8, DB thật 1 người dùng / 0 dữ liệu thử. Chi tiết + đề xuất tiếp theo: `docs/audit-261125-de-xuat.md`. Chưa kiểm: đăng nhập Google thật sau khi đổi `signIn` + logger.
- **Trang chủ kiểu "thêm tiện ích" (27/11/2026, việc ngoài plan, người dùng duyệt; nhánh `your-github/home-widgets`)**: mặc định `/` chỉ còn dòng ngày + giờ hiện tại (giờ VN, to, Fraunces, đổi theo phút) + lời chào, ở giữa màn; nút kính `+` "Thêm tiện ích" mở bảng chọn 6 tiện ích (Câu nhắc nhẹ, Vòng tuần, Đồng hồ tập trung, Học tiếp, Việc hôm nay, Lời nhắn hôm nay), mỗi tiện ích có nút gỡ (x). Tái dùng nguyên các ô GĐ7: máy chủ vẽ sẵn mọi ô trong `<Suspense>` và đưa xuống `components/home/home-screen.tsx` (client) chỉ hiện cái đang bật.
- Lưu lựa chọn: thêm `homeWidgets` vào store không gian (localStorage `dm-space`, theo `ownerId`, đăng xuất / đổi tài khoản về mặc định) — **không thêm bảng / cột, không đồng bộ lên máy chủ** (giống bảng đang mở, mức tiếng nền): là tuỳ chọn bố cục từng máy, đỡ một Server Action + migration. Muốn theo tài khoản qua máy khác thì thêm cột `home_widgets` vào `user_settings` sau.
- Thêm `lib/home-widgets.ts` + `vnClock` (`lib/dates.ts`) có test, `styles/home.css`, e2e `home-widgets.spec.ts`. Docs: design-guidelines, project-overview-pdr mục 2, system-architecture (đồng bộ), codebase-summary.
- Kiểm: `npm run check` sạch (364 test), `test:e2e` 13/13; tự mở bằng Playwright ở 1440 và 375 (mặc định chỉ ngày + giờ + lời chào; bật đủ 6, gỡ từng cái, tải lại vẫn nhớ, đổi trang vẫn nhớ; console không lỗi). Lệch: máy chủ vẫn chạy truy vấn của mọi tiện ích kể cả khi đang tắt (máy chủ không đọc được localStorage) — 4 câu đọc nhỏ. Chưa kiểm: cảm ứng thật (nút gỡ luôn hiện mờ khi `hover: none`), màn ≥1500px (có `zoom`).
- **Ảnh cảnh nền nhẹ hơn, không nháy (27/11/2026, việc ngoài plan đã duyệt, nhánh `your-github/scene-image-perf`)**: `SceneLayer` dùng `srcset` 1200w/2400w + `sizes="100vw"` + `decoding="async"`; bản `<id>-1200.jpg` sinh bằng `web/scripts/make-scene-sizes.mjs` (`sharp` có sẵn qua Next, không thêm thư viện; cách chạy ở `deployment-guide.md`), thiếu file 1200 thì tự tải lại bản 2400. Ảnh vẽ sẵn trong HTML máy chủ (`fetchpriority="high"`, React tự thêm `<link rel=preload>`): cảnh lấy từ `getMySpace` đã nạp sẵn trong layout (GĐ8), trang đăng nhập dùng cảnh mặc định — **không thêm cookie, không đổi cách lưu / đồng bộ**. Đổi cảnh: chồng lớp (`lib/scene-layers.ts` + `components/shell/scene-photo.tsx`), ảnh mới chờ tải xong mới hiện dần đè lên rồi mới bỏ ảnh cũ; giảm chuyển động thì thay ngay khi tải xong.
- Đã kiểm: `npm run check` sạch (364 test, thêm 7 test ở `tests/scene-layers.test.ts`); `npx playwright test` 16/16, thêm `e2e/scene-image.spec.ts` (HTML máy chủ có `<img srcset fetchpriority=high>`; 375px tải `desk-lamp-1200.jpg`, không tải bản 2400; chặn ảnh mới thì ảnh cũ vẫn hiện rõ, thả ra thì còn mỗi ảnh mới; giảm chuyển động; 404 bản 1200 → vẫn có ảnh 2400 cả ở HTML máy chủ lẫn sau khi đổi). Chụp tắt JS: ảnh nền vẫn hiện. Chụp liên tục khi đổi cảnh ở 1440 và 375: độ sáng không sụt. Console không lỗi.
- Lệch / còn lại: cảnh trên máy chủ khác cảnh trong localStorage (đổi cảnh rồi rời trang trong 1 giây đầu, hoặc trang đăng nhập khi người dùng từng chọn cảnh khác mặc định) thì lúc mở hiện cảnh máy chủ / mặc định trước rồi hiện dần sang cảnh đã chọn — không chớp đen nhưng tải 2 ảnh. Điện thoại dọc DPR 3 nhận bản 1200px (hơi mềm hơn, có lớp tối phủ). Chưa kiểm trên điện thoại thật. Cơ sở dữ liệu e2e `academy_e2e` dùng chung mọi worktree: chạy e2e song song ở 2 worktree sẽ đụng nhau (gặp 2 lần, chạy lại khi bên kia xong thì được).
- **Trang chủ dễ đọc + một đồng hồ (27/11/2026, việc ngoài plan đã duyệt, nhánh `your-github/home-readability`)**: cụm chữ giữa trang chủ có quầng tối mềm phía sau (`.home .hello::before`, radial), dòng ngày và tên hổ phách thêm bóng sát chữ, dòng ngày 13px — không thêm màu, không đổi độ đậm. Ô giờ nhỏ ở cụm trên ẩn ở `/` (cụm neo phải, không xê dịch), các trang khác tính theo giờ Việt Nam (`vnClock`) thay vì giờ máy. Gỡ tiện ích bằng bàn phím: focus sang nút gỡ của tiện ích kế tiếp → tiện ích trước → nút `+`; nút gỡ hiện theo `:has(:focus-visible)` (trước `:focus-within`) để gỡ bằng chuột không bật nút gỡ kế tiếp. Ghi ở `design-guidelines.md`.
- Đã kiểm: `npm run check` sạch (371 test); `npx playwright test` 19/19, thêm `e2e/home-clock-focus.spec.ts` (máy đặt giờ New York vẫn ra giờ Việt Nam; không có `#clock` ở `/`, có ở `/courses`, ô chuỗi ngày đứng yên; gỡ bằng Enter đi đúng kế tiếp → trước → `+`, Shift+Tab/Tab quay về `+`; gỡ bằng chuột thì focus không `:focus-visible`) — đã thử bỏ phần sửa thì 2 test đỏ. Chụp so trước / sau ở 1440 và 375 trên Bàn học đèn vàng, Quán cà phê góc phố, Góc bàn đêm xanh, cả bố cục đủ 6 tiện ích: chữ đọc rõ, quầng không có mép. Console không lỗi.
- Còn lại: chưa kiểm trên máy thật / Safari (Safari không focus nút khi bấm chuột nên không chuyển focus — đúng ý); cảnh vẽ ("draw") chưa chụp, quầng tối nhẹ nên không ảnh hưởng.
- **GĐ9 — cài thật lên VPS (27/11/2026, nhánh `phase-09-deploy` từ `main`)**: VPS DEARMINE đang chạy các app khác sau một Caddy chung → thêm `deploy/shared-caddy/` (`compose.yml`: `db` postgres:16 riêng trong mạng `internal`, `academy-web` nối thêm mạng `shared_web`, giới hạn 512 / 768 MB, không cổng nào mở; `Caddyfile.snippet`), `HEALTHCHECK` trong `web/Dockerfile` (gọi `/login`), `deploy/docker-compose.yml` đổi tên project thành `academy-standalone`. Trên VPS: mã nguồn (`git archive`, chỉ `web/` + `deploy/`) ở `/opt/academy-app/src`, 52 file nhạc + ảnh (141 MB, khớp mã băm với máy lập trình), `.env` chmod 600 (mật khẩu DB + `AUTH_SECRET` sinh ngay trên VPS, không in ra đâu), build ảnh trên VPS (~2 phút, RAM trống thấp nhất 2,2 GB), migration tự chạy (23 bảng, 2 migration), **không nạp dữ liệu mẫu**, cron sao lưu `/etc/cron.d/dearmine-academy-backup`. Caddyfile chung: sao lưu `Caddyfile.bak-261127-1228`, nối khối `academy.example.com` vào cuối, `caddy validate` đạt, `caddy reload` (không restart).
- GĐ9 — đã kiểm trên VPS: từ trong container Caddy chung gọi `academy-web:3000/login` → 200, đủ CSP / `X-Frame-Options` / `nosniff` / `Referrer-Policy`, không có `X-Powered-By`; chưa đăng nhập vào `/`, `/admin/*`, `/heal`, `/board`, gọi thẳng Server Action, cookie phiên giả → đều 307 về `/login`; ảnh 200, nhạc tua được (206); `/api/auth/providers` trả đúng callback `https://academy.example.com/api/auth/callback/google`; container chạy bằng `node` (uid 1000); Caddy chung **không** phân giải được `academy-db` / `db`, không có tên `web` trên mạng chung; từ ngoài VPS cổng 5432 và 3000 không kết nối được; `backup.sh` (chạy tay + chạy bằng đúng dòng lệnh của cron) ra file 52 KB quyền 600, phục hồi thử vào cơ sở dữ liệu tạm đủ 23 bảng rồi xoá; khởi động lại riêng hai container → tự lên healthy, dữ liệu còn; `up -d --no-deps --force-recreate academy-web` chạy đúng. `deploy/docker-compose.yml` + `deploy/Caddyfile` (bản tự có Caddy) chạy thử thành project riêng `academy-localtest` ở `127.0.0.1:8088`: `/login` 200 có HSTS 6 tháng, `/media/*` có `Cache-Control: public, max-age=604800`, rồi gỡ sạch. Các app khác trước / sau mọi bước: amz 307, radar 307, team 200, news 200, chat.radar 307, donhang 404 — không đổi. `npm run check` sạch (371 test).
- GĐ9 — **chưa kiểm được** (chờ người phụ trách trỏ DNS + điền khoá Google): ổ khoá HTTPS (Caddy đang thử xin chứng chỉ và thất bại vì DNS còn trỏ IP đỗ; qua cổng 80 đã thấy 308 sang https), đăng nhập Google thật và từ chối email ngoài danh sách, nhạc / ảnh / khung nhúng YouTube + Slides trong trình duyệt thật, header cache `/media/*` qua Caddy chung. Không thử khởi động lại cả VPS (sẽ làm gián đoạn các app khác; `restart: unless-stopped` + docker bật cùng máy). Chưa chép `backups/` ra ngoài VPS.
- GĐ9 — ghi nhận ngoài việc: lúc 12:22 UTC, **trước** khi Academy đụng gì tới VPS (mới chỉ đọc), container `dearmine-radar-1` tự tắt vì hết bộ nhớ heap của Node (mã 134) và tự lên lại sau vài giây; không liên quan Academy nhưng nên báo người lo app Radar. Build cache Docker trên VPS đang ~35 GB (có từ trước), đĩa còn 36 GB.
- **Trang chủ: cụm chữ góc trên trái (28/11/2026, việc ngoài plan, người dùng duyệt; nhánh `your-github/home-left-layout`)**: bỏ bố cục căn giữa riêng `.home-min` — trang chủ luôn là lưới 3 cột, cụm ngày + giờ + lời chào + vòng tuần + nút `+` ở góc trên trái, `.home` neo trên (`#view > .home`, khoảng lùi `clamp(0px, 50vh - 360px, 120px)`) nên bật / gỡ tiện ích cụm chữ không xê dịch (đo ở 1440, 375, 1024, 1920: toạ độ giống hệt ở mặc định / 1 ô / đủ 4 ô). Giờ một cỡ `clamp(64px, 7.5vw, 112px)` (108px ở 1440, 64px ở 375). Điện thoại: căn trái, sát trên.
- Quầng tối sau chữ: khối chữ rộng vừa chữ (`justify-self: start`), quầng là lớp tối phẳng cùng màu cũ, mép mờ bằng hai mask giao nhau thay cho gradient tròn (hở góc) — thử `filter: blur` trước nhưng `#view` cắt phần nhoè thành vệt thẳng ở mép trên khi cụm sát trên (thấy rõ ở 375 cảnh cafe), nên bỏ. Kèm sửa cuộn ngang 6px có sẵn ở 375 (quầng cũ tràn mép phải). Đã soi trên desk-lamp, cafe, blue-desk ở 1440 và 375.
- Ô "Học tiếp" cột hẹp (≤430px): bìa 16:9 cao tối đa 132px (trước giãn lấp ô, 176px ở 1440), cụm bìa + chữ căn giữa dọc. e2e `home-widgets` thêm kiểm chỗ cụm chữ không đổi khi bật đủ 4 ô và khi gỡ. Doc: `docs/design-guidelines.md` (3 đoạn trang chủ).
- Chưa kiểm: trình duyệt Safari / Firefox thật (mask-composite unprefixed cần Safari 15.4+, Firefox 53+), máy cảm ứng thật.
- **Trang chủ vừa khít màn hình, không cuộn (28/11/2026, việc sửa lẻ ngoài plan, nhánh `fix-home-fit-viewport`)**: người dùng báo laptop ~1470 × 730 phải cuộn trang chủ, ô "Học tiếp" chui dưới thanh nhạc. Đo: `#view` chỉ cao 534px (730 − 92 − 104), nội dung 662px = hàng một cụm chữ 349px (giờ 105, lời chào 47, vòng tuần 49, nút + 46, còn lại là lề) + 18 + hàng hai 295px ("Việc hôm nay" 3 việc xuống dòng; ô Tập trung cao tự nhiên 293px nằm cùng hàng cụm chữ nên không làm trang dài thêm). Nguyên nhân là hai hàng chồng nhau, không phải riêng chữ hay riêng ô Tập trung.
- Sửa (`web/src/styles/home.css`): ≥ 1021 × 600 thì `.home` cao bằng `#view`, cụm chữ cột trái, tiện ích lưới 2 × 2 bên phải chia chiều cao còn lại; mỗi ô `container-type: size`, vòng đồng hồ / bìa khoá / danh sách việc co theo ô; giờ + lời chào co thêm theo `vh`. Thanh nhạc `width: max-content` (`shell.css`, sửa thanh cao 89px ở cửa sổ 761–1150px). Doc: `docs/design-guidelines.md`.
- Đã kiểm: `npm run check` sạch (371 test); `npx playwright test` 21/21, thêm `e2e/home-fit-viewport.spec.ts` (1366 × 650, 1536 × 730, đủ 4 ô + 3 việc). Đo + chụp Playwright (DB riêng `academy_fitvp`) ở 1470 × 730, 1440 × 900, 1536 × 730, 1366 × 650, 1280 × 720, 1920 × 950, 1100 × 700, mặc định + đủ 4 ô: trang và `#view` không cuộn, không ô tràn, cụm chữ cùng chỗ; 375 × 667 / 812 cuộn dọc như cũ, không cuộn ngang.
- Còn lại: cửa sổ < 1021px rộng hoặc < 600px cao vẫn cuộn dọc trong `#view` khi nhiều ô (cố ý); chưa thử trên máy thật của người dùng, Safari / Firefox (`text-wrap: balance`, container query có `or`).
