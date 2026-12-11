# Kiến trúc hệ thống

## Tổng quan

```
Trình duyệt ──HTTPS──> Caddy ──> web (Next.js, cổng 3000) ──> db (PostgreSQL)
     │                                   │
     │                                   └─ /media/* : nhạc + ảnh nền (thư mục gắn vào container)
     └─ khung nhúng: drive.google.com, docs.google.com, youtube-nocookie.com (tải thẳng từ Google)
```

Bản chạy thật (`https://academy.example.com`) đứng sau **Caddy chung** của VPS DEARMINE (`/opt/shared-caddy`, cũng phục vụ các app khác); `web` và `db` của Academy chạy riêng ở `/opt/academy-app`, `db` nằm trong mạng docker riêng không ra ngoài — xem `docs/deployment-guide.md` mục "VPS dùng chung Caddy".

Một app Next.js duy nhất. Không có dịch vụ nền, không hàng đợi, không lưu file người dùng.

## Hai lớp giao diện

1. **Lớp không gian** — `app/(space)/layout.tsx`, là Client Component bọc ngoài: cảnh nền, dock, cụm trên, thanh nhạc, đồng hồ, bảng nổi, ghi chú dán. Gắn một lần, **không gắn lại khi đổi trang**. Trạng thái nằm trong Zustand (`stores/`).
2. **Lớp trang** — `children` của layout, đổ vào `<main id="view">`. Là Server Component đọc dữ liệu rồi trả HTML.

Thẻ `<audio>` và khung YouTube của "Nhạc của tôi" phải nằm trong lớp không gian để không bị ngắt.

## Đường dẫn

| Đường dẫn | Màn | Ai vào |
|---|---|---|
| `/login` | Đăng nhập | Chưa đăng nhập |
| `/` | Không gian (trang chủ) | Đã đăng nhập |
| `/courses` | Thư viện khoá học | Đã đăng nhập |
| `/courses/[slug]` | Chi tiết khoá | Đã đăng nhập (khoá nháp: Admin) |
| `/learn/[slug]/[lessonId]` | Phòng học | Đã đăng nhập |
| `/library` | Kho học liệu | Đã đăng nhập |
| `/board` | Bảng việc | Đã đăng nhập |
| `/rank` | Xếp hạng + báo cáo | Đã đăng nhập |
| `/heal` | Góc tịnh tâm | Đã đăng nhập |
| `/admin` | Tổng quan quản trị | Admin |
| `/admin/courses`, `/admin/courses/[id]` | Danh sách, soạn khoá | Admin |
| `/admin/library` | Quản lý kho học liệu | Admin |
| `/admin/progress` | Theo dõi tiến độ | Admin |
| `/admin/users` | Người dùng, lời mời, phòng ban | Admin |

`src/proxy.ts` (Next.js 16 đổi tên quy ước `middleware.ts` thành `proxy.ts`, chạy trên Node.js): đọc phiên trong cơ sở dữ liệu ở mỗi yêu cầu; chưa có phiên → `/login`; tài khoản `blocked` → `/login?error=blocked`; có phiên mà vào `/login` → `/`. Bỏ qua `/api/auth/*`, `/_next/static`, `/_next/image`, `/media/*` (nhạc, ảnh nền — màn đăng nhập cũng cần), `favicon.ico`. Kiểm vai Admin làm trong `app/(space)/admin/layout.tsx` bằng `requireAdmin()` (không phải Admin → trang 404).

**Trang 404 và trang lỗi:** `app/(space)/not-found.tsx` (gọi `notFound()` trong trang con, kể cả học viên vào `/admin`) và `app/(space)/error.tsx` (lỗi khi dựng trang, có "Thử lại") nằm trong lớp không gian — dock, cảnh, nhạc giữ nguyên. Đường dẫn không khớp trang nào → `app/not-found.tsx`; lỗi ở layout gốc → `app/global-error.tsx` (tự dựng `<html>`, nạp CSS + font từ `lib/fonts.ts`). Hai trang ngoài lớp vẫn có cảnh nền. Không đặt `loading.tsx` ở nhóm `(space)`: trang bắt đầu stream thì `notFound()` trả mã 200 thay vì 404.

