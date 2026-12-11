# Hướng dẫn thiết kế — DEARMINE Academy

## Tinh thần

Một căn phòng yên, ấm, có đèn vàng. Vào là muốn ngồi lại học, làm việc, và thở chậm lại.
Ba mục tiêu ngang nhau: **học tập · làm việc · tịnh tâm**. Không có trang trắng: mọi thứ nổi trên cảnh nền.

## Nguyên tắc bố cục

1. Cảnh nền luôn toàn màn hình, không tải lại khi đổi màn.
2. Nội dung nằm trong bảng kính mờ tối, bo góc lớn; cảnh vẫn lộ ra quanh bảng.
3. Điều hướng chỉ bằng icon: dock dọc bên trái (dưới 760px thành thanh ngang phía dưới), cụm trạng thái trên phải, thanh nhạc dưới giữa.
4. Tiện ích (ghi chú, đồng hồ, âm thanh, cảnh) là bảng nổi, mở chồng lên màn đang xem.
5. Lời lẽ nhẹ nhàng, xưng "bạn / mình", không ra lệnh, không dấu chấm than dồn dập.

## Token (khai báo ở `mockup/css/base.css`)

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--ink` | `#f7efe4` | Chữ chính (trắng kem) |
| `--mute` / `--faint` | ink 62% / 38% | Chữ phụ, viền mờ |
| `--glass` | `rgba(20,17,22,.66)` + blur 22px | Bảng kính |
| `--glass-soft` | trắng 6% | Thẻ con trong bảng |
| `--amber` | `#f3b56c` | Màu nhấn chính, nút, tiến độ |
| `--rose` | `#e99c8c` | Nhấn phụ, hạn gấp |
| `--sage` | `#a3cba6` | Hoàn thành |
| Bo góc | 26 / 16 / 10 px | Bảng / thẻ / chi tiết nhỏ |

Màu tạm, chờ màu thương hiệu chính thức của DEARMINE.

## Chữ

- Tiêu đề: **Fraunces** (serif, có nghiêng) — dùng nghiêng màu hổ phách cho từ cần nhấn.
- Nội dung: **Be Vietnam Pro** — đủ dấu tiếng Việt.
- Nhãn nhỏ: 11px, in hoa, giãn chữ .16em, màu hổ phách.

## Thành phần

- Nút chính: viên thuốc màu hổ phách, chữ nâu đậm. Nút phụ: kính mờ viền mảnh.
- Ảnh bìa khoá học: gradient sinh từ một số màu `--h` + chữ cái đầu nghiêng cỡ lớn. Khi có ảnh thật thì thay.
- Loại học liệu có màu icon riêng: PDF hồng, PowerPoint hổ phách, Video tím, Docs xanh dương, Sheets xanh lá.
- Slide/tài liệu hiển thị trên nền giấy kem `#f8f1e6` để dễ đọc lâu.

## Cảnh nền

Mặc định là **ảnh thật** từ Unsplash, đã tải về `mockup/images/scenes/`, chia theo 3 tâm trạng (Lo-fi, Jazz, Thư giãn), mỗi nhóm 4 ảnh. Chọn ảnh tối, ấm, ít chi tiết ở giữa để chữ và bảng kính dễ đọc. Tên tác giả hiện ở góc phải dưới.

Dự phòng khi thiếu file ảnh: 4 tranh vẽ bằng SVG trong `mockup/js/scenes.js` (Vườn đêm, Chiều mưa, Biển hoàng hôn, Núi sớm mai) kèm hạt chuyển động bằng CSS.

Đổi tâm trạng ở bảng Âm thanh thì nhạc và ảnh nền cùng đổi. Thêm ảnh = bỏ file vào thư mục + thêm một dòng cấu hình.

App thật (không đổi diện mạo so với mockup, chỉ đổi cách tải):
- Mỗi ảnh có 3 cỡ: `<id>.jpg` 2400px, `<id>-1200.jpg` (màn hẹp, chọn bằng `srcset` + `sizes="100vw"`), `<id>-thumb.jpg` 400px (ô chọn cảnh). Thiếu bản 1200px thì tự tải bản 2400px.
- Ảnh có sẵn trong HTML máy chủ (cảnh đã lưu trên máy chủ, chưa có thì cảnh mặc định; trang đăng nhập dùng cảnh mặc định), không chờ JS mới vẽ. Hiệu ứng `fadein` 1s lúc mở trang giữ như mockup.
- Đổi cảnh: ảnh mới nằm trên, trong suốt (`#scene-art img.wait`) đến khi tải xong, rồi mới `fadein` đè lên ảnh cũ; hiện xong mới bỏ ảnh cũ. Ảnh và tranh vẽ trong `#scene-art` xếp chồng bằng `position: absolute; inset: 0`. Giảm chuyển động: không có hiệu ứng, ảnh mới tải xong là thay ngay.

