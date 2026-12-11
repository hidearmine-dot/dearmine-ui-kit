import { redirect } from "next/navigation";

// Nút "Quản trị học liệu" trên dock mở /admin. Hiện quản trị mới có màn khoá học → chuyển thẳng tới đó.
export default function AdminPage() {
  redirect("/admin/courses");
}