**Phòng học:** `/learn/[slug]/[lessonId]` chỉ mở khi bài thuộc đúng khoá trong đường dẫn (đổi `lessonId` sang bài khoá khác → 404); `lessonId` sai dạng uuid → 404 trước khi hỏi cơ sở dữ liệu. Action `completeLesson`, `submitQuiz`, `saveLessonNote` (`server/actions/learn.ts`) đều kiểm bài thuộc khoá chưa xoá, đã xuất bản (hoặc người gọi là Admin). Bài `quiz` chỉ tính xong qua `submitQuiz` khi đạt ≥ 70%; `completeLesson` từ chối bài tập chưa đạt.

**Quản trị khoá học (GĐ4):** `/admin` chuyển thẳng tới `/admin/courses` (bảng khoá + chủ đề). `/admin/courses/[id]` (id sai dạng uuid hoặc khoá đã xoá mềm → 404) soạn thông tin, chương, bài, câu hỏi, xuất bản. Action trong `server/actions/admin-courses.ts`, `admin-lessons.ts`, `admin-quiz.ts`, `admin-categories.ts` — mọi action bắt đầu bằng `requireAdmin()` (học viên gọi thẳng → lỗi 404, không ghi gì), dùng chung `admin-helpers.ts` (không phải action). Quy tắc:
- "Tạo khoá" sinh khoá nháp có sẵn "Chương 1", ghi `created_by` = Admin. Slug: `lib/slug.ts` (không dấu, ≤ 80 ký tự); rỗng → sinh từ tên; trùng khoá khác → thêm `-2`, `-3`…. Khoá đã xoá mềm không chiếm chỗ: lúc xoá, slug của nó đổi thành `<slug>-da-xoa-<6 ký tự id>`.
- Đường dẫn ở form thông tin khoá: khoá chưa từng đăng thì đường dẫn đi theo tên (kể cả khi đang là bản có `-2`, `-3`… do trùng — `isAutoSlug`) cho tới khi Admin tự sửa ô đường dẫn. Khoá đã đăng (kể cả đang gỡ về nháp) thì đổi tên **không** kéo đường dẫn đổi theo; chỉ đổi khi Admin sửa ô đường dẫn, và form nhắc "Đổi đường dẫn làm link cũ không mở được nữa.".
- **Khoá dòng khoá:** mọi action sửa cấu trúc hay trạng thái của một khoá (`saveLesson`, `addChapter`, `deleteLesson`, `deleteChapter`, `reorderCourse`, `saveQuizQuestion`, `deleteQuizQuestion`, `saveCourseInfo`, `publishCourse`, `deleteCourse`), cùng `assignCourse` và `remindLearners`, mở giao dịch rồi khoá dòng `courses` trước tiên (`lockCourse` / `withCourseLock` ở `admin-helpers.ts`, mức `FOR NO KEY UPDATE`) và đọc lại chương / bài / câu hỏi SAU khi khoá. Nhờ vậy hai tab thêm bài cùng lúc không ra `sort` trùng, và các bước kiểm-rồi-ghi (đủ điều kiện đăng, còn ít nhất một bài, tối đa 100 câu) không bị thao tác khác chen ngang. Thứ tự lấy khoá luôn là: dòng khoá → dòng việc (theo id).
- Thứ tự: mỗi lần thêm / xoá / chuyển chương / kéo thả đều đánh số lại `chapters.sort` 0..n và `lessons.sort` 0..m theo cả khoá (`lib/course-order.ts`). Kéo thả gửi thứ tự của **mọi** chương và bài; thiếu, thừa, lặp, lạ → từ chối. Mọi chỗ đọc xếp theo `sort`, rồi `created_at`, rồi `id`.
- Lưu bài: link phải qua `toEmbed` và hợp loại bài (`lib/lesson-source.ts`); file Drive chỉ được chọn video / slide / tài liệu. Bài tập không có link, tối đa 100 câu hỏi (`MAX_QUIZ_QUESTIONS`, bằng giới hạn số câu trả lời lúc nộp bài).
- Đăng khoá: phải có ít nhất 1 bài và mọi bài tập có ít nhất 1 câu hỏi; `published_at` chỉ đặt lần đầu. Đăng lại khoá đã có lần giao: bù việc + thông báo cho người đang hoạt động thuộc các lần giao mà chưa có việc (người vào lúc khoá ở nháp — `backfillAssignedWork`), rồi đặt lại cột việc theo tiến độ. Gỡ → `draft`, giữ tiến độ; việc gắn khoá ẩn khỏi Bảng việc cho tới khi đăng lại.
- Khoá đang đăng không cho xoá câu hỏi cuối của một bài tập, và không cho xoá bài / chương làm khoá hết sạch bài học được ("Khoá đang đăng cần ít nhất một bài. Gỡ khoá về nháp trước nếu muốn xoá hết nhé.").
- Xoá bài / chương là xoá hẳn tiến độ và ghi chú của các bài đó. Hộp hỏi lại (`components/admin/delete-warnings.ts`) nêu số người đã học — `getCourseForAdmin` đếm từ `lesson_progress`, không đọc ghi chú của ai.
- Xoá khoá → `deleted_at` (xoá mềm, giữ chương, bài, tiến độ). Trong cùng giao dịch: xoá các lần giao của khoá (việc được giao xoá theo), xoá thông báo trỏ tới khoá, đổi slug sang dạng đã xoá.
- **Đồng bộ cột việc** (`syncCourseTasks` ở `task-helpers.ts`, quy tắc `columnAfterSync` ở `lib/task-board.ts`): sau thêm / xoá bài, xoá chương, thêm / xoá câu hỏi ở khoá đang đăng, và khi đăng lại khoá, cột của mọi việc được giao của khoá đó tính lại theo tiến độ thật — xong đủ bài còn lại → Đã xong; đang Đã xong mà khoá có thêm bài → Đang học (chưa xong bài nào → Cần học); không kéo ngược việc người dùng tự đưa sang Đang học.
- Chủ đề: tên duy nhất; xoá chỉ khi không còn khoá (chưa xoá mềm) dùng.

