import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { invites, users } from "@/db/schema";
import { syncAssignedWorkForUser } from "@/server/actions/assignment-helpers";
import { isAdminEmail, normalizeEmail, parseList } from "./access-rules";
import { safeErrorInfo } from "./safe-error";
import { LAST_SEEN_INTERVAL_MS, shouldTouchLastSeen } from "./user-admin-rules";

// Việc ghi dữ liệu đi kèm đăng nhập, tách khỏi cấu hình Auth.js (lib/auth.ts) để gọi thử trực tiếp được.

export async function findInvite(email: string) {
  const [invite] = await db.select({ departmentId: invites.departmentId }).from(invites).where(eq(invites.email, email)).limit(1);
  return invite ?? null;
}

type UserAccessRow = { role: "admin" | "learner"; departmentId: string | null; lastSeenAt: Date | null };
export type AccessPatch = { set: { role?: "admin"; departmentId?: string }; syncWork: boolean };

/**
 * Còn thiếu gì so với "danh sách" (ADMIN_EMAILS + lời mời). Hàm thuần, có test.
 * - Email trong ADMIN_EMAILS mà vai chưa phải Admin → nâng lên Admin. KHÔNG bao giờ hạ vai (hạ vai chỉ ở /admin/users).
 * - Chưa vào lần nào (`last_seen_at` rỗng): lấy phòng ban từ lời mời nếu chưa có phòng, và sinh việc của các khoá đã giao.
 * Không còn thiếu gì → không ghi.
 */
export function accessListPatch(row: UserAccessRow, list: { isAdmin: boolean; inviteDepartmentId: string | null }): AccessPatch {
  const set: AccessPatch["set"] = {};
  if (list.isAdmin && row.role !== "admin") set.role = "admin";
  const firstVisit = row.lastSeenAt === null;
  if (firstVisit && row.departmentId === null && list.inviteDepartmentId) set.departmentId = list.inviteDepartmentId;
  return { set, syncWork: firstVisit };
}

/**
 * Áp quyền theo danh sách cho một người vừa đăng nhập. Gọi ở sự kiện `createUser` (lần đầu) VÀ `signIn` (mỗi lần đăng nhập):
 * Auth.js nuốt lỗi của sự kiện và không chạy lại, nên lần đầu hỏng (vd mất kết nối cơ sở dữ liệu) thì lần đăng nhập sau bù.
 * Chạy lại nhiều lần không sao: chỉ ghi phần còn thiếu, sinh việc không trùng.
 */
export async function applyAccessList(user: { id?: string | null; email?: string | null }): Promise<void> {
  if (!user.id || !user.email) return;
  const userId = user.id;
  const email = normalizeEmail(user.email);
  try {
    const [row] = await db
      .select({ role: users.role, departmentId: users.departmentId, lastSeenAt: users.lastSeenAt })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!row) return;
    const isAdmin = isAdminEmail(email, parseList(process.env.ADMIN_EMAILS));
    // Lời mời chỉ cần khi chưa vào lần nào và chưa có phòng — tránh một truy vấn ở mỗi lần đăng nhập.
    const invite = row.lastSeenAt === null && row.departmentId === null ? await findInvite(email) : null;
    const patch = accessListPatch(row, { isAdmin, inviteDepartmentId: invite?.departmentId ?? null });
    if (patch.set.role || patch.set.departmentId) await db.update(users).set(patch.set).where(eq(users.id, userId));
    // Không chặn đăng nhập vì chuyện này: lần đăng nhập sau (khi vẫn chưa vào trang nào) hoặc Admin bấm "Giao khoá" lại sẽ bù.
    if (patch.syncWork) await db.transaction((tx) => syncAssignedWorkForUser(tx, userId));
  } catch (error) {
    console.error("applyAccessList: chưa áp được quyền theo danh sách, lần đăng nhập sau sẽ thử lại", safeErrorInfo(error));
  }
}

/**
 * Ghi `users.last_seen_at` khi người dùng tải trang, tối đa một lần mỗi 10 phút cho mỗi người.
 * Điều kiện nằm cả trong câu UPDATE, nên nhiều yêu cầu cùng lúc cũng chỉ một yêu cầu ghi. Không đổi `updated_at`.
 */
export async function touchLastSeen(userId: string, lastSeenAt: Date | null): Promise<void> {
  const now = new Date();
  if (!shouldTouchLastSeen(lastSeenAt, now)) return;
  try {
    const cutoff = new Date(now.getTime() - LAST_SEEN_INTERVAL_MS);
    await db
      .update(users)
      .set({ lastSeenAt: now, updatedAt: sql`${users.updatedAt}` })
      .where(and(eq(users.id, userId), or(isNull(users.lastSeenAt), lt(users.lastSeenAt, cutoff))));
  } catch (error) {
    console.error("touchLastSeen: chưa ghi được lần cuối vào", safeErrorInfo(error));
  }
}
