# Yêu cầu sản phẩm — DEARMINE Academy

Mỗi mục: việc người dùng làm được, và **quy tắc** mà code phải theo. Giao diện từng màn xem mockup (`node serve-mockup.js`).

## 1. Đăng nhập và tài khoản

- Đăng nhập bằng Google. Không có mật khẩu.
- Được vào khi: email thuộc `ALLOWED_EMAIL_DOMAINS`, **hoặc** email nằm trong danh sách mời (`invites`). Không thuộc hai nhóm → màn "Tài khoản này chưa được mời", kèm nút đăng xuất.
- Lần đầu vào: tạo người dùng vai `learner`. Email có trong `ADMIN_EMAILS` → vai `admin`.
- Admin có thể: mời email, đổi vai, đổi phòng ban, khoá người dùng (`blocked` → không vào được nữa).
- Chưa đăng nhập mà vào trang bất kỳ → chuyển về `/login`.

## 2. Không gian (lớp dùng chung mọi màn)

Giữ nguyên hành vi mockup:

- **Cảnh nền**: 12 ảnh theo 3 tâm trạng + 4 tranh vẽ dự phòng. Lưu lựa chọn theo người dùng.
- **Nhạc**: 3 tâm trạng (Lo-fi, Jazz, Thư giãn), 16 bài file tĩnh. Phát / dừng / bài trước / bài sau / tự sang bài / âm lượng. Đổi tâm trạng → đổi danh sách nhạc và đổi sang một ảnh cùng nhóm.
- **Tiếng nền**: 4 tiếng sinh bằng WebAudio (mưa, sóng, gió, suối), mỗi tiếng một thanh âm lượng. 4 tiếng còn lại hiện mờ "sắp có".
- **Đồng hồ tập trung**: 25 phút tập trung / 5 phút nghỉ, bắt đầu, tạm dừng, đặt lại. Hết một phiên tập trung → ghi một `focus_session`.
- **Nhạc của tôi**: dán link YouTube (video hoặc playlist), lưu 8 link gần nhất, thu nhỏ vẫn phát. Bật YouTube thì dừng nhạc nền **và ngược lại** (mockup mới làm một chiều — app phải làm cả hai).
- **Ghi chú dán**: nhiều tờ, kéo, đổi cỡ, đổi màu (mặc định kính tối), ẩn, xoá. Lưu theo người dùng.
- **Toàn màn hình**: nút trên dock và phím F.
- Lựa chọn cảnh, tâm trạng, âm lượng, link YouTube, ghi chú dán: lưu ngay vào localStorage để phản hồi tức thì, đồng bộ lên máy chủ sau 1 giây không thao tác; mở trên máy khác vẫn thấy.
- **Trang chủ** (`/`, đổi 27/11/2026): mặc định hiện thứ ngày tháng, giờ hiện tại (giờ Việt Nam, đổi theo phút), lời chào và Vòng tuần (7 ngày gần nhất có học — luôn hiện, đổi 28/11/2026). Nút "Thêm tiện ích" cho bật / gỡ từng tiện ích: Đồng hồ tập trung, Học tiếp, Việc hôm nay, Lời nhắn hôm nay. Lựa chọn nhớ trên máy đó (localStorage theo tài khoản) qua tải lại và đổi trang; không đồng bộ sang máy khác.

## 3. Khoá học

- **Thư viện** (`/courses`): mọi khoá đã xuất bản. Lọc theo chủ đề, tìm theo tên. Nhãn "Bắt buộc" nếu khoá được giao cho tôi; nhãn "Mới" nếu xuất bản trong 14 ngày.
- **Chi tiết** (`/courses/[slug]`): mô tả, người hướng dẫn, số bài, tổng thời lượng, % tiến độ của tôi, danh sách chương và bài, nút "Bắt đầu học" / "Học tiếp" (tới bài chưa xong đầu tiên).
- Khoá `draft` chỉ Admin thấy.
- % tiến độ = số bài đã xong / tổng số bài, làm tròn. Tổng thời lượng = tổng `minutes` các bài.

## 4. Phòng học (`/learn/[slug]/[lessonId]`)

- Giữa: nội dung bài theo loại (xem "Loại bài học"). Trái: mục lục. Phải: ghi chú riêng của tôi cho bài này (tự lưu).
- Nút "Xong bài, học tiếp": đánh dấu xong, sang bài kế; bài cuối → về trang chi tiết kèm lời chúc.
- **Hoàn thành là do người học tự bấm.** App không biết người học đã xem tới đâu trong khung nhúng Drive/YouTube — đây là giới hạn chấp nhận ở bản 1.
- Bài `quiz`: phải trả lời hết; đạt khi đúng ≥ 70%; chưa đạt thì làm lại được, lưu điểm cao nhất.
- "Tập trung": ẩn dock, cụm trên, thanh nhạc, hai cột bên; Esc để thoát. Phím ← → chuyển bài trước / sau.

### Loại bài học