**Kho học liệu (GĐ5):** `/library` (đã đăng nhập) đọc qua `server/queries/library.ts`: tài liệu chưa xoá mềm, đã ghim của **người xem** lên đầu (`resource_pins` lọc theo `user_id` của phiên), link nhúng tính lại bằng `embedForResource` từ link gốc. Lọc thư mục + loại làm ở trình duyệt. Action `togglePin` (`server/actions/library.ts`): `requireUser` → Zod → tài liệu còn → xoá dòng ghim của tôi, không có thì thêm; `user_id` luôn lấy từ phiên. Quản lý: `/admin/library` + `server/actions/admin-library.ts` (`saveResource`, `deleteResource`, `createFolder`, `renameFolder`, `reorderFolders`, `deleteFolder`) — mọi action bắt đầu bằng `requireAdmin()`. Quy tắc:
- Lưu tài liệu: link phải qua `toEmbed` và hợp loại (`lib/resource-source.ts`, cùng khuôn `lib/lesson-source.ts`); link YouTube / Slides / Docs / Sheets tự biết loại; file Drive chỉ được chọn PDF / Slide / Video. Lưu link gốc người dùng dán, không lưu link nhúng. Thư mục có thể rỗng (`folder_id` null).
- Xoá tài liệu là xoá mềm (`deleted_at`); dòng ghim giữ lại nhưng không ai thấy. Thư mục: tên duy nhất; xoá chỉ khi không còn tài liệu (chưa xoá mềm) nằm trong.
- Sắp xếp danh sách: đã ghim lên đầu, rồi `updated_at` mới nhất trước, rồi tên. Không có cột sắp xếp riêng cho tài liệu.
- Màn Admin có hàng chip chuyển màn (`admin/layout.tsx` + `components/admin/admin-nav.tsx`): Khoá học · Kho học liệu · Tiến độ · Người dùng.

