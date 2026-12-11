import { index, integer, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { courses, lessons } from "./courses";
import { users } from "./users";

export const focusKind = pgEnum("focus_kind", ["focus", "break"]);

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const userId = () =>
  uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });
const lessonId = () =>
  uuid("lesson_id")
    .notNull()
    .references(() => lessons.id, { onDelete: "cascade" });

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    userId: userId(),
    lessonId: lessonId(),
    /** lặp lại từ lessons để gộp theo khoá nhanh */
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    completedAt: ts("completed_at").notNull(),
    /** 0–100, điểm cao nhất; rỗng nếu bài không phải quiz */
    quizScore: integer("quiz_score"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.lessonId] }),
    index("lesson_progress_user_completed_idx").on(t.userId, t.completedAt),
    index("lesson_progress_course_user_idx").on(t.courseId, t.userId),
    // Xoá bài (tiến độ xoá theo), đếm người đã học một bài
    index("lesson_progress_lesson_idx").on(t.lessonId),
    // Xếp hạng tháng: lọc mọi người theo khoảng thời gian
    index("lesson_progress_completed_idx").on(t.completedAt),
  ],
);

export const lessonNotes = pgTable(
  "lesson_notes",
  {
    userId: userId(),
    lessonId: lessonId(),
    body: text("body").notNull().default(""),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [primaryKey({ columns: [t.userId, t.lessonId] })],
);

export const focusSessions = pgTable(
  "focus_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    kind: focusKind("kind").notNull(),
    minutes: integer("minutes").notNull(),
    endedAt: ts("ended_at").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("focus_sessions_user_ended_idx").on(t.userId, t.endedAt)],
);
