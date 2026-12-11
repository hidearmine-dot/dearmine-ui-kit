# Cơ sở dữ liệu

PostgreSQL. Viết bằng Drizzle trong `web/src/db/schema/`. Mọi bảng có `id uuid` mặc định `gen_random_uuid()` (trừ bảng ghi rõ khoá khác), `created_at timestamptz default now()`. Bảng sửa được có thêm `updated_at`.

Ký hiệu: `→ bảng` là khoá ngoại; **(xoá theo)** = `on delete cascade`; `?` = cho phép rỗng.

## Kiểu liệt kê

| Tên | Giá trị |
|---|---|
| `user_role` | `admin`, `learner` |
| `user_status` | `active`, `blocked` |
| `course_status` | `draft`, `published` |
| `lesson_type` | `video`, `slides`, `doc`, `sheet`, `quiz` |
| `resource_type` | `video`, `slides`, `doc`, `sheet`, `pdf` |
| `assign_scope` | `all`, `department`, `user` |
| `task_column` | `todo`, `doing`, `done` |
| `focus_kind` | `focus`, `break` |

## Người dùng — `schema/users.ts`

**users** (Auth.js adapter dùng bảng này; thêm cột riêng)
`id`, `email text unique` (chữ thường), `name text`, `image text?`, `email_verified timestamptz?`, `role user_role default 'learner'`, `status user_status default 'active'`, `department_id → departments?` (xoá phòng ban thì đặt rỗng), `last_seen_at timestamptz?`

**accounts**, **sessions**, **verification_tokens** — đúng theo yêu cầu của Drizzle adapter của Auth.js. Đọc tài liệu adapter để lấy cấu trúc chính xác, không tự chế.
Đã viết theo `@auth/drizzle-adapter` 1.11 (`lib/pg.js`): ba bảng này **không có** `id` / `created_at`; khoá chính lần lượt là `(provider, provider_account_id)`, `session_token`, `(identifier, token)`; `user_id uuid → users` (xoá theo). Tên cột snake_case, tên thuộc tính trong code giữ như adapter đòi (`sessionToken`, `userId`, `providerAccountId`…).

**departments**: `name text unique`, `sort int default 0`

**invites**: `email text unique` (chữ thường), `department_id → departments?`, `invited_by → users`

## Khoá học — `schema/courses.ts`

**categories**: `name text unique`, `sort int default 0`

**courses**
`slug text unique`, `title text`, `description text default ''`, `category_id → categories?`, `teacher_name text default ''`, `cover_hue int default 30` (0–359, sinh màu bìa), `status course_status default 'draft'`, `published_at timestamptz?`, `deleted_at timestamptz?` (xoá mềm), `created_by → users?` (rỗng = khoá mẫu do seed nạp; xoá người tạo thì đặt rỗng)
Chỉ mục: `(status, deleted_at)`.
Xoá mềm (`deleteCourse`) đổi luôn `slug` thành `<slug cũ>-da-xoa-<6 ký tự đầu của id>` (`deletedSlug` ở `lib/slug.ts`): cột `slug` duy nhất trên cả bảng, khoá đã xoá phải nhả đường dẫn thì khoá sau mới dùng lại được. Cùng lúc đó các `course_assignments` của khoá bị xoá hẳn (việc được giao xoá theo) và thông báo có `link` trỏ tới khoá bị xoá; chương, bài, tiến độ vẫn giữ.

**chapters**: `course_id → courses` (xoá theo), `title text`, `sort int`
Chỉ mục: `(course_id, sort)`.

**lessons**
`course_id → courses` (xoá theo), `chapter_id → chapters` (xoá theo), `title text`, `type lesson_type`, `source_url text?` (rỗng khi là quiz), `minutes int default 5`, `sort int`
Chỉ mục: `(course_id, sort)`. `sort` là thứ tự trong cả khoá (chương 1 trước chương 2) để tìm bài trước / sau bằng một truy vấn.
`sort` của chương, bài, câu hỏi không có ràng buộc duy nhất: mọi action sửa cấu trúc khoá khoá dòng `courses` trước (`lockCourse`) nên không sinh `sort` trùng; mọi chỗ đọc vẫn xếp thêm `created_at`, `id` làm khoá phụ để thứ tự luôn cố định.
Xoá bài / chương là xoá hẳn: `lesson_progress`, `lesson_notes`, `quiz_questions` của bài xoá theo (giờ học, chuỗi ngày, xếp hạng của người đã học tụt theo) — hộp hỏi lại ở màn soạn nêu số người đã học.

