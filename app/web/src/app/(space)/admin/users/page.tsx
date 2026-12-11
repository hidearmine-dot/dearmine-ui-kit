import type { Metadata } from "next";
import { Suspense } from "react";
import { DepartmentManager } from "@/components/admin/department-manager";
import { InvitePanel } from "@/components/admin/invite-panel";
import { UserTable } from "@/components/admin/user-table";
import { Pager } from "@/components/ui/pager";
import { AdminColumnSkeleton } from "@/components/ui/skeletons";
import { requireAdmin } from "@/lib/auth";
import { timeAgo } from "@/lib/dates";
import { parsePage } from "@/lib/pagination";
import { listDepartmentsForAdmin, listInvitesForAdmin, listUsersForAdmin } from "@/server/queries/admin-users";

export const metadata: Metadata = { title: "Người dùng — DEARMINE Academy" };

type Departments = ReturnType<typeof listDepartmentsForAdmin>;

async function UsersColumn({ page, meId, departments }: { page: number; meId: string; departments: Departments }) {
  const [{ rows, window: at }, deps] = await Promise.all([listUsersForAdmin(page), departments]);
  const now = new Date();
  const href = (p: number) => (p > 1 ? `/admin/users?page=${p}` : "/admin/users");
  return (
    <div>
      <div className="sheet-head">
        <div>
          <div className="eyebrow">Chỉ Admin thấy màn này</div>
          <h2>Người dùng</h2>
        </div>
        <small>{at.total} người</small>
      </div>
      <UserTable
        rows={rows.map(({ lastSeenAt, ...u }) => ({ ...u, lastSeen: lastSeenAt ? `lần cuối vào: ${timeAgo(lastSeenAt, now).toLowerCase()}` : "chưa vào lần nào" }))}
        departments={deps}
        meId={meId}
      />
      <Pager at={at} unit="người" hrefs={{ prev: at.page > 1 ? href(at.page - 1) : null, next: at.page < at.pages ? href(at.page + 1) : null }} />
    </div>
  );
}

async function SideColumn({ departments }: { departments: Departments }) {
  const [invites, deps] = await Promise.all([listInvitesForAdmin(), departments]);
  return (
    <aside className="admin-panel">
      <InvitePanel invites={invites} departments={deps} />
      <DepartmentManager departments={deps} />
    </aside>
  );
}

/** /admin/users: danh sách người dùng (50 dòng mỗi trang) bên trái; lời mời và phòng ban bên phải. Mỗi cột tải riêng trong <Suspense>. */
export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const departments = listDepartmentsForAdmin(); // hai cột cùng cần: truy vấn một lần
  departments.catch(() => undefined);

  return (
    <section className="glass sheet adminv rise">
      <Suspense fallback={<AdminColumnSkeleton label="Đang tải danh sách người dùng" rows={6} />}>
        <UsersColumn page={parsePage(sp.page)} meId={admin.id} departments={departments} />
      </Suspense>
      <Suspense fallback={<AdminColumnSkeleton label="Đang tải lời mời và phòng ban" aside />}>
        <SideColumn departments={departments} />
      </Suspense>
    </section>
  );
}
