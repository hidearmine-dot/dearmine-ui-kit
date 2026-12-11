import { asc, count, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { departments, invites, users } from "@/db/schema";
import { pageWindow, PAGE_SIZE, type PageWindow } from "@/lib/pagination";
import type { UserRole, UserStatus } from "@/lib/user-admin-rules";

// Hàm ĐỌC cho màn /admin/users và ô chọn người khi giao khoá. CHỈ gọi sau requireAdmin(): có email của mọi người.

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  departmentId: string | null;
  lastSeenAt: Date | null;
};

/** Danh sách người dùng, 50 dòng mỗi trang: Admin trước, rồi theo tên. */
export async function listUsersForAdmin(page: number): Promise<{ rows: AdminUserRow[]; window: PageWindow }> {
  const [{ total }] = await db.select({ total: count() }).from(users);
  const window = pageWindow(total, page);
  const rows = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, status: users.status, departmentId: users.departmentId, lastSeenAt: users.lastSeenAt })
    .from(users)
    .orderBy(asc(users.role), asc(users.name), asc(users.email))
    .limit(PAGE_SIZE)
    .offset(window.offset);
  return { rows, window };
}

export type DepartmentOption = { id: string; name: string };

export async function listDepartments(): Promise<DepartmentOption[]> {
  return db.select({ id: departments.id, name: departments.name }).from(departments).orderBy(asc(departments.sort), asc(departments.name));
}

export type AdminDepartment = DepartmentOption & { /** số người thuộc phòng + số lời mời (chưa vào) gắn phòng này */ count: number };

/** Phòng ban theo thứ tự, kèm số người còn gắn với phòng — còn ai thì chưa xoá được. */
export async function listDepartmentsForAdmin(): Promise<AdminDepartment[]> {
  const [rows, userRows, inviteRows] = await Promise.all([
    listDepartments(),
    db.select({ departmentId: users.departmentId, n: count() }).from(users).groupBy(users.departmentId),
    // Lời mời mà người được mời chưa đăng nhập lần nào: xoá phòng thì họ mất phòng ban đã định.
    db
      .select({ departmentId: invites.departmentId, n: count() })
      .from(invites)
      .leftJoin(users, eq(users.email, invites.email))
      .where(sql`${users.id} is null`)
      .groupBy(invites.departmentId),
  ]);
  const total = new Map<string, number>();
  for (const r of [...userRows, ...inviteRows]) if (r.departmentId) total.set(r.departmentId, (total.get(r.departmentId) ?? 0) + r.n);
  return rows.map((d) => ({ ...d, count: total.get(d.id) ?? 0 }));
}

export type AdminInvite = {
  id: string;
  email: string;
  departmentName: string | null;
  /** người này đã đăng nhập lần nào chưa */
  joined: boolean;
  createdAt: Date;
};

/** Mọi lời mời, mới nhất trước (vài chục dòng — công ty vài chục người). */
export async function listInvitesForAdmin(): Promise<AdminInvite[]> {
  const rows = await db
    .select({ id: invites.id, email: invites.email, departmentName: departments.name, userId: users.id, createdAt: invites.createdAt })
    .from(invites)
    .leftJoin(departments, eq(departments.id, invites.departmentId))
    .leftJoin(users, eq(users.email, invites.email))
    .orderBy(desc(invites.createdAt), asc(invites.email));
  return rows.map(({ userId, ...r }) => ({ ...r, joined: userId !== null }));
}

export type UserOption = { id: string; name: string; email: string };

/** Người đang hoạt động, cho ô "giao cho một người". */
export async function listActiveUserOptions(): Promise<UserOption[]> {
  return db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(eq(users.status, "active")).orderBy(asc(users.name), asc(users.email));
}