**Giao khoá, bảng việc, thông báo, người dùng (GĐ6):**
- **Giao khoá** — khối "Giao khoá" ở `/admin/courses/[id]`, action `assignCourse` (`server/actions/admin-assignments.ts`): `requireAdmin` → Zod (mỗi phạm vi đúng một đích; hạn là ngày có thật, không ở quá khứ) → **một giao dịch**: khoá dòng khoá (`lockCourse`, `for no key update`, nên hai lần giao / nhắc / sửa cấu trúc cùng khoá chạy lần lượt) → khoá phải đã đăng → tìm lần giao cùng (khoá, phạm vi, đích), chưa có thì tạo, có rồi thì cập nhật hạn → tạo việc + thông báo cho người đang hoạt động thuộc phạm vi mà **chưa có việc được giao của khoá này** → tính lại hạn. Hàm dùng chung nằm ở `server/actions/assignment-helpers.ts` (không phải action): `createAssignedWork`, `syncAssignedWorkForUser`, `backfillAssignedWork`, `refreshAssignedDueDates`.
- **Một người, một khoá, một việc:** thuộc nhiều lần giao của cùng khoá (cả công ty + phòng ban) vẫn chỉ một việc; hạn trên việc = hạn gần nhất trong các lần giao đang áp dụng (cùng cách tính với cột "Hạn" ở bảng tiến độ). Cột ban đầu theo tiến độ đã có (chưa học → Cần học, học dở → Đang học, đủ bài → Đã xong). Chỉ mục duy nhất `(user_id, assignment_id)` chặn việc trùng khi hai yêu cầu chạy cùng lúc.
- **Bù việc cho một người** (`syncAssignedWorkForUser`, chạy lại nhiều lần không sinh trùng): gọi ở sự kiện `createUser` của Auth.js (đăng nhập lần đầu — `lib/auth-events.ts`), khi Admin đổi phòng ban, khi Admin mở khoá. Bỏ qua người đang bị khoá và khoá chưa đăng / đã xoá (khoá nháp được bù cho mọi người lúc đăng lại — `backfillAssignedWork` trong `publishCourse`). Lỗi bù việc lúc đăng nhập lần đầu không chặn đăng nhập (ghi log; Admin bấm "Giao lại" là bù được).
- **Bảng việc** `/board` (`server/queries/work.ts`, `server/actions/tasks.ts`): mọi câu đọc / ghi kèm `user_id` của phiên — việc của người khác coi như không tồn tại. `moveTask` nhận (việc, cột, vị trí), khoá các dòng việc của tôi rồi đánh số lại cột đích (`lib/task-board.ts`). Việc gắn khoá đang nháp hoặc đã xoá không hiện ở Bảng việc lẫn "Việc hôm nay" của trang chủ, và không tham gia lúc tính vị trí kéo thả (điều kiện chung `VISIBLE_TASK` ở `server/queries/work.ts`); khoá đăng lại thì việc hiện lại. Việc do giao khoá sinh ra không xoá được. Mỗi người tối đa 200 việc. `addResourceTask` ("Thêm vào việc cần học") không thêm trùng khi tài liệu đó đang có việc chưa xong.
- **Nối tiến độ:** `completeLesson` và `submitQuiz` (khi đạt) ghi `lesson_progress` và chuyển cột các việc gắn khoá đó trong cùng một giao dịch: xong cả khoá → Đã xong; chưa thì việc đang ở Cần học → Đang học (không kéo ngược việc người dùng đã tự chuyển). Chiều ngược lại — Admin đổi số bài của khoá — do `syncCourseTasks` lo (xem "Đồng bộ cột việc" ở mục Quản trị khoá học).
- **Thông báo:** chuông nằm trong lớp không gian (layout không chạy lại khi đổi trang) nên `components/shell/notification-bell.tsx` tự gọi action `loadNotifications` khi đổi trang, khi quay lại tab, khi mở bảng; layout chỉ đưa số chưa đọc lúc tải trang. `openNotification` đánh dấu đã đọc rồi trả link — chỉ nhận đường dẫn trong app (`isInternalLink`). Link lưu theo đường dẫn khoá lúc gửi; `saveCourseInfo` sửa link các thông báo cũ khi đường dẫn khoá đổi; `deleteCourse` xoá các thông báo trỏ tới khoá vừa xoá.
- **Tiến độ** `/admin/progress?course=…&dept=…&page=…` (`server/queries/admin-progress.ts`): người đang hoạt động được giao × % × hạn, 50 dòng mỗi trang. `remindLearners`: tối đa một lần mỗi 24 giờ **cho mỗi khoá** (mốc = lần nhắc mới nhất trong mọi lần giao của khoá; kiểm và ghi mốc trong giao dịch đã khoá dòng khoá), chỉ gửi cho người chưa đủ 100%.
- **Người dùng** `/admin/users?page=…` (`server/actions/admin-users.ts`, `admin-departments.ts`): mời email (lưu chữ thường; trùng → báo lỗi), xoá lời mời, đổi vai, đổi phòng ban, khoá / mở khoá, quản lý phòng ban. Quy tắc chặn ở `lib/user-admin-rules.ts`: Admin không tự hạ vai, không tự khoá; không hạ vai / khoá Admin đang hoạt động cuối cùng — kiểm trong giao dịch đã khoá các dòng Admin đang hoạt động, nên hai Admin hạ vai nhau cùng lúc vẫn còn một Admin. **Vai chỉ đổi ở màn này.** Xoá lời mời: Auth.js xét lại danh sách cho phép ở mỗi lần đăng nhập, nên người đó không đăng nhập lại được sau khi phiên hết hạn (trừ email thuộc miền công ty) — hộp hỏi lại nói rõ điều này; Admin không tự xoá lời mời của mình. Xoá phòng ban: chặn khi còn người hoặc còn lời mời chưa vào; các lần giao cho riêng phòng đó xoá theo. Việc của người đã rời phòng mà vẫn được giao khoá qua lần giao khác (cả công ty, giao riêng, phòng ban hiện tại) được chuyển sang lần giao đó trước khi xoá (`replacementAssignment` ở `lib/assignment-rules.ts`), rồi tính lại hạn; người không còn lần giao nào áp dụng thì việc xoá theo.
- **`users.last_seen_at`:** `getCurrentUser()` gọi `touchLastSeen` — ghi tối đa một lần mỗi 10 phút cho mỗi người (điều kiện nằm cả trong câu UPDATE), không đổi `updated_at`. Phiên mang thêm `lastSeenAt` để khỏi tốn một truy vấn mỗi yêu cầu.
- **Kéo thả trong vùng zoom:** `#view > *` phóng 1,12 / 1,24 trên màn rộng; dnd-kit tính bằng px màn hình nên `transform` phải chia lại hệ số zoom (`lib/css-zoom.ts`, dùng ở bảng việc và `components/admin/sortable.tsx`).
**Góc tịnh tâm:** chỉ `server/queries/healing.ts` (`getMyHealingToday`, `getMyBreathRoundsTotal`) và `server/actions/healing.ts` (`saveHealingLog`, `addBreathRounds`) chạm `healing_logs`. Các hàm này **không nhận user id** từ ngoài mà tự gọi `requireUser()` — không có cách gọi sang dữ liệu người khác, kể cả Admin. Trang `/heal` truyền xuống `ownerId` (người của phiên lúc dựng trang); hai action so nó với người của phiên, lệch (tab cũ sau khi đổi tài khoản) thì từ chối và trình duyệt tải lại — không ghi chữ của người trước vào tài khoản người sau. `ownerId` chỉ để so, không dùng để lọc hay ghi. `saveHealingLog` ghi đè bản của hôm nay (giờ VN) và từ chối nếu form mở từ hôm trước (đã qua nửa đêm). Huy hiệu "Tĩnh tâm" (GĐ7) đọc qua `getMyBreathRoundsTotal()`. Log lỗi của các action này và của action ghi chú dán chỉ ghi tên + mã lỗi (`lib/safe-error.ts`), vì lỗi cơ sở dữ liệu kèm tham số câu lệnh.

