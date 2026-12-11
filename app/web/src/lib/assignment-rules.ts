// Hàm thuần cho giao khoá và nhắc học: chữ của việc / thông báo, hạn, giới hạn 24 giờ. Có test trong tests/assignment-rules.test.ts.
import { fullDay } from "./dates";

export type AssignScope = "all" | "department" | "user";

/** "Nhắc người chưa học": tối đa một lần mỗi 24 giờ cho mỗi khoá (docs/project-overview-pdr.md mục 7). */
export const REMIND_COOLDOWN_MS = 24 * 60 * 60 * 1000;

/** Thời điểm sớm nhất được nhắc lại; null = nhắc được ngay. */
export function nextRemindAt(lastRemindedAt: Date | null, now: Date = new Date()): Date | null {
  if (!lastRemindedAt) return null;
  const next = new Date(lastRemindedAt.getTime() + REMIND_COOLDOWN_MS);
  return next.getTime() > now.getTime() ? next : null;
}

/** Một lần giao có áp dụng cho một người không: giao cả công ty, giao phòng ban của họ, hoặc giao riêng họ. */
export function assignmentApplies(
  assignment: { scope: AssignScope; departmentId: string | null; userId: string | null },
  person: { id: string; departmentId: string | null },
): boolean {
  if (assignment.scope === "all") return true;
  if (assignment.scope === "user") return assignment.userId === person.id;
  return assignment.departmentId !== null && assignment.departmentId === person.departmentId;
}

export type AssignmentChoice = { id: string; courseId: string; scope: AssignScope; departmentId: string | null; userId: string | null; dueDate: string | null; createdAt: Date };

/**
 * Lần giao thay thế cho một việc khi lần giao nó đang gắn sắp bị xoá (xoá phòng ban): một lần giao khác của CÙNG khoá
 * còn áp dụng cho người đó — ưu tiên hạn gần nhất, rồi lần giao cũ nhất. Không còn lần nào → null (việc xoá theo lần giao cũ).
 */
export function replacementAssignment<A extends AssignmentChoice>(candidates: readonly A[], courseId: string, person: { id: string; departmentId: string | null }): A | null {
  const mine = candidates.filter((a) => a.courseId === courseId && assignmentApplies(a, person));
  mine.sort((a, b) => {
    if (a.dueDate !== b.dueDate) return a.dueDate === null ? 1 : b.dueDate === null ? -1 : a.dueDate < b.dueDate ? -1 : 1;
    return a.createdAt.getTime() - b.createdAt.getTime() || (a.id < b.id ? -1 : 1);
  });
  return mine[0] ?? null;
}

/** Hạn gần nhất trong các lần giao áp dụng cho một người ("YYYY-MM-DD" so sánh chuỗi được); không lần nào có hạn → null. */
export function earliestDue(dues: readonly (string | null)[]): string | null {
  let min: string | null = null;
  for (const d of dues) if (d && (!min || d < min)) min = d;
  return min;
}

/** Lần nhắc gần nhất của một khoá = lần nhắc mới nhất trong các lần giao của khoá đó. */
export function latestReminder(times: readonly (Date | null)[]): Date | null {
  let max: Date | null = null;
  for (const t of times) if (t && (!max || t.getTime() > max.getTime())) max = t;
  return max;
}

export type NotificationDraft = { kind: "assigned" | "reminder"; title: string; body: string; link: string };

export const courseLink = (slug: string) => `/courses/${slug}`;

/** Tên việc tự sinh trên bảng khi được giao khoá. */
export function assignedTaskTitle(courseTitle: string): string {
  return `Học khoá “${courseTitle}”`;
}

export function assignedNotification(course: { title: string; slug: string }, dueDate: string | null): NotificationDraft {
  return {
    kind: "assigned",
    title: `Bạn được giao khoá “${course.title}”`,
    body: dueDate ? `Hạn hoàn thành: ${fullDay(dueDate)}. Việc này đã nằm sẵn trên Bảng việc của bạn.` : "Việc này đã nằm sẵn trên Bảng việc của bạn. Học khi bạn sẵn sàng nhé.",
    link: courseLink(course.slug),
  };
}

export function reminderNotification(course: { title: string; slug: string }, percent: number, dueDate: string | null): NotificationDraft {
  const progress = percent > 0 ? `Bạn đã đi được ${percent}%.` : "Bạn chưa bắt đầu khoá này.";
  return {
    kind: "reminder",
    title: `Nhắc nhẹ: khoá “${course.title}” đang chờ bạn`,
    body: dueDate ? `${progress} Hạn hoàn thành: ${fullDay(dueDate)}.` : `${progress} Dành chút thời gian học tiếp nhé.`,
    link: courseLink(course.slug),
  };
}

/** Link trong thông báo chỉ được là đường dẫn trong app ("/..."), không phải "//máy-chủ-khác" hay "http:". */
export function isInternalLink(link: string): boolean {
  return /^\/(?!\/)[^\\\s]*$/.test(link);
}
