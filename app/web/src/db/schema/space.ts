import { boolean, date, integer, jsonb, pgTable, primaryKey, real, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "./users";

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const createdAt = () => ts("created_at").notNull().defaultNow();
const updatedAt = () =>
  ts("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const userSettings = pgTable("user_settings", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  sceneId: text("scene_id").notNull().default("desk-lamp"),
  musicMood: text("music_mood").notNull().default("lofi"),
  musicVolume: real("music_volume").notNull().default(0.6),
  /** tối đa 8 chuỗi */
  youtubeLinks: jsonb("youtube_links").$type<string[]>().notNull().default([]),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Tối đa 30 tờ mỗi người — kiểm trong action. */
export const stickyNotes = pgTable("sticky_notes", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull().default(""),
  x: integer("x").notNull(),
  y: integer("y").notNull(),
  w: integer("w").notNull().default(280),
  h: integer("h").notNull().default(250),
  /** rỗng = kính tối; hoặc một trong 5 mã màu */
  color: text("color").notNull().default(""),
  isOpen: boolean("is_open").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/**
 * RIÊNG TƯ: mọi truy vấn đọc bảng này phải có `where user_id = <người của phiên>`.
 * Admin cũng không được đọc dữ liệu của người khác.
 */
export const healingLogs = pgTable(
  "healing_logs",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** ngày theo giờ Việt Nam (lib/dates.ts) */
    day: date("day", { mode: "string" }).notNull(),
    /** 0–4 */
    mood: smallint("mood"),
    /** tối đa 3 chuỗi */
    gratitude: jsonb("gratitude").$type<string[]>().notNull().default([]),
    breathRounds: integer("breath_rounds").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })],
);