## Phân quyền

Kiểm ở máy chủ, trong từng query và action. Giao diện ẩn nút chỉ là phụ.

| Dữ liệu | Học viên | Admin |
|---|---|---|
| Khoá đã xuất bản, chương, bài | đọc | đọc, ghi |
| Khoá nháp | không | đọc, ghi |
| Đáp án đúng của quiz | **không bao giờ gửi về trình duyệt**; chấm ở máy chủ | đọc, ghi |
| Tiến độ, ghi chú bài, việc, ghi chú dán, cài đặt, ghim | chỉ của mình | tiến độ của mọi người: đọc; còn lại chỉ của mình |
| Dữ liệu tịnh tâm | chỉ của mình | chỉ của mình |
| Kho học liệu | đọc | đọc, ghi |
| Người dùng, lời mời, phòng ban, giao khoá | đọc tên + phòng ban của người trong bảng xếp hạng | đọc, ghi |
| Thông báo | chỉ của mình | chỉ của mình; được tạo cho người khác qua giao khoá / nhắc học |

`lib/auth.ts` phải có:
- `requireUser()` → người dùng hiện tại; không có hoặc `blocked` thì chuyển `/login`.
- `requireAdmin()` → như trên, vai khác `admin` thì `notFound()`.

## Đăng nhập

