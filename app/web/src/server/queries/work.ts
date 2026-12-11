import { and, asc, count, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { courses, notifications, resources, tasks } from "@/db/schema";
import type { CurrentUser } from "@/lib/auth";
import type { TaskColumn } from "@/lib/task-board";

// Hàm ĐỌC cho Bảng việc và chuông thông báo. Mọi truy vấn lọc theo `user_id` của người gọi: mỗi người chỉ thấy việc và thông báo của mình.

export type BoardTask = {
  id: string;
  title: string;
  col: TaskColumn;
  dueDate: string | null;
  /** việc do giao khoá sinh ra: không xoá được */
  assigned: boolean;
  /** dòng nhỏ dưới tên việc + nơi bấm tới (null = không có link) */
  source: { label: string; href: string | null };
};

/**
 * Điều kiện SQL "việc này hiện trên bảng": việc không gắn khoá, hoặc khoá của nó đang đăng và chưa xoá.
 * Khoá gỡ về nháp / đã xoá thì học viên không mở được → việc gắn khoá đó ẩn khỏi Bảng việc và "Việc hôm nay"
 * (đăng lại thì hiện lại), không nằm kẹt thành thẻ quá hạn không xoá được. Dùng chung cho đọc bảng, "Việc hôm nay" và kéo thả
 * (vị trí thả tính trên đúng danh sách người dùng đang thấy).
 * Viết bằng tên bảng cố định như LEARNABLE_LESSON: dùng trong truy vấn `from tasks` không đặt bí danh.
 */
export const VISIBLE_TASK = sql.raw(
  `(tasks.course_id is null
    or exists (select 1 from courses vc where vc.id = tasks.course_id and vc.status = 'published' and vc.deleted_at is null))`,
);

/** Việc của tôi theo thứ tự hiện trên bảng (cột, rồi `sort`). Việc gắn khoá đang nháp / đã xoá không hiện (VISIBLE_TASK). */
export async function listMyTasks(user: CurrentUser): Promise<BoardTask[]> {
  const rows = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      col: tasks.col,
      dueDate: tasks.dueDate,
      assignmentId: tasks.assignmentId,
      courseId: tasks.courseId,
      resourceId: tasks.resourceId,
      courseSlug: courses.slug,
      resourceDeletedAt: resources.deletedAt,
    })
    .from(tasks)
    .leftJoin(courses, eq(courses.id, tasks.courseId))
    .leftJoin(resources, eq(resources.id, tasks.resourceId))
    .where(and(eq(tasks.userId, user.id), VISIBLE_TASK))
    .orderBy(asc(tasks.col), asc(tasks.sort), asc(tasks.createdAt), asc(tasks.id));

  return rows.map((r) => {
    let source: BoardTask["source"] = { label: "Việc riêng", href: null };
    if (r.courseId) {
      source = { label: r.assignmentId ? "Khoá được giao" : "Khoá học", href: r.courseSlug ? `/courses/${r.courseSlug}` : null };
    } else if (r.resourceId) {
      source = { label: "Kho học liệu", href: r.resourceDeletedAt ? null : "/library" };
    }
    return { id: r.id, title: r.title, col: r.col, dueDate: r.dueDate, assigned: r.assignmentId !== null, source };
  });
}

export type NotificationItem = { id: string; kind: string; title: string; body: string; link: string; read: boolean; createdAt: string };
export type NotificationFeed = { unread: number; items: NotificationItem[] };

export const NOTIFICATION_LIMIT = 20;

export async function countUnreadNotifications(userId: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return row?.n ?? 0;
}

/** Số chưa đọc + 20 thông báo gần nhất của tôi. */
export async function getNotificationFeed(userId: string): Promise<NotificationFeed> {
  const [unread, rows] = await Promise.all([
    countUnreadNotifications(userId),
    db
      .select({ id: notifications.id, kind: notifications.kind, title: notifications.title, body: notifications.body, link: notifications.link, readAt: notifications.readAt, createdAt: notifications.createdAt })
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt), desc(notifications.id))
      .limit(NOTIFICATION_LIMIT),
  ]);
  return {
    unread,
    items: rows.map(({ readAt, createdAt, ...n }) => ({ ...n, read: readAt !== null, createdAt: createdAt.toISOString() })),
  };
}
