# Rà soát logic toàn app + đề xuất tối ưu — 25/11/2026

Nhánh `audit-01-logic` (từ `main` @5ebfdc3). Rà 4 mảng song song (quyền + riêng tư, dữ liệu + đồng thời, lớp không gian phía trình duyệt, luồng học + link), rồi 3 nhóm sửa trong worktree riêng, gộp lại, phiên chính kiểm.

Kết quả kiểm sau gộp: `npm run check` sạch (28 file test, 355 test); `npm run test:e2e` 8/8; migration `0001_cooing_thena.sql` đã chạy trên DB dev; DB thật còn 1 người dùng, 0 dữ liệu thử.

## 1. Đã sửa (mọi lỗi đều tái hiện được trước khi sửa)

### Dữ liệu, giao khoá, quản trị khoá
| # | Lỗi | Sửa |
|---|---|---|
| D1 | Xoá khoá để lại thẻ việc kẹt (quá hạn mãi, không xoá được) + thông báo dẫn 404 | `deleteCourse` xoá lần giao (việc theo) + thông báo trong 1 giao dịch; bảng việc / "Việc hôm nay" ẩn việc của khoá nháp / đã xoá |
| D2 | Thêm / xoá bài ở khoá đang đăng không đổi cột việc (100% vẫn "Đang học"; "Đã xong" rồi thêm bài vẫn "Đã xong") | `syncCourseTasks` chạy sau mọi thay đổi cấu trúc + đăng lại |
| D3 | Xoá phòng ban xoá luôn việc của người vẫn được giao qua "Cả công ty" | Chuyển việc sang lần giao còn áp dụng trước khi xoá |
| D4 | Gỡ nháp rồi đăng lại không bù việc cho người vào giữa chừng | `publishCourse` bù việc + đồng bộ cột |
| D5 | 2 tab cùng thêm bài → `sort` trùng, "Học tiếp" nhảy cóc | Mọi action cấu trúc khoá khoá dòng khoá (`withCourseLock`); sắp xếp thêm khoá phụ `created_at, id` |
| D6 | Khoá đang đăng xoá hết bài vẫn hiện "0 bài" | Chặn xoá bài / chương cuối khi khoá đang đăng |
| D7 | Xoá bài làm mất giờ học, chuỗi ngày, ghi chú của người đã học mà không báo | Hộp xác nhận nêu số người đã học + nói rõ mất gì (vẫn xoá cứng — xem đề xuất P3) |
| D8 | Slug `khoa-hoc-moi` bị khoá đã xoá giữ mãi; đổi tên khoá đã đăng làm gãy link | Khoá xoá thì nhả slug; khoá đã từng đăng không tự đổi slug theo tên |
| D9 | Quiz > 100 câu không nộp được | Giới hạn 100 câu dùng chung khi soạn và khi nộp |
| D10 | Link `docs.google.com/constructor/...` làm action văng lỗi thô | Tra bằng `Map`, gọi kiểm link trong `try` |

### Học, link, đăng nhập
| # | Lỗi | Sửa |
|---|---|---|
| L1 | Quiz chấm theo vị trí câu: Admin sửa đề lúc học viên đang làm → chấm sai im lặng | Chấm theo `questionId`; đề đổi → "Bài tập vừa được cập nhật. Tải lại trang…" |
| L2 | Link Google dạng `/u/1/` bị từ chối; mất `resourcekey` (Drive) và mốc giờ `t=` (YouTube) | Chấp nhận / giữ lại (giá trị lọc regex) |
| L3 | Bài video dùng file Drive hiện khung nền kem | Ép khung video |
| L4 | Kho học liệu không phân trang (PDR: 50 dòng) | 50 dòng/trang, bộ lọc lên URL, ghim ở đầu trang 1 |
| A1 | Xoá lời mời / khoá người: phiên cũ tự gia hạn → vẫn vào mãi | Xoá `sessions` cùng giao dịch; phiên tối đa 14 ngày |
| A2 | Log lỗi in nguyên văn ghi chú, email, tên việc, mã phiên | Mọi log máy chủ qua `safeErrorInfo`; logger riêng cho Auth.js |
| A3 | Lần đăng nhập đầu lỗi → Admin đầu tiên mãi là học viên | `applyAccessList` chạy lại mỗi lần đăng nhập, chỉ bù phần thiếu, không hạ vai |
| A4 | Bảng xếp hạng gửi `userId` mọi người về trình duyệt | Chỉ gửi cờ "là tôi" |
| A5 | iframe "Nhạc của tôi" thiếu `sandbox` | Thêm như khung bài học |

### Lớp không gian (trình duyệt)
| # | Lỗi | Sửa |
|---|---|---|
| C1 | **Nhạc nền dừng sau mỗi bài** (mockup cũng vậy) | Hết bài luôn phát bài sau |
| C2 | **Ghi chú bài bị ghi đè bằng bản trống sau khi bấm Back** (mất dữ liệu im lặng) | Giữ bản nháp theo bài trong bộ nhớ tab |
| C3 | Mất mạng lúc tự lưu ghi chú bài → chữ mất hẳn | Giữ lại, báo "Chưa lưu được — mình sẽ thử lại.", tự gửi lại khi có mạng |
| C4 | Pomodoro chạy chậm khi tab ẩn / máy ngủ | Đếm theo giờ thật (`endsAt`) |
| C5 | Đăng xuất lúc đang lưu chậm → ghi chú dán quay lại localStorage (máy dùng chung) | Cờ "đang đăng xuất", bỏ kết quả về muộn |
| C6 | Đăng xuất tab 1, tab 2 ghi lại dữ liệu | Tab khác nghe `storage`, tự xoá + tải lại |
| C7 | Đồng bộ không gian so giờ máy với máy chủ → bỏ thay đổi chưa gửi / tab cũ đè máy mới | So theo bản gốc (`baseAt`); xung đột thật → máy chủ thắng + báo |
| C8 | Esc trong ô nhập đóng luôn bảng nổi | Esc khi đang gõ chỉ huỷ việc gõ |
| C9 | Thu nhỏ cửa sổ → ghi chú dán / bảng nổi nằm ngoài màn hình | Tự kẹp vào màn hình |