- Auth.js, nhà cung cấp Google, phiên lưu trong bảng `sessions`.
- Callback `signIn`: lấy email (chữ thường) → cho vào nếu miền thuộc `ALLOWED_EMAIL_DOMAINS` (khớp nguyên miền, không tính miền con), hoặc có trong `invites`, hoặc nằm trong `ADMIN_EMAILS` (để Admin đầu tiên vào được khi chưa ai mời); ngược lại trả về `/login?error=not-invited`. Email Google chưa xác minh → từ chối. Tài khoản `blocked` → `/login?error=blocked`. Quy tắc là hàm thuần trong `lib/access-rules.ts` (có test).
- Sự kiện tạo người dùng (`onUserCreated` trong `lib/auth-events.ts`): gán vai `admin` nếu email thuộc `ADMIN_EMAILS`; nếu có lời mời thì lấy `department_id` từ lời mời; rồi sinh việc + thông báo của các khoá đã giao cho cả công ty và cho phòng ban đó.
- Callback `session`: gắn `id`, `role`, `status`, `departmentId`, `lastSeenAt` vào phiên (đọc lại từ bảng `users` ở mỗi lần đọc phiên, nên đổi vai / khoá có hiệu lực ngay lần tải trang kế).
- Vào / ra bằng Server Action trong `server/actions/auth.ts` (`signInWithGoogle`, `signOutAction`). Không có đường đăng nhập nào khác.

## Xử lý link (`lib/embed-url.ts`)

Một hàm thuần `toEmbed(rawUrl): { kind, embedUrl, openUrl } | null`, có test đầy đủ. Chỉ nhận các máy chủ dưới đây; còn lại trả `null`.

| Link dán vào | `kind` | Link nhúng |
|---|---|---|
| `youtube.com/watch?v=ID`, `youtu.be/ID`, `/shorts/ID`, `/live/ID`, `music.youtube.com/watch?v=ID` | `video` | `https://www.youtube-nocookie.com/embed/ID?rel=0` |
| `youtube.com/playlist?list=L` hoặc có `&list=L` | `video` | `…/embed/videoseries?list=L` hoặc `…/embed/ID?list=L` |
| `docs.google.com/presentation/d/ID/…` | `slides` | `https://docs.google.com/presentation/d/ID/embed?start=false&loop=false` |
| `docs.google.com/document/d/ID/…` | `doc` | `https://docs.google.com/document/d/ID/preview` |
| `docs.google.com/spreadsheets/d/ID/…` | `sheet` | `https://docs.google.com/spreadsheets/d/ID/preview` |
| `drive.google.com/file/d/ID/…`, `drive.google.com/open?id=ID` | `file` | `https://drive.google.com/file/d/ID/preview` |

Quy tắc:
- `ID` phải khớp `^[\w-]{6,128}$`. Chuẩn hoá: bỏ `www.`, `m.`, thêm `https://` nếu thiếu. Phần phân tích YouTube đã có sẵn trong `mockup/js/my-music.js` — chuyển sang dùng lại.
- Docs / Sheets / Slides / Drive: bỏ cặp `u/<số>` (Google thêm khi đăng nhập nhiều tài khoản) ở bất kỳ vị trí nào trước khi so — `document/u/0/d/ID`, `u/1/document/d/ID`, `file/u/0/d/ID`, `u/0/open?id=ID`. Bảng tra loại tài liệu là `Map` (tên như `constructor`, `__proto__` không bao giờ khớp).
- Giữ tham số an toàn, lọc bằng regex: `resourcekey` của Drive (`^[\w-]{1,128}$`) → `…/preview?resourcekey=K` và `…/view?resourcekey=K`; mốc giờ YouTube `t` / `start` (`90`, `30s`, `1h2m3s`; 1 giây … 24 giờ, chỉ khi có video lẻ) → nhúng `&start=N`, mở tab mới `&t=Ns`. Giá trị sai khuôn thì bỏ qua, link vẫn dùng được.
- Hiển thị: bài học / tài liệu loại **video** dùng file Drive vẫn hiện khung video tối (`embedForLesson` trong `lib/lesson-source.ts`, `embedForResource` trong `lib/resource-source.ts`).
- `openUrl` (nút "Mở trong tab mới") dựng lại từ ID, không dùng nguyên link dán vào: YouTube `youtube.com/watch?v=ID` (hoặc `/playlist?list=L`), Docs / Sheets / Slides `…/d/ID/edit`, Drive `drive.google.com/file/d/ID/view`. Từ chối thêm: link có tên đăng nhập / mật khẩu hoặc cổng lạ, `docs.google.com/…/d/e/…` (bản "xuất bản lên web"), thư mục Drive.
- `kind = file` (file trên Drive) không biết là PDF, PowerPoint hay video → Admin chọn loại bài bằng tay; các `kind` khác tự điền loại.
- Cơ sở dữ liệu chỉ lưu **link gốc** (`source_url`). Link nhúng tính lại mỗi lần hiển thị → đổi quy tắc không phải sửa dữ liệu.
- Khung nhúng (bài học, kho học liệu, bảng "Nhạc của tôi"): `<iframe sandbox="allow-scripts allow-same-origin allow-popups allow-presentation" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" loading="lazy">`.