**quiz_questions**: `lesson_id → lessons` (xoá theo), `question text`, `options jsonb` (mảng chuỗi, 2–6 phần tử), `correct_index int`, `sort int`
Chỉ mục: `(lesson_id, sort)`. Mỗi bài tập tối đa 100 câu (`MAX_QUIZ_QUESTIONS`, kiểm trong `saveQuizQuestion`) — khớp giới hạn số câu trả lời lúc nộp bài.

**course_assignments**
`course_id → courses` (xoá theo), `scope assign_scope`, `department_id → departments?` (xoá theo), `user_id → users?` (xoá theo), `due_date date?`, `assigned_by → users`, `last_reminded_at timestamptz?`
Chỉ mục: `(course_id)`.
Ràng buộc: `scope='department'` thì có `department_id`; `scope='user'` thì có `user_id`; `scope='all'` thì cả hai rỗng.

## Tiến độ — `schema/progress.ts`

**lesson_progress**: khoá chính `(user_id, lesson_id)`; `user_id → users` (xoá theo), `lesson_id → lessons` (xoá theo), `course_id → courses` (xoá theo, lặp lại để gộp nhanh), `completed_at timestamptz`, `quiz_score int?` (0–100, điểm cao nhất)
Chỉ mục: `(user_id, completed_at)`, `(course_id, user_id)`, `(lesson_id)` (xoá bài, đếm người đã học một bài), `(completed_at)` (xếp hạng tháng).

**lesson_notes**: khoá chính `(user_id, lesson_id)`; `body text default ''`, `updated_at`

**focus_sessions**: `user_id → users` (xoá theo), `kind focus_kind`, `minutes int`, `ended_at timestamptz`
Chỉ mục: `(user_id, ended_at)`.

## Kho học liệu — `schema/library.ts`

**resource_folders**: `name text unique`, `sort int default 0`

**resources**: `title text`, `type resource_type`, `source_url text`, `folder_id → resource_folders?`, `note text default ''` (dòng phụ: "18 phút", "12 trang"), `created_by → users?` (rỗng = tài liệu mẫu do seed nạp; xoá người tạo thì đặt rỗng), `deleted_at timestamptz?`

**resource_pins**: khoá chính `(user_id, resource_id)`, cả hai xoá theo.

## Việc và thông báo — `schema/work.ts`

**tasks**
`user_id → users` (xoá theo), `title text`, `col task_column default 'todo'`, `sort int`, `due_date date?`, `course_id → courses?` (xoá theo), `resource_id → resources?` (đặt rỗng), `assignment_id → course_assignments?` (xoá theo)
Chỉ mục: `(user_id, col, sort)`, `(assignment_id)`, `(course_id)`. Duy nhất: `(user_id, assignment_id)` khi `assignment_id` khác rỗng — để giao lại không sinh việc trùng.
Quy ước ghi (GĐ6, kiểm trong code, không đổi bảng): mỗi (khoá, phạm vi, đích) chỉ có một dòng `course_assignments` — giao lại thì cập nhật `due_date` của dòng cũ; mỗi người chỉ có **một** việc được giao cho mỗi khoá dù thuộc nhiều lần giao, `due_date` của việc = hạn gần nhất trong các lần giao đang áp dụng cho người đó; `sort` đánh 0..n trong từng cột của từng người; việc tự thêm có `course_id`, `resource_id`, `assignment_id` đều rỗng; việc thêm từ Kho học liệu có `resource_id`. `last_reminded_at` ghi cùng một mốc cho mọi lần giao của khoá mỗi khi nhắc.
Quy ước thêm (đợt sửa sau rà soát, kiểm trong code): `assignment_id` của việc là lần giao ĐẦU TIÊN sinh ra nó — khi lần giao đó sắp mất vì xoá phòng ban, việc được chuyển sang lần giao khác của cùng khoá còn áp dụng cho người đó (không còn lần nào thì việc xoá theo). `col` của việc được giao đi theo tiến độ thật: ngoài lúc học viên xong bài, nó được đặt lại (`syncCourseTasks`) mỗi khi Admin thêm / xoá bài, xoá chương, thêm / xoá câu hỏi ở khoá đang đăng, và khi đăng lại khoá. Việc gắn khoá đang nháp hoặc đã xoá vẫn nằm trong bảng nhưng không hiện ở Bảng việc / "Việc hôm nay" (`VISIBLE_TASK` ở `server/queries/work.ts`).

