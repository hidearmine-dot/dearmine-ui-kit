import { sql } from "drizzle-orm";
import { date, index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { courseAssignments, courses } from "./courses";
import { resources } from "./library";
import { users } from "./users";

export const taskColumn = pgEnum("task_column", ["todo", "doing", "done"]);

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const userId = () =>
  uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    title: text("title").notNull(),
    col: taskColumn("col").notNull().default("todo"),
    sort: integer("sort").notNull(),
    dueDate: date("due_date", { mode: "string" }),
    courseId: uuid("course_id").references(() => courses.id, { onDelete: "cascade" }),
    resourceId: uuid("resource_id").references(() => resources.id, { onDelete: "set null" }),
    assignmentId: uuid("assignment_id").references(() => courseAssignments.id, { onDelete: "cascade" }),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("tasks_user_col_sort_idx").on(t.userId, t.col, t.sort),
    // Giao lại cùng một lần giao không sinh việc trùng
    uniqueIndex("tasks_user_assignment_uniq")
      .on(t.userId, t.assignmentId)
      .where(sql`${t.assignmentId} is not null`),
    // Xoá lần giao / xoá khoá (việc xoá theo), đếm việc của một lần giao, đồng bộ cột việc theo khoá
    index("tasks_assignment_idx").on(t.assignmentId),
    index("tasks_course_idx").on(t.courseId),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    /** 'assigned' | 'reminder' */
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    link: text("link").notNull(),
    readAt: ts("read_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    // Đếm thông báo chưa đọc (chạy ở mỗi lần tải trang)
    index("notifications_user_read_created_idx").on(t.userId, t.readAt, t.createdAt.desc()),
    // 20 thông báo gần nhất, đã đọc lẫn chưa đọc
    index("notifications_user_created_idx").on(t.userId, t.createdAt.desc()),
  ],
);