**Điều kiện từ phía Google Drive** (ghi vào hướng dẫn cho Admin): file phải bật chia sẻ "Bất kỳ ai có đường liên kết – Người xem", hoặc "Mọi người trong tổ chức" nếu cả công ty dùng chung Google Workspace. Không bật thì khung nhúng hiện trang xin quyền.

## Bảo mật

CSP đầy đủ dựng trong `web/security-headers.ts` (có test); dòng dưới là yêu cầu tối thiểu. Thực tế còn có `form-action` (gồm `https://accounts.google.com`), `object-src 'none'`, `base-uri`, `img-src` (gồm `https://*.googleusercontent.com`), `media-src`, header `X-Frame-Options: DENY`; script / style dùng `'unsafe-inline'` (không nonce). HSTS đặt ở Caddy (`deploy/Caddyfile`: 6 tháng; bản chạy thật dùng đoạn `(common)` của Caddyfile chung trên VPS: 1 năm).

- Header trong `next.config`: `Content-Security-Policy` với `frame-src` chỉ gồm `https://www.youtube-nocookie.com https://docs.google.com https://drive.google.com`; `frame-ancestors 'none'`; `X-Content-Type-Options: nosniff`; `Referrer-Policy: strict-origin-when-cross-origin`.
- Server Action đã có chống giả mạo yêu cầu của Next.js; không tắt.
- Giới hạn độ dài mọi trường chữ bằng Zod (tên ≤ 200, ghi chú ≤ 20 000 ký tự, link ≤ 2 000).
- Cookie phiên: `Secure`, `HttpOnly`, `SameSite=Lax` (mặc định của Auth.js khi chạy HTTPS).
- Không ghi email, nội dung ghi chú, dữ liệu tịnh tâm vào log. Lỗi của Drizzle mang theo cả câu SQL lẫn tham số (email được mời, tên việc, câu hỏi…), nên action ghi log lỗi qua `safeErrorInfo` (`lib/safe-error.ts`, chỉ tên + mã lỗi): các action quản trị `server/actions/admin-*.ts`, Bảng việc `tasks.ts`, Góc tịnh tâm, ghi chú dán. Next 16 mặc định in tham số mỗi lần gọi Server Action ra terminal lúc `next dev`, nên `next.config.ts` đặt `logging.serverFunctions: false` (đã kiểm: `next dev` và `next start` không in tham số). Sửa `next.config.ts` thì giữ dòng này.

## Đồng bộ trạng thái "không gian"

