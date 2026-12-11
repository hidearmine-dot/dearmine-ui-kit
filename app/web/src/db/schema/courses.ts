import { sql } from "drizzle-orm";
import { check, date, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { departments, users } from "./users";

export const courseStatus = pgEnum("course_status", ["draft", "published"]);
export const lessonType = pgEnum("lesson_type", ["video", "slides", "doc", "sheet", "quiz"]);
export const assignScope = pgEnum("assign_scope", ["all", "department", "user"]);

const id = () => uuid("id").primaryKey().defaultRandom();
const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const createdAt = () => ts("created_at").notNull().defaultNow();
const updatedAt = () =>
  ts("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const categories = pgTable("categories", {
  id: id(),
  name: text("name").notNull().unique(),
  sort: integer("sort").notNull().default(0),
  createdAt: createdAt(),
});

export const courses = pgTable(
  "courses",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    categoryId: uuid("category_id").references(() => categories.id, { onDelete: "set null" }),
    teacherName: text("teacher_name").notNull().default(""),
    /** 0–359, sinh màu bìa */
    coverHue: integer("cover_hue").notNull().default(30),
    status: courseStatus("status").notNull().default("draft"),
    publishedAt: ts("published_at"),
    /** xoá mềm */
    deletedAt: ts("deleted_at"),
    /** rỗng = khoá mẫu do db:seed nạp, hoặc người tạo đã bị xoá */
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("courses_status_deleted_idx").on(t.status, t.deletedAt)],
);

export const chapters = pgTable(
  "chapters",
  {
    id: id(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    sort: integer("sort").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("chapters_course_sort_idx").on(t.courseId, t.sort)],
);

export const lessons = pgTable(
  "lessons",
  {
    id: id(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    chapterId: uuid("chapter_id")
      .notNull()
      .references(() => chapters.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    type: lessonType("type").notNull(),
    /** link gốc người soạn dán vào; rỗng khi là quiz */
    sourceUrl: text("source_url"),
    minutes: integer("minutes").notNull().default(5),
    /** thứ tự trong CẢ khoá (chương 1 trước chương 2) */
    sort: integer("sort").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("lessons_course_sort_idx").on(t.courseId, t.sort)],
);

export const quizQuestions = pgTable(
  "quiz_questions",
  {
    id: id(),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    question: text("question").notNull(),
    /** mảng chuỗi, 2–6 phần tử; mỗi bài tập tối đa MAX_QUIZ_QUESTIONS câu (kiểm trong action) */
    options: jsonb("options").$type<string[]>().notNull(),
    /** KHÔNG BAO GIỜ gửi về trình duyệt của học viên */
    correctIndex: integer("correct_index").notNull(),
    sort: integer("sort").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("quiz_questions_lesson_sort_idx").on(t.lessonId, t.sort)],
);

export const courseAssignments = pgTable(
  "course_assignments",
  {
    id: id(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    scope: assignScope("scope").notNull(),
    departmentId: uuid("department_id").references(() => departments.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    dueDate: date("due_date", { mode: "string" }),
    assignedBy: uuid("assigned_by")
      .notNull()
      .references(() => users.id),
    lastRemindedAt: ts("last_reminded_at"),
    createdAt: createdAt(),
  },
  (t) => [
    index("course_assignments_course_idx").on(t.courseId),
    check(
      "course_assignments_scope_target_check",
      sql`(${t.scope} = 'all' and ${t.departmentId} is null and ${t.userId} is null)
        or (${t.scope} = 'department' and ${t.departmentId} is not null and ${t.userId} is null)
        or (${t.scope} = 'user' and ${t.userId} is not null and ${t.departmentId} is null)`,
    ),
  ],
);
