"use server";

import { and, asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { departments, invites, sessions, users } from "@/db/schema";
import { isEmailAllowed, parseList } from "@/lib/access-rules";
import { requireAdmin } from "@/lib/auth";
import { safeErrorInfo } from "@/lib/safe-error";
import { userChangeBlocker, type UserRole, type UserStatus } from "@/lib/user-admin-rules";
import { idInput, inviteInput, setDepartmentInput, setRoleInput, setStatusInput } from "@/lib/validation/users";
import { fail, isUniqueViolation, SAVE_FAILED, type Fail, type Tx } from "./admin-helpers";
import { syncAssignedWorkForUser } from "./assignment-helpers";

// Action GHI của màn /admin/users: lời mời, vai, phòng ban, khoá / mở khoá. Mọi action bắt đầu bằng requireAdmin().
// Vai đổi ở đây; khi đăng nhập chỉ có một trường hợp tự nâng: email trong ADMIN_EMAILS mà vai chưa là Admin
// (lib/auth-events.ts applyAccessList) — muốn hạ vai người đó thì bỏ họ khỏi ADMIN_EMAILS trước.
// Quy tắc chặn nằm ở lib/user-admin-rules.ts (có test).

type Ok = { ok: true };
const OK: Ok = { ok: true };
const USER_GONE = fail("Không tìm thấy người này. Tải lại trang nhé.");
const DEPT_GONE = fail("Phòng ban này vừa bị xoá. Tải lại trang rồi chọn lại nhé.");

function revalidateUsers() {
  revalidatePath("/admin/users");
  revalidatePath("/admin/progress");
}

/** Mời một email (lưu chữ thường) kèm phòng ban: người đó đăng nhập Google là vào được, đúng phòng ban. */
export async function inviteEmail(raw: unknown): Promise<{ ok: true; alreadyUser: boolean } | Fail> {
  const admin = await requireAdmin();
  const input = inviteInput.safeParse(raw);
  if (!input.success) return fail("Email này chưa đúng dạng. Bạn xem lại giúp mình nhé (ví dụ: ten@congty.com).");
  const { email, departmentId } = input.data;
  try {
    if (departmentId) {
      const [dept] = await db.select({ id: departments.id }).from(departments).where(eq(departments.id, departmentId)).limit(1);
      if (!dept) return DEPT_GONE;
    }
    // Người đã có tài khoản: phòng ban của họ đổi ở danh sách người dùng; lời mời chỉ để họ đăng nhập lại được.
    const [existing] = await db.select({ departmentId: users.departmentId }).from(users).where(eq(users.email, email)).limit(1);
    await db.insert(invites).values({ email, departmentId: existing ? existing.departmentId : departmentId, invitedBy: admin.id });
    revalidateUsers();
    return { ok: true, alreadyUser: Boolean(existing) };
  } catch (error) {
    if (isUniqueViolation(error)) return fail("Email này đã được mời rồi.");
    console.error("inviteEmail: lỗi lưu lời mời", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/** Xoá mọi phiên đăng nhập của một người: lần tải trang kế của họ về /login. */
async function endSessions(tx: Tx, userId: string) {
  await tx.delete(sessions).where(eq(sessions.userId, userId));
}

/**
 * Xoá lời mời. Auth.js xét lại danh sách cho phép ở mỗi lần đăng nhập, nên người này sẽ không đăng nhập lại được
 * (trừ email thuộc miền công ty hoặc ADMIN_EMAILS). Phiên đang mở tự gia hạn khi còn dùng, nên trong cùng giao dịch
 * xoá luôn các phiên của họ nếu email không còn được phép — không thì họ vào được mãi.
 */
export async function deleteInvite(raw: unknown): Promise<Ok | Fail> {
  const admin = await requireAdmin();
  const input = idInput.safeParse(raw);
  const gone = fail("Không tìm thấy lời mời này. Tải lại trang nhé.");
  if (!input.success) return gone;
  try {
    const [invite] = await db.select({ email: invites.email }).from(invites).where(eq(invites.id, input.data.id)).limit(1);
    if (!invite) return gone;
    if (invite.email === admin.email.toLowerCase()) {
      return fail("Đây là lời mời của chính bạn. Xoá nó thì bạn có thể không đăng nhập lại được, nên mình giữ lại nhé.");
    }
    const stillAllowed = isEmailAllowed({
      email: invite.email,
      allowedDomains: parseList(process.env.ALLOWED_EMAIL_DOMAINS),
      adminEmails: parseList(process.env.ADMIN_EMAILS),
      hasInvite: false,
    });
    await db.transaction(async (tx) => {
      const [removed] = await tx.delete(invites).where(eq(invites.id, input.data.id)).returning({ email: invites.email });
      if (!removed || stillAllowed) return;
      const [user] = await tx.select({ id: users.id }).from(users).where(eq(users.email, removed.email)).limit(1);
      if (user) await endSessions(tx, user.id);
    });
    revalidateUsers();
    return OK;
  } catch (error) {
    console.error("deleteInvite: lỗi xoá lời mời", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/**
 * Đổi vai hoặc trạng thái của một người, trong giao dịch đã khoá các dòng Admin đang hoạt động
 * (hai Admin hạ vai nhau cùng lúc cũng không thể để công ty hết Admin).
 * Khoá ở mức NO KEY UPDATE: hai lần đổi vai / khoá vẫn chờ nhau, nhưng KHÔNG chặn giao dịch khác chèn dòng trỏ khoá ngoại
 * tới các người dùng này (lần giao, việc, thông báo). Dùng FOR UPDATE ở đây từng gây deadlock: "mở khoá" giữ dòng Admin rồi chờ
 * khoá học, trong khi "giao khoá" giữ khoá học rồi chờ dòng Admin.
 */
async function changeUser(tx: Tx, actorId: string, userId: string, next: { role?: UserRole; status?: UserStatus }): Promise<Ok | Fail> {
  const activeAdmins = await tx
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.role, "admin"), eq(users.status, "active")))
    .orderBy(asc(users.id))
    .for("no key update");
  // Người thao tác vừa bị một Admin khác hạ vai / khoá (yêu cầu chạy chồng nhau) thì dừng ở đây.
  if (!activeAdmins.some((x) => x.id === actorId)) return fail("Tài khoản của bạn vừa không còn quyền Admin. Tải lại trang nhé.");
  const [target] = await tx.select({ id: users.id, role: users.role, status: users.status }).from(users).where(eq(users.id, userId)).limit(1).for("no key update");
  if (!target) return USER_GONE;

  const blocker = userChangeBlocker({ actorId, target, next, otherActiveAdmins: activeAdmins.filter((a) => a.id !== target.id).length });
  if (blocker) return fail(blocker);
  await tx.update(users).set(next).where(eq(users.id, target.id));
  // Khoá: chặn ở getCurrentUser đã có; xoá luôn phiên cho chắc (phòng hai lớp).
  if (next.status === "blocked") await endSessions(tx, target.id);
  // Mở khoá: bù việc của các khoá được giao trong lúc người này bị khoá.
  if (target.status === "blocked" && next.status === "active") await syncAssignedWorkForUser(tx, target.id);
  return OK;
}

export async function setUserRole(raw: unknown): Promise<Ok | Fail> {
  const admin = await requireAdmin();
  const input = setRoleInput.safeParse(raw);
  if (!input.success) return USER_GONE;
  try {
    const result = await db.transaction((tx) => changeUser(tx, admin.id, input.data.userId, { role: input.data.role }));
    if (result.ok) revalidateUsers();
    return result;
  } catch (error) {
    console.error("setUserRole: lỗi đổi vai", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/** Khoá (`blocked`: lần tải trang kế bị đưa về /login) hoặc mở khoá một người. */
export async function setUserStatus(raw: unknown): Promise<Ok | Fail> {
  const admin = await requireAdmin();
  const input = setStatusInput.safeParse(raw);
  if (!input.success) return USER_GONE;
  try {
    const result = await db.transaction((tx) => changeUser(tx, admin.id, input.data.userId, { status: input.data.status }));
    if (result.ok) revalidateUsers();
    return result;
  } catch (error) {
    console.error("setUserStatus: lỗi khoá / mở khoá", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/** Đổi phòng ban (rỗng = chưa xếp phòng). Người đó nhận luôn việc của các khoá đã giao cho phòng mới. */
export async function setUserDepartment(raw: unknown): Promise<Ok | Fail> {
  await requireAdmin();
  const input = setDepartmentInput.safeParse(raw);
  if (!input.success) return USER_GONE;
  const { userId, departmentId } = input.data;
  try {
    const result = await db.transaction(async (tx): Promise<Ok | Fail> => {
      if (departmentId) {
        // Giữ dòng phòng ban tới hết giao dịch: không ai xoá được phòng đúng lúc đang xếp người vào.
        const [dept] = await tx.select({ id: departments.id }).from(departments).where(eq(departments.id, departmentId)).limit(1).for("share");
        if (!dept) return DEPT_GONE;
      }
      const [row] = await tx.update(users).set({ departmentId }).where(eq(users.id, userId)).returning({ id: users.id });
      if (!row) return USER_GONE;
      await syncAssignedWorkForUser(tx, row.id);
      return OK;
    });
    if (result.ok) revalidateUsers();
    return result;
  } catch (error) {
    console.error("setUserDepartment: lỗi đổi phòng ban", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}