- Nguồn hiển thị tức thì: Zustand `persist` → localStorage.
- Khi đăng nhập xong: tải `user_settings` và `sticky_notes` từ máy chủ, ghi đè vào store nếu bản máy chủ mới hơn (`updated_at`).
- Khi người dùng đổi: cập nhật store ngay, sau 1 giây không thao tác thì gọi action lưu. Lưu lỗi → thử lại lần kế, không chặn giao diện.
- Cách làm (GĐ8): `app/(space)/layout.tsx` gọi `getMySpace(user)` (`server/queries/space.ts`) và đưa xuống `SpaceShell`; `components/shell/use-space-sync.ts` so một lần sau khi đọc localStorage, rồi theo dõi store để lưu. Hai phần đồng bộ riêng: **cài đặt** (cảnh, tâm trạng nhạc, âm lượng, 8 link YouTube → `user_settings`) và **ghi chú dán** (→ `sticky_notes`). Bài đang phát, mức tiếng nền, bảng đang mở, tiện ích trang chủ (`homeWidgets`) chỉ lưu ở máy (vẫn theo `ownerId`: đổi tài khoản hay đăng xuất thì về mặc định).
- Mỗi phần giữ trong localStorage `{ dirty, changedAt, serverAt }` (`lib/space-sync.ts`, có test). Lúc mở: có thay đổi chưa lưu và mới hơn bản máy chủ → đẩy lên; cũ hơn → lấy bản máy chủ; không có thay đổi chưa lưu mà bản máy chủ khác lần đồng bộ trước → lấy bản máy chủ. So `changedAt` (giờ trình duyệt) với `updated_at` (giờ máy chủ) chỉ xảy ra khi có thay đổi chưa kịp lưu; lệch đồng hồ vài giây có thể chọn sai bản trong ca hiếm đó.
- localStorage ghi `ownerId`. Trình duyệt trước đó dùng tài khoản khác → bỏ hết dữ liệu không gian trong máy, lấy bản máy chủ của người đang đăng nhập; không bao giờ đẩy dữ liệu của người trước sang tài khoản mới. Dữ liệu từ trước GĐ8 (store bản 1, chưa gắn ai) → máy chủ trống thì đẩy lên, máy chủ đã có thì máy chủ thắng.
- `saveStickyNotes` thay **cả danh sách** của người gọi trong một giao dịch (xoá hết rồi chèn lại, `created_at` tăng 1ms theo thứ tự); mã tờ do máy chủ sinh, không nhận mã từ trình duyệt. `updated_at` của phần ghi chú = `updated_at` lớn nhất (không còn tờ nào = 0). Hai action không `revalidatePath` vì không trang nào vẽ dữ liệu này ở máy chủ ngoài lần nạp đầu.
- Hai chốt chặn ở `saveUserSettings` / `saveStickyNotes` (sửa sau lượt soát GĐ8): (1) trình duyệt gửi kèm `ownerId` (chủ dữ liệu trong store); khác user id của phiên — tab mở từ tài khoản trước, cookie đã đổi — thì từ chối (`reason: "owner"`) và trình duyệt tải lại trang. `ownerId` chỉ để so, không dùng để lọc hay ghi. (2) Gửi kèm `baseAt` = `serverAt` của lần đồng bộ trước; trong giao dịch (khoá dòng `users` của chính người đó bằng `for no key update`), nếu bản hiện tại trên máy chủ khác `baseAt` thì không ghi, trả `reason: "conflict"` cùng bản máy chủ để trình duyệt áp vào + thông báo nổi "…vừa đổi ở máy khác. Mình đã lấy bản mới nhất." (thay đổi chưa lưu của tab đó bị bỏ). Lúc mở app mà bản máy này thắng thì `baseAt` lấy theo bản vừa nạp. Lưu lỗi khác → thông báo nổi một lần cho tới khi lưu lại được.
- Đăng xuất (chốt 23/11/2026): nút "Đăng xuất" ở `user-menu.tsx` gọi `flushAndClearSpace()` trước — gửi nốt phần chưa lưu (chờ tối đa 2 giây, quá thì bỏ), đưa store về mặc định, xoá `dm-space` khỏi localStorage — rồi mới gọi `signOutAction`. Màn đăng nhập đọc lại store nên có thể ghi lại một bản mặc định (cảnh mặc định, không ghi chú, không link, không chủ). Đồng hồ tập trung không lưu localStorage.
- Đồng hồ tập trung chỉ chạy ở trình duyệt; hết một phiên tập trung mới gọi action ghi `focus_sessions`.

## Dữ liệu tĩnh trong code

`web/src/data/`: `scenes.ts` (12 ảnh + 4 tranh vẽ), `music.ts` (3 tâm trạng, 16 bài), `ambient-sounds.ts`, `quotes.ts`. Chép từ `mockup/js/scenes.js`, `mockup/js/data.js`. Không đưa vào cơ sở dữ liệu ở bản 1.