| Loại | Nguồn | Hiển thị |
|---|---|---|
| `video` | Link YouTube hoặc video Google Drive | Khung nhúng 16:9 |
| `slides` | Link Google Slides, hoặc file PowerPoint/PDF trên Drive | Khung nhúng 16:9 |
| `doc` | Link Google Docs hoặc PDF trên Drive | Khung nhúng |
| `sheet` | Link Google Sheets | Khung nhúng |
| `quiz` | Câu hỏi trắc nghiệm soạn trong app | Từng câu, một đáp án đúng |

Quy tắc biến link thành link nhúng: `docs/system-architecture.md` mục "Xử lý link".
Link không hợp lệ → báo lỗi ngay ở form Admin, không cho lưu.
Khung nhúng không tải được (file chưa chia sẻ) → hiện hướng dẫn: "File này chưa được chia sẻ. Nhờ người đăng mở quyền 'Bất kỳ ai có đường liên kết'." kèm nút "Mở trong tab mới".

## 5. Kho học liệu (`/library`)

- Tài liệu lẻ không thuộc khoá nào. Mỗi tài liệu: tên, loại, link, thư mục.
- Lọc theo thư mục và loại; bấm một dòng → xem trước bên phải; "Mở xem" → mở khung nhúng lớn.
- Ghim là của riêng từng người. Tài liệu đã ghim lên đầu.
- "Thêm vào việc cần học" → tạo một việc ở cột "Cần học".
- Chỉ Admin thêm / sửa / xoá tài liệu và thư mục.

## 6. Bảng việc (`/board`)

- Ba cột: Cần học · Đang học · Đã xong. Kéo thả giữa các cột và sắp thứ tự trong cột.
- Việc đến từ: tự thêm; thêm từ Kho học liệu; **tự sinh khi được giao khoá** (một việc cho mỗi khoá, gắn hạn nếu có).
- Việc gắn với khoá tự chuyển sang "Đang học" khi tôi xong bài đầu tiên, sang "Đã xong" khi xong cả khoá.
- Mỗi người chỉ thấy và sửa việc của mình.

## 7. Giao khoá và thông báo

- Admin giao một khoá cho: cả công ty, một phòng ban, hoặc từng người; có thể kèm hạn.
- Khi giao: mỗi người được giao nhận một thông báo và một việc trên bảng.
- Chuông trên phải: số chưa đọc; bấm → danh sách, bấm một dòng → tới trang liên quan và đánh dấu đã đọc.
- "Nhắc người chưa học": gửi thông báo cho người được giao mà tiến độ < 100%. Tối đa một lần mỗi 24 giờ cho mỗi khoá.

## 8. Xếp hạng và báo cáo (`/rank`)

- **Giờ học** của một người trong một khoảng = tổng `minutes` các bài họ đánh dấu xong trong khoảng đó.
- Bảng xếp hạng tháng hiện tại: top 10 theo giờ học, hoà thì xét số khoá đã xong. Luôn hiện thêm dòng "Bạn" nếu tôi ngoài top 10.
- Của tôi: giờ học 7 ngày gần nhất (biểu đồ cột), số khoá đã xong, chuỗi ngày, điểm bài tập trung bình, huy hiệu.
- **Chuỗi ngày**: số ngày liên tiếp (giờ Việt Nam) tính tới hôm nay hoặc hôm qua mà tôi xong ≥ 1 bài hoặc xong ≥ 1 phiên tập trung.
- Huy hiệu (tính khi mở trang, không lưu bảng riêng): Khởi đầu (xong 1 khoá), Bền bỉ (chuỗi ≥ 7), Người chia sẻ (đã đăng ≥ 1 học liệu), Tĩnh tâm (≥ 10 vòng thở), Chăm chỉ (≥ 10 giờ học trong tháng).

## 9. Góc tịnh tâm (`/heal`)

- Thở 4-7-8 với quả cầu co giãn; đếm số vòng.
- Hũ lời nhắn: rút ngẫu nhiên một câu trong `data/quotes.ts`.
- Ghi cảm xúc hôm nay (5 mức), ba điều biết ơn. Mỗi ngày một bản ghi, sửa được trong ngày.
- **Riêng tư tuyệt đối**: không màn Admin nào đọc được; không đưa vào xếp hạng hay báo cáo; truy vấn luôn lọc theo `user_id` của phiên.

## 10. Quản trị (`/admin`, chỉ Admin)

- **Khoá học**: tạo, sửa, xuất bản / gỡ, xoá (xoá mềm). Thêm / sửa / xoá / sắp thứ tự chương và bài. Soạn câu hỏi cho bài `quiz`.
- **Chủ đề, thư mục, phòng ban**: thêm, đổi tên, xoá khi không còn gì dùng.
- **Giao khoá** và **theo dõi tiến độ**: bảng người × % cho từng khoá, lọc theo phòng ban.
- **Người dùng**: danh sách, mời email, đổi vai, đổi phòng ban, khoá.
- Form thêm bài: dán link → app tự nhận loại và hiện xem trước ngay trong form.

## Yêu cầu chung

- Tải trang đầu dưới 2 giây trên mạng văn phòng; đổi trang không nháy cảnh nền, không ngắt nhạc.
- Dùng được trên Chrome, Edge, Safari bản hiện hành; điện thoại 375px.
- Mọi danh sách có thể dài (người dùng, tài liệu, thông báo): phân trang 50 dòng.
