import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/lib/auth";

// Mọi trang dưới /admin: không phải Admin → 404. Các action quản trị vẫn phải tự gọi requireAdmin().
// Hàng chip chuyển màn nằm trên khung kính; #view là hàng ngang nên gói cả hai vào một khối.
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  return (
    <div className="admin-shell">
      <AdminNav />
      {children}
    </div>
  );
}
