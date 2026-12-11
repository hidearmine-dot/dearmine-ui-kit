import { integer, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "./users";

export const resourceType = pgEnum("resource_type", ["video", "slides", "doc", "sheet", "pdf"]);

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const resourceFolders = pgTable("resource_folders", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  sort: integer("sort").notNull().default(0),
  createdAt: ts("created_at").notNull().defaultNow(),
});

export const resources = pgTable("resources", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  type: resourceType("type").notNull(),
  sourceUrl: text("source_url").notNull(),
  folderId: uuid("folder_id").references(() => resourceFolders.id, { onDelete: "set null" }),
  /** dòng phụ: "18 phút", "12 trang" */
  note: text("note").notNull().default(""),
  /** rỗng = tài liệu mẫu do db:seed nạp, hoặc người tạo đã bị xoá */
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  /** xoá mềm */
  deletedAt: ts("deleted_at"),
  createdAt: ts("created_at").notNull().defaultNow(),
  updatedAt: ts("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const resourcePins = pgTable(
  "resource_pins",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    resourceId: uuid("resource_id")
      .notNull()
      .references(() => resources.id, { onDelete: "cascade" }),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.resourceId] })],
);