### Tối ưu đã làm
- 7 chỉ mục mới (`quiz_questions(lesson_id, sort)`, `tasks(assignment_id)`, `tasks(course_id)`, `course_assignments(course_id)`, `lesson_progress(lesson_id)`, `lesson_progress(completed_at)`, `notifications(user_id, created_at desc)`).
- `getActiveDays` chỉ chạy 1 lần mỗi lượt tải (trước 2–3 lần, đọc toàn bộ lịch sử).
- Đồng hồ không còn làm cả cột bài học vẽ lại mỗi giây; ghi chú dán gom ghi localStorage 300ms + `memo`; tiếng nền tạm dừng âm thanh khi mọi mức = 0; chuông bỏ lần tải trùng.

## 2. Phiên chính tự chốt — cần bạn duyệt
1. **Email trong `ADMIN_EMAILS` luôn là Admin**: Admin hạ vai người đó thì lần đăng nhập sau họ tự lên lại. Muốn hạ hẳn → gỡ email khỏi `ADMIN_EMAILS`. (Đổi lại: Admin đầu tiên không bao giờ bị kẹt ở vai học viên.)
2. **Khoá đã từng đăng** (kể cả đang gỡ về nháp) không tự đổi đường dẫn theo tên.
3. **Bảng việc ẩn việc của khoá nháp** với cả Admin.
4. **Xung đột không gian giữa 2 máy**: máy chủ thắng, máy này mất thay đổi chưa gửi và thấy thông báo.
5. **Phiên đăng nhập 14 ngày** (trước 30), tự gia hạn khi còn dùng.
6. **Không làm**: giới hạn số lần nộp quiz (dò đáp án được, chỉ ảnh hưởng điểm chính người đó); máy chủ không kiểm phiên tập trung đủ 25 phút; điểm quiz chưa đạt không lưu.

## 3. Đề xuất tiếp theo (xếp theo giá trị / công)
| # | Đề xuất | Vì sao | Công |
|---|---|---|---|
| P1 | **Nút "Huỷ giao khoá"** ở màn giao khoá | Giao nhầm hiện chỉ sửa được trong DB | nhỏ |
| P2 | **Thông báo của khoá gỡ về nháp** dẫn 404 tới khi đăng lại → trang thân thiện "Khoá đang được cập nhật" thay 404 | Học viên bấm thông báo cũ | nhỏ |
| P3 | **Xoá mềm bài học** (`lessons.deleted_at`) thay xoá cứng | Giữ giờ học, chuỗi ngày, ghi chú của người đã học; hiện chỉ cảnh báo | vừa (đổi schema + mọi truy vấn bài) |
| P4 | **Lưu điểm cao nhất kể cả chưa đạt** (PDR mục 4) | Học viên thấy tiến bộ; "điểm trung bình" hiện chỉ tính bài đạt | vừa (đổi schema) |
| P5 | **Lệnh `npm run make-admin <email>`** | Cứu khi mất hết Admin, khỏi sửa tay DB | nhỏ |
| P6 | **CSP dùng nonce** thay `'unsafe-inline'`, thêm `Permissions-Policy` | Chặn XSS thêm một lớp | vừa |
| P7 | **Báo hết phiên tập trung khi tab ẩn** (đổi tiêu đề tab hoặc tiếng chuông ngắn) | Toast 2 giây dễ lỡ — là tính năng mới, cần bạn đồng ý | nhỏ |
| P8 | **Chuẩn hoá Unicode NFC** tên chủ đề / thư mục / phòng ban trước khi so trùng | Tiếng Việt gõ dựng sẵn vs tổ hợp trông giống nhau mà lọt ràng buộc unique (chưa tái hiện) | nhỏ |
| P9 | **Giới hạn nộp quiz** (vd 10 lần / giờ / bài) | Chặn dò đáp án nếu sau này điểm quiz có ý nghĩa | nhỏ |
| P10 | **Kiểm tra trên VPS thật** (GĐ9): `docker compose up`, sao lưu + khôi phục | Chưa từng chạy vì máy này không có Docker | cần VPS |

## 4. Chưa kiểm
- Đăng nhập Google thật sau khi thêm `signIn` + logger mới — **nên thử 1 lần** trước khi gộp vào `main`.
- Chưa so mắt 375 / 1440 thanh phân trang `/library` và hộp xác nhận xoá mới.
- `completeLesson` không khoá dòng khoá: Admin thêm bài đúng khoảnh khắc học viên xong bài cuối → thẻ có thể sang "Đã xong" theo số bài cũ; lần sửa cấu trúc sau tự chỉnh. Cửa sổ rất hẹp, để nguyên.
