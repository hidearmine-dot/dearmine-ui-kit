import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminCourseTable } from "@/components/admin/admin-course-table";
import { CategoryManager } from "@/components/admin/category-manager";
import { CreateCourseButton } from "@/components/admin/create-course-button";
import { AdminColumnSkeleton } from "@/components/ui/skeletons";
import { requireAdmin } from "@/lib/auth";
import { listCategoriesForAdmin, listCoursesForAdmin } from "@/server/queries/admin-courses";

export const metadata: Metadata = { title: "Quản trị khoá học — DEARMINE Academy" };

async function CoursesColumn() {
  const rows = await listCoursesForAdmin();
  return (
    <div>
      <div className="sheet-head">
        <div>
          <div className="eyebrow">Chỉ Admin thấy màn này</div>
          <h2>Khoá học</h2>
        </div>
        {rows.length > 0 && <CreateCourseButton />}
      </div>
      <AdminCourseTable rows={rows} />
    </div>
  );
}

async function CategoriesColumn() {
  return (
    <aside>
      <CategoryManager categories={await listCategoriesForAdmin()} />
    </aside>
  );
}

/** /admin/courses: bảng khoá (trái) + chủ đề (phải), mỗi cột tải riêng trong <Suspense>. Layout admin đã chặn học viên; gọi lại requireAdmin cho chắc. */
export default async function AdminCoursesPage() {
  await requireAdmin();
  return (
    <section className="glass sheet adminv rise">
      <Suspense fallback={<AdminColumnSkeleton label="Đang tải danh sách khoá" rows={5} />}>
        <CoursesColumn />
      </Suspense>
      <Suspense fallback={<AdminColumnSkeleton label="Đang tải chủ đề" aside />}>
        <CategoriesColumn />
      </Suspense>
    </section>
  );
}