## Kích thước điều khiển

Dock, cụm trên phải, thanh nhạc to và lùi vào trong theo biến `--edge` (lớn dần theo bề rộng màn hình, tối đa 66px). Nút dock 54px, nút cụm trên 46px, nút phát 48px. Từ 1500px nội dung phóng 12%, từ 1800px phóng 24%. Chi tiết trong `mockup/css/shell.css`.

Trong app, dock dọc giảm nút xuống 48px khi vùng hiển thị cao từ 861 đến 960px để chừa khoảng hở dưới logo. Ở 860px trở xuống, dock dùng các mức thu gọn cho màn thấp.

## Ghi chú dán

Mặc định kính tối trung tính như các bảng nổi; người dùng tự chọn 1 trong 5 màu nếu muốn.

## Chuyển động

- Vào màn: các khối trồi lên lần lượt (0,55s, lệch 60ms).
- Di chuột thẻ: nhấc lên 3–4px.
- Tôn trọng `prefers-reduced-motion`: tắt toàn bộ.

## Không làm

- Không sao chép ảnh, nhạc, logo của Beeziee hay bên nào khác.
- Không nền trắng, không tím gradient, không font Inter/Roboto.

## Chỗ app khác mockup (đã chốt khi chuyển)

- Viên đồng hồ tập trung: nút Đặt lại và Ẩn có icon (`reset`, `close`); mockup để hai nút rỗng.
- Bảng "Nhạc của tôi": khi đang thu nhỏ, nút thu nhỏ hiện dấu `+` (mở rộng).
- Màn đăng nhập: chỉ còn nút "Tiếp tục với Google" (bỏ ô email, nút "Đăng nhập", vạch "hoặc"). Bị từ chối → cùng khung đó đổi thành "Tài khoản này chưa được mời" + nút "Đăng xuất, dùng tài khoản khác"; tài khoản bị khoá hoặc lỗi khác → một dòng chữ màu `--rose` trên nút.
- Avatar trên phải: bấm mở bảng kính nhỏ 220px (`.user-pop` trong `shell.css`) gồm tên, vai, "Quản trị" (chỉ Admin), "Đăng xuất"; mockup chỉ là link đăng xuất. Avatar hiện chữ cái đầu của tên.
- Dock: nút "Quản trị học liệu" và vạch ngăn trước nó chỉ hiện với Admin (học viên thấy 11 nút).
- Phòng học (GĐ3): slide / tài liệu / bảng tính / video là khung nhúng thật (`.canvas.embed`, bo 18px, 16:9; video nền tối, còn lại nền kem `#f8f1e6`) thay cho slide giả của mockup. Dưới khung là dòng "Không thấy nội dung? Có thể file chưa được chia sẻ." + nút "Mở trong tab mới" (chỗ thanh lật trang của mockup). Khung chưa tải xong sau 15 giây → lớp phủ tối trên khung kèm hướng dẫn chia sẻ.
- Bài tập (GĐ3): từng câu một, đáp án đang chọn viền hổ phách (`.opt.pick`), thanh dưới gồm câu trước / chấm tiến độ / câu sau hoặc "Nộp bài". Sau khi nộp chỉ báo điểm và số câu đúng (không tô xanh / đỏ từng đáp án như mockup — trình duyệt không có đáp án). Dưới 1020px khung bài tập tự cao theo chữ.
- Nút "Xong bài, học tiếp": ở bài tập chưa đạt thì mờ và không bấm được; bài đầu khoá nút trái là "Về khoá" thay cho "Bài trước". Ô ghi chú ghi trạng thái "Tự lưu. Chỉ mình bạn đọc được." / "Đang lưu…" / "Đã lưu.".
- Trang chi tiết: khoá xong hết thì nút chính là "Xem lại từ đầu"; khoá nháp (Admin xem) có nhãn hồng "Bản nháp".
- Trang 404 và trang lỗi (GĐ3): khung kính nhỏ giống màn đăng nhập (`.loginv`) — chữ cái thương hiệu, dòng nhỏ hổ phách, tiêu đề Fraunces có chữ nghiêng, câu giải thích, nút "Về Không gian" (+ "Thử lại" ở trang lỗi). 404 / lỗi trong lớp không gian giữ dock, cảnh, nhạc; 404 / lỗi gốc chỉ có cảnh nền.
- Quản trị khoá học (GĐ4): mockup chỉ có một form "Đăng khoá học mới"; app tách thành hai màn cùng khung `.adminv` (trái 1,35 : phải 1). `/admin/courses`: bảng khoá dạng hàng `.drow` như bảng xếp hạng (ô màu bìa nhỏ `.lic.swatch`, tên + chủ đề hai dòng, nhãn xanh "Đã đăng" / hồng "Bản nháp", số bài, số người đã xong — cột cuối ẩn dưới 760px); cột phải là danh sách chủ đề (hàng `.field.lrow`, đổi tên tại chỗ, thùng rác mờ khi còn khoá). `/admin/courses/[id]`: trái là form thông tin (ô `.field`, `.two`, mô tả `textarea.pad`, đường dẫn có tiền tố `/courses/`, thanh màu bìa) rồi "Chương và bài" — mỗi chương một khối `.soft`, mỗi bài một hàng `.field.lrow` như mockup; phải là bìa, trạng thái, nút "Đăng khoá học" / "Gỡ về bản nháp", "Xem như học viên", lưu ý chia sẻ Drive, "Xoá khoá học" chữ hồng.
- Kéo đổi thứ tự (GĐ4): tay nắm là ô icon `.lic` bên trái hàng (icon loại bài; chương dùng `book`, chủ đề dùng `folder`), con trỏ bàn tay; hàng đang kéo nổi bóng. Không thêm icon mới. Bàn phím: Space nhấc, ↑ ↓, Space thả.
- Form bài (GĐ4): thay vùng "Kéo thả file PDF / PowerPoint" của mockup (app không tải file lên) bằng hai nút chip "Thêm bài từ link" / "Thêm bài tập" cuối mỗi chương; form mở ngay dưới hàng bài, có dòng nhận loại ("Nhận ra Google Slides → loại bài: Slide"), lỗi chữ hồng, chip chọn loại khi là file Drive, khung xem trước dùng lại khung nhúng của phòng học. Câu hỏi bài tập: thẻ `.soft` mỗi câu, chấm tròn xanh `--sage` đánh dấu đáp án đúng.
- Kho học liệu (GĐ5): giữ đúng khung mockup (thư mục trái 190px, hàng chip loại, danh sách, thẻ xem trước phải 250px). Khác mockup: chip "Slide" (không "PowerPoint" vì Google Slides cũng thuộc loại này); dòng phụ lấy từ `resources.note` thay cho dung lượng; nút ghim là một nút riêng bên phải hàng (mockup lồng nút trong nút, không hợp lệ), ghim sáng hổ phách; Admin thấy nút "Đăng học liệu" dưới danh sách thư mục (link tới `/admin/library`), học viên thì không. Chưa có "Thêm vào việc cần học" (làm ở GĐ6). Thẻ xem trước mặc định là tài liệu đầu danh sách; lọc ra rỗng thì thẻ báo "Chọn một tài liệu để xem trước nhé.".
- "Mở xem" (GĐ5): bảng phủ `.viewer` (kính đậm hơn `.glass` thường để chữ phía sau không lẫn vào), phủ đúng vùng `#view` (cùng khoảng lùi), z-index 35 — dưới bảng nổi (40) và thông báo (60), nên dock / nhạc / đồng hồ vẫn dùng được. Trong có thẻ loại, tên, nút đóng (Esc cũng đóng; có bảng nổi đang mở thì Esc đóng bảng nổi trước) và khung nhúng của phòng học, giữ 16:9. Vẽ ra `document.body` (portal) vì `#view` có `zoom` và hiệu ứng `rise` làm lệch vị trí `fixed`.
- Quản trị kho học liệu (GĐ5): `/admin/library` cùng khung `.adminv` như màn khoá học — trái là "Quản lý kho học liệu" (hàng tài liệu: ô icon màu theo loại, tên + "Loại · Thư mục · Dòng phụ", ngày cập nhật, thùng rác; bấm hàng thì form sửa mở ngay dưới hàng, "Thêm tài liệu" mở form mới ở đầu danh sách); phải là thư mục (cùng khuôn danh sách chủ đề: đổi tên tại chỗ, kéo sắp xếp, thùng rác mờ khi còn tài liệu). Form tài liệu dùng lại `.lesson-form` của form bài: dán link → nhận loại → xem trước; file Drive chọn PDF / Slide / Video.
- Hàng chuyển màn quản trị (GĐ5): `.chips` của mockup đặt trên khung kính, gói chung với khung vào `.admin-shell` (vì `#view` là hàng ngang). Chip màn đang mở sáng màu (`.chip.on`), khớp theo tiền tố đường dẫn nên `/admin/courses/[id]` vẫn sáng "Khoá học". GĐ6 thêm "Tiến độ", "Người dùng".
- Bảng việc (GĐ6): giữ đúng khung mockup (`.kanban` ba cột, `.kcol`, thẻ `.kcard.soft`: tên đậm vừa, dòng nhỏ, nhãn hạn). Khác mockup: kéo thả bằng dnd-kit nên chạy cả cảm ứng (giữ khoảng 0,2 giây rồi kéo; vuốt nhanh vẫn cuộn trang) và bàn phím (nút "Di chuyển" chỉ hiện khi Tab tới: Space nhấc, mũi tên, Space thả); lúc kéo có bản sao bay theo con trỏ, thẻ gốc mờ đi, cột đang ở trên có viền đứt hổ phách (`.kcol.over` của mockup). Bấm tên việc để đổi tên tại chỗ; nút xoá (thùng rác nhỏ) hiện ở góc thẻ khi di chuột, luôn hiện mờ trên màn cảm ứng; việc do giao khoá sinh ra không có nút xoá. Dòng nhỏ: "Khoá được giao" (bấm → trang khoá), "Kho học liệu" (bấm → kho), "Việc riêng". Nhãn hạn: ngày `dd/mm`, hồng khi là "Hôm nay" hoặc "Quá hạn dd/mm"; cột Đã xong luôn nhãn xanh "Đã xong" (mockup ghi "Xong 18/11" — bảng không lưu ngày xong). Việc không có hạn thì không có nhãn. Bảng trống: một câu + nút "Thêm việc" và "Xem khoá học".
- Chuông (GĐ6): chấm hồng của mockup thành viên số chưa đọc (`.pill .dot.num`, tối đa "99+"). Bấm mở bảng kính 360px cùng khung `.user-pop` của avatar: tiêu đề "Thông báo", chip "Đánh dấu đã đọc hết", tối đa 20 dòng (dòng chưa đọc chữ đậm + vạch hổ phách bên trái), mỗi dòng có "x phút trước". Đang tải: ba thanh mờ nhấp nháy. Chưa có gì: một câu + nút "Xem bảng việc". Dưới 760px bảng trải gần hết bề ngang. **Chuông hiện cả trên điện thoại** (mockup ẩn): đã đo ở 375px cụm trên vẫn vừa.
- Kho học liệu (GĐ6): thêm nút "Thêm vào việc cần học" (`.btn.line.sm`) dưới "Mở xem" trong thẻ xem trước, như mockup.
- Giao khoá (GĐ6): khối `.soft` "Giao khoá" ở cột phải màn soạn, dưới khối trạng thái. Hàng chip như "Giao cho phòng ban" của mockup (Cả công ty · từng phòng ban) thêm chip "Một người" (mở ô chọn người); chỉ chọn một đích mỗi lần và **không chọn sẵn đích nào**. Ô hạn là ô ngày của trình duyệt (nền tối). Dưới nút "Giao khoá" / "Giao lại" là danh sách "Đã giao" (đích · hạn · số việc) và nút "Xem tiến độ". Lỗi hiện bằng chữ hồng ngay trong khối.
- Tiến độ (GĐ6): `/admin/progress` cùng khung `.adminv`. Trái: ô chọn khoá, chip lọc phòng ban, bảng hàng `.drow` (avatar nhỏ, tên + phòng ban, thanh tiến độ + %, nhãn hạn như ở bảng việc), phân trang 50 dòng. Phải: ba số tổng quan (kiểu khối số của màn Xếp hạng), nút "Nhắc người chưa học" của mockup kèm dòng giải thích và giờ nhắc gần nhất, danh sách "Đã giao cho".
- Người dùng (GĐ6): `/admin/users` cùng khung `.adminv`. Trái: mỗi người một hàng `.drow` (avatar, tên + email + lần cuối vào, nhãn hồng "Đã khoá", ô chọn vai, ô chọn phòng ban trong `.field.mini`, nút "Khoá" / "Mở khoá"); hẹp thì các ô xuống dòng. Lời từ chối của máy chủ hiện bằng chữ hồng phía trên danh sách (thông báo nổi 2 giây không đủ đọc câu dài). Phải: khối "Mời người mới" (email, phòng ban, danh sách lời mời có thùng rác) và danh sách phòng ban (cùng khuôn chủ đề / thư mục, tay nắm dùng icon `user`).
- Phân trang (GĐ6): `components/ui/pager.tsx` — hai chip "Trang trước" / "Trang sau" và dòng "Trang 1/3 · 120 người"; một trang thì không hiện.
- CSS của GĐ6 nằm ở `web/src/styles/work.css` (file riêng để `screens.css` không quá 200 dòng).
- Trang chủ (GĐ7): giữ đúng khung `.home` của mockup (lời chào, vòng 7 ngày, ô đồng hồ, "Học tiếp", "Việc hôm nay", lời nhắn). Khác mockup: lời chào và ngày theo giờ Việt Nam; **vòng 7 ngày sáng khi ngày đó có học** (xong ≥ 1 bài hoặc ≥ 1 phiên tập trung — cùng quy tắc chuỗi ngày), mockup sáng khi ≥ 1 giờ; ô đồng hồ dùng chung đồng hồ với viên trên giữa, dòng "Đã xong N phiên hôm nay" đếm từ cơ sở dữ liệu; eyebrow ô học tiếp đổi theo trường hợp ("Học tiếp" / "Khoá được giao cho bạn" / "Gợi ý cho bạn"), không còn gì để học thì ô hiện câu + nút "Xem thư viện khoá"; "Việc hôm nay" hiện nhãn hạn dưới tên ("Hôm nay", "Quá hạn dd/mm" màu hồng), rỗng thì một câu nhẹ; dòng "Thêm một việc nhỏ…" là link tới `/board`.
- **Trang chủ kiểu "thêm tiện ích" (27/11/2026, người dùng duyệt — thay bố cục cố định của GĐ7):** mặc định trang chủ chỉ có dòng ngày (eyebrow), **giờ hiện tại** (giờ:phút theo giờ Việt Nam, Fraunces 400, **một cỡ duy nhất** `clamp(64px, 7.5vw, 112px)` — 108px ở 1440, 64px ở điện thoại —, số đều nhau, đổi đúng lúc sang phút mới) và lời chào một dòng "Chào buổi chiều, *Tên*." — đặt **góc trên trái** (28/11/2026, người dùng duyệt; trước đó căn giữa màn với giờ `clamp(84px, 12vw, 168px)`, che chủ thể giữa ảnh), thấy rõ cảnh nền. Dưới lời chào là nút tròn kính `+` (`.pill.ico`, `aria-label` "Thêm tiện ích") mở **bảng chọn** kính 350px cố định ở góc phải dưới cụm trên (như `.float.right`; điện thoại: trải ngang dưới cụm trên) — gắn vào `<body>` để không bị `#view` cắt và kính mờ làm mờ đúng cảnh phía sau. Bảng có 4 dòng bật / tắt (ô icon `.lic`, tên + câu ngắn, ô đánh dấu hổ phách): Đồng hồ tập trung, Học tiếp, Việc hôm nay, Lời nhắn hôm nay; bấm không đóng bảng (bật được nhiều cái liền), Esc / nút đóng / bấm ra ngoài / Tab ra ngoài thì đóng, focus về nút `+`. Trang chủ **luôn** là lưới 3 cột của mockup (`.home`, không còn `.home-min` / `.home-w`): cụm chữ chiếm 2 cột đầu hàng một, các ô bật thêm tự xếp vào chỗ trống theo thứ tự đồng hồ → học tiếp → việc hôm nay → lời nhắn (bật đủ thì đúng bố cục mockup). Khối `.home` **neo trên** thay vì căn giữa dọc như các màn khác (`#view > .home`, khoảng lùi trên `clamp(0px, 50vh - 360px, 120px)` — ~90px ở cửa sổ cao 900px, gần đúng chỗ của bố cục đủ 4 ô khi còn căn giữa), nên **bật / gỡ tiện ích thì cụm chữ không xê dịch**, chỉ ô mới hiện thêm (e2e `home-widgets` đo chỗ cụm chữ trước / sau). Điện thoại (≤760px): một cột, căn trái, sát trên (khoảng lùi 0, `#view` đã chừa cụm trên và thanh nhạc + dock dưới). **Vòng tuần** (7 chấm ngày có học, 28/11/2026) luôn hiện ngay dưới lời chào, không gỡ được, không có trong bảng chọn; bỏ hẳn "Câu nhắc nhẹ" (trùng ý với Lời nhắn hôm nay). Mỗi tiện ích có nút gỡ tròn 28px (`.widget-x`, icon `close`) ở góc trên phải, hiện khi di chuột hoặc Tab tới, máy cảm ứng thì luôn hiện mờ. Lựa chọn lưu trong store không gian (`homeWidgets`, localStorage theo tài khoản), chưa đọc xong thì khối trang chủ ẩn (`[data-wait]`) để bố cục không nhảy. CSS ở `web/src/styles/home.css`.
- **Trang chủ dễ đọc trên mọi cảnh (27/11/2026, người dùng duyệt):** cụm chữ (`.home .hello`) có một **quầng tối mềm** phía sau (`::before`), đi theo cụm sang trái và ôm sát nó: khối chữ chỉ rộng vừa chữ (`justify-self: start`), quầng là lớp tối phẳng `rgba(8,7,12,.5)` (cùng màu cũ) với mép mờ dần bằng hai `mask-image` linear-gradient giao nhau (trái 64px, phải 96px, dưới 64px, trên 64px; điện thoại 12 / 40 / 32px), tràn 48px trái, 64px phải, 40px dưới và lên trên đúng bằng khoảng lùi trên của `.home` (tối đa 40px, sát mép thì 0) — không viền không khung, phủ đều cả bốn góc (dòng ngày, vòng tuần, nút `+` nằm ở góc trái — gradient tròn cũ để hở góc). Không dùng `filter: blur`: `#view` cuộn được nên cắt phần nhoè tràn ra thành vệt thẳng ở mép trên; ở điện thoại quầng không vượt mép phải khối chữ (vượt là `#view` sinh cuộn ngang) để dòng ngày và tên hổ phách đọc rõ cả khi sau lưng là vùng sáng (chao đèn của cảnh mặc định "Bàn học đèn vàng"). Dòng ngày thêm bóng sát chữ đậm (`0 0 1px`, `0 1px 3px` đen .9, quầng `10px`/`22px`), to 13px (`.eyebrow` thường 11px); tên hổ phách trong lời chào có bóng sát chữ riêng. Không thêm màu, không đổi độ đậm chữ (Be Vietnam Pro chỉ nạp 400–600). **Ô giờ nhỏ ở cụm trên phải không hiện ở `/`** (đã có giờ to ở góc trên trái; cụm neo bên phải nên các ô còn lại không xê dịch), các trang khác vẫn hiện và **tính theo giờ Việt Nam** (`vnClock`) như giờ to. Gỡ tiện ích bằng bàn phím: focus sang nút gỡ của tiện ích kế tiếp (theo thứ tự trên trang), hết thì tiện ích trước đó, không còn thì nút `+`; nút gỡ hiện khi trong tiện ích có phần tử `:focus-visible` (trước: `:focus-within`) nên gỡ bằng chuột thì nút gỡ của tiện ích kế tiếp không tự bật lên.
- **Ô "Học tiếp" ở cột hẹp (28/11/2026):** khi ô rộng ≤ 430px (rơi vào cột 3 cạnh lời chào, cột giữa ở cửa sổ nhỏ, hoặc điện thoại) thì xếp dọc — bìa là dải ngang rộng hết ô, tỉ lệ 16:9 nhưng **cao tối đa 132px** (28/11/2026; trước đó bìa giãn lấp chiều cao thừa nên chiếm gần nửa ô), chữ + thanh tiến độ ở dưới, cả cụm căn giữa theo chiều dọc khi ô bị kéo cao bằng cụm chữ bên cạnh. Rộng hơn thì giữ bố cục ngang của mockup (bìa 42% bên trái). Đo bằng container query trên `.widget[data-widget="resume"]`, không theo cỡ cửa sổ.
- **Trang chủ vừa khít màn hình máy tính, không cuộn (28/11/2026, thay một phần "luôn là lưới 3 cột" ở trên):** ở cửa sổ ≥ 1021px rộng và ≥ 600px cao, `.home` cao đúng bằng `#view` (`height: 100%`, khoảng lùi trên `--home-top` = `clamp(0px, 50vh - 360px, 120px)` thành `padding-top`); **bố cục (đổi 30/11/2026, người dùng yêu cầu — trước đó cụm chữ một cột trái, tiện ích lưới 2 × 2 bên phải):** lưới 3 cột mockup (`1.25fr 1fr .9fr`), **cụm chữ chiếm 2 cột đầu hàng một**, **tiện ích đầu tiên nằm cột phải cạnh cụm chữ, các tiện ích sau xếp hàng dưới** (thứ tự đồng hồ → học tiếp → việc hôm nay → lời nhắn; bật đủ thì đúng bố cục mockup). Lưới 3 hàng: khoảng lùi trên `minmax(0, --home-top)` (thay `padding-top`), cụm chữ (cao theo chữ; tiện ích đầu tiên cạnh nó cao bằng nó), hàng tiện ích dưới `minmax(190px, 358px)` (gồm 18px cách) — khi thiếu chỗ khoảng lùi và hàng dưới cùng co, hàng dưới không thấp hơn 172px (sửa lỗi 30/11/2026 ở 1920 × 910: khoảng lùi cố định ăn chỗ hàng dưới, ô Học tiếp / Việc hôm nay / Lời nhắn bị cắt chữ, ô đồng hồ to quá). Nút `+` luôn đứng ngay bên phải vòng tuần (căn giữa theo chấm ngày) cho cụm chữ thấp gọn; ô rất thấp (≤ 200px, ~176px ở 1366 × 650) bớt đệm còn 12/18px, khoảng cách giữa việc 5px. Lý do vừa khít: trước đó cụm chữ (~350px) chiếm cả hàng một và ba ô xếp hàng hai bên dưới (~295px, ô "Việc hôm nay" 3 việc) — 662px trong `#view` chỉ cao 534px ở 1470 × 730 (454px ở 1366 × 650) → phải cuộn, ô dưới chui xuống thanh nhạc. Mỗi ô là container theo kích thước (`container-type: size`), nội dung co theo ô: vòng đồng hồ `clamp(84px, min(100cqh − 132px, 100cqw − 48px), 168px)`, số trong vòng = ¼ vòng; ô thấp (≤ 280px) bớt đệm còn 16/18px, ô thấp mà rộng (tỉ lệ ≥ 5:4) thì đồng hồ nằm ngang (vòng trái ≤ 150px, nút + dòng đếm phiên bên phải); "Việc hôm nay" mỗi việc một dòng ("…"), ô ≤ 260px cao (hoặc hẹp ≤ 260px) thì nhãn hạn nằm cùng dòng bên phải; "Học tiếp" tên khoá và tên bài tối đa 2 dòng, dải bìa cao `clamp(64px, 100cqh − 210px, 132px)`, ô < 280px cao thì bìa trái 38% chữ phải. Phần thừa (nếu có) cắt trong ô, không đẩy trang dài ra. **Giờ và lời chào co thêm theo chiều cao**: giờ `clamp(52px, min(6vw, 11.2vh), 90px)` (86px ở 1440 × 900, 82px ở 1470 × 730, 73px ở 1366 × 650 — **30/11/2026 giảm còn 80% theo yêu cầu người dùng**, cũ `clamp(64px, min(7.5vw, 14vh), 112px)`), lời chào `clamp(21px, min(2.4vw, 4.5vh), 34px)`, dòng ngày 11px (cũ 13px) — vẫn một cỡ, không đổi khi bật / gỡ tiện ích, cụm chữ đứng yên. Cửa sổ hẹp hơn 1021px hoặc thấp hơn 600px: bố cục cũ (lưới mockup, `#view` cuộn dọc khi nhiều ô); điện thoại không đổi. e2e `home-fit-viewport` kiểm 9 cỡ (1280 × 720 → 2560 × 1300, có 1920 × 910) bật đủ 4 ô, 3 việc và 0 việc: không cuộn, không ô nào dưới thanh nhạc, từng phần tử con nằm trọn trong ô. Thanh nhạc thêm `width: max-content` (neo `left: 50%` làm khung chỉ co được nửa màn, cửa sổ 761–1150px dòng nghệ sĩ xuống hàng, thanh cao 89px đè đáy `#view`).
- Xếp hạng (GĐ7): giữ khung `.rankv` (bục 2 · 1 · 3, hàng 4–10, cột phải ba khối `.soft.stat`). Khác mockup: dòng của mình sáng nền (`.drow.on`) và tên có "(bạn)"; ngoài top 10 thì thêm dấu ⋯ rồi dòng "Bạn" (chưa có giờ tháng này → hạng "–"); bục thiếu người thì ô mờ "Còn trống"; chưa ai có giờ học tháng này → câu rỗng + nút "Chọn một khoá để học". Khối biểu đồ ghi "7 ngày gần nhất của bạn" (mockup: "Tuần này"), cột cuối là hôm nay, thêm một dòng "Hôm nay x giờ · Tháng này y giờ"; "· hạng N tháng này" chỉ hiện khi đã có giờ học. Giờ viết một chữ số thập phân kiểu Việt ("1,3 giờ"). Huy hiệu theo yêu cầu sản phẩm (Khởi đầu, Bền bỉ, Người chia sẻ, Tĩnh tâm, Chăm chỉ), không phải bộ của mockup. CSS thêm cuối `screens.css`.
- Tên màn: app gọi là "Góc tịnh tâm" (mockup ghi "Góc chữa lành" — đổi tên ngày 28/11/2026, mockup giữ nguyên). Đường dẫn `/heal` và tên file `healing` không đổi.
- Góc tịnh tâm (GĐ8): bố cục, lớp CSS và chữ giữ đúng mockup (đo khớp từng px ở 1440 và 375). Khác: câu dưới hàng cảm xúc luôn theo mức đang chọn ("Mệt thì nghỉ…" với Mệt / Hơi căng), kể cả sau khi tải lại; lưu lỗi → thông báo nổi. Dòng dưới nút thở (khác mockup, mockup là tổng mọi ngày): lúc nghỉ "Hôm nay bạn đã thở N vòng"; đang thở / vừa dừng "Lần này N vòng thở · hôm nay M" — "lần này" về 0 mỗi lần bấm "Bắt đầu thở", "hôm nay" về 0 khi qua nửa đêm giờ Việt Nam. Tổng mọi ngày chỉ còn dùng cho huy hiệu "Tĩnh tâm". Không thêm CSS mới.
- Ghi chú dán (GĐ8): chữ gợi ý đổi từ "tự lưu trên máy này" thành "Viết gì đó… tự lưu, mở máy khác vẫn thấy." vì ghi chú đã đồng bộ theo tài khoản.
- Đang tải (GĐ10): `<Suspense>` bọc từng khối dữ liệu, `fallback` là khung từ `components/ui/skeletons.tsx` — cùng khung kính và tiêu đề thật của màn, bên trong các thanh mờ `.sk` nhấp nháy nhẹ (`@keyframes skel`; tắt khi `prefers-reduced-motion`). Có `role="status"` + `aria-busy` + `aria-label` "Đang tải …". CSS ở cuối `styles/work.css`. Không dùng `loading.tsx` cấp trang (làm trang 404 trả mã 200). Trang chi tiết (`/courses/[slug]`, `/admin/courses/[id]`, `/learn/…`) kiểm tồn tại / 404 **trước** `<Suspense>`; chỉ các khối phụ phía sau mới có khung tải.
- Ô chọn phòng ban ở `/admin/users` dưới 760px: rộng theo chữ, không bị cắt (`.urow .field.mini select { max-width: 100% }` trong `work.css`).

### Bài thiền theo nhịp thở

Trong Góc tịnh tâm, bài thở đứng đầu trang. Ba bước và thời lượng luôn hiện dưới quả cầu, bước hiện tại có gạch chân màu hổ phách. Nút bắt đầu và dừng ở cùng vị trí; bấm thẳng vào quả cầu cũng bắt đầu / dừng như nút đó (quả cầu là một `<button>`, tên đọc "Quả cầu thở, bấm để bắt đầu / dừng"). Khi bật chế độ giảm chuyển động, quả cầu đứng yên và tên pha vẫn đổi theo nhịp.

Trong lúc thở, quả cầu hiện tên pha và số giây còn lại. Khi dừng, người dùng thấy thời gian của lần thở vừa rồi. Chỉ số vòng hoàn thành được lưu.