**notifications**: `user_id → users` (xoá theo), `kind text` (`assigned`, `reminder`), `title text`, `body text default ''`, `link text`, `read_at timestamptz?`
Chỉ mục: `(user_id, read_at, created_at desc)` (đếm chưa đọc), `(user_id, created_at desc)` (20 thông báo gần nhất).

## Không gian cá nhân — `schema/space.ts`

**user_settings**: khoá chính `user_id → users` (xoá theo); `scene_id text default 'desk-lamp'`, `music_mood text default 'lofi'`, `music_volume real default 0.6`, `youtube_links jsonb default '[]'` (tối đa 8 chuỗi), `updated_at`

**sticky_notes**: `user_id → users` (xoá theo), `body text default ''`, `x int`, `y int`, `w int default 280`, `h int default 250`, `color text default ''` (rỗng = kính tối; hoặc một trong 5 mã màu), `is_open bool default true`, `updated_at`
Giới hạn 30 tờ mỗi người (kiểm trong action).

**healing_logs**: khoá chính `(user_id, day)`; `user_id → users` (xoá theo), `day date` (giờ Việt Nam), `mood smallint?` (0–4), `gratitude jsonb default '[]'` (tối đa 3 chuỗi), `breath_rounds int default 0`, `updated_at`
**Riêng tư:** không có truy vấn nào đọc bảng này mà thiếu `where user_id = <người của phiên>`. Riêng huy hiệu "Tĩnh tâm" chỉ đọc tổng `breath_rounds` của chính người đó.

## Công thức tính (viết trong `server/queries/`)

| Số | Cách tính |
|---|---|
| % tiến độ khoá của tôi | `count(lesson_progress của tôi trong khoá) / count(lessons của khoá)` |
| Khoá đã xong | khoá đã xuất bản có số bài > 0 và tôi xong đủ số bài |
| Giờ học trong khoảng | `sum(lessons.minutes)` qua `lesson_progress.completed_at` trong khoảng, chia 60 |
| Xếp hạng tháng | giờ học tháng hiện tại (giờ VN) giảm dần, rồi số khoá đã xong giảm dần; chỉ người `active` |
| Chuỗi ngày | tập ngày (giờ VN) có `lesson_progress.completed_at` hoặc `focus_sessions` loại `focus`; đếm lùi liên tiếp từ hôm nay (nếu hôm nay chưa có thì từ hôm qua) |
| Khoá được giao cho tôi | `course_assignments` có `scope='all'`, hoặc `department_id` = phòng ban tôi, hoặc `user_id` = tôi |
| Điểm bài tập trung bình | trung bình `quiz_score` khác rỗng của tôi |

## Dữ liệu mẫu (`db/seed.ts`)

Lấy từ `mockup/js/data.js`: 6 chủ đề, 8 khoá (kèm chương, bài), 5 thư mục + 14 tài liệu, 5 phòng ban.
Link mẫu: dùng một link YouTube và một link Google Slides công khai bất kỳ làm `source_url` cho bài mẫu; mỗi bài `quiz` có 3 câu hỏi.
Đang dùng (`db/seed-data.ts`, đều công khai): phim mở Big Buck Bunny trên YouTube cho bài `video`; ba file ví dụ của Google cho `slides`, `doc`, `sheet`. Tài liệu loại `pdf` tạm trỏ tới file Docs mẫu. Phòng ban mẫu: Nghiên cứu, PPC, Thiết kế, Nội dung, Vận hành.
Seed phải chạy lại nhiều lần được (kiểm tồn tại theo `slug` / `name` trước khi thêm). Không tạo người dùng giả — người dùng sinh ra khi đăng nhập thật.
