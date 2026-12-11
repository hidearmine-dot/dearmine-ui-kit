// Quy tắc của màn /admin/users: ai được đổi vai / khoá ai, và nhịp ghi "lần cuối vào". Hàm thuần, có test trong tests/user-admin-rules.test.ts.

export type UserRole = "admin" | "learner";
export type UserStatus = "active" | "blocked";

export const ROLE_NAME: Record<UserRole, string> = { admin: "Admin", learner: "Học viên" };

/** `users.last_seen_at` ghi tối đa một lần mỗi 10 phút cho mỗi người (docs/implementation-plan.md "Quyết định đã chốt"). */
export const LAST_SEEN_INTERVAL_MS = 10 * 60 * 1000;

export function shouldTouchLastSeen(lastSeenAt: Date | null, now: Date = new Date()): boolean {
  if (!lastSeenAt || Number.isNaN(lastSeenAt.getTime())) return true;
  return now.getTime() - lastSeenAt.getTime() >= LAST_SEEN_INTERVAL_MS;
}

export type UserChange = {
  /** Admin đang thao tác */
  actorId: string;
  target: { id: string; role: UserRole; status: UserStatus };
  /** giá trị muốn đổi sang; bỏ trống = giữ nguyên */
  next: { role?: UserRole; status?: UserStatus };
  /** số Admin đang hoạt động KHÁC người bị đổi */
  otherActiveAdmins: number;
};

/**
 * Lý do không cho đổi vai / khoá (câu tiếng Việt cho người dùng); null = được đổi.
 * - Admin không tự hạ vai, không tự khoá chính mình.
 * - Không hạ vai / khoá Admin đang hoạt động cuối cùng (không thì không còn ai vào được màn quản trị).
 */
export function userChangeBlocker({ actorId, target, next, otherActiveAdmins }: UserChange): string | null {
  const role = next.role ?? target.role;
  const status = next.status ?? target.status;
  const isSelf = actorId === target.id;

  if (isSelf && target.role === "admin" && role !== "admin") {
    return "Bạn không tự hạ vai của chính mình được. Nếu cần, nhờ một Admin khác đổi giúp nhé.";
  }
  if (isSelf && status === "blocked") {
    return "Bạn không tự khoá tài khoản của chính mình được. Nếu cần, nhờ một Admin khác khoá giúp nhé.";
  }
  const wasActiveAdmin = target.role === "admin" && target.status === "active";
  const staysActiveAdmin = role === "admin" && status === "active";
  if (wasActiveAdmin && !staysActiveAdmin && otherActiveAdmins <= 0) {
    return "Đây là Admin cuối cùng đang hoạt động. Thêm một Admin khác trước rồi mới hạ vai hoặc khoá người này được.";
  }
  return null;
}
