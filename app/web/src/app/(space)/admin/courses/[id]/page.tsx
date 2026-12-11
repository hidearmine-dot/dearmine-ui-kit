import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ChapterEditor } from "@/components/admin/chapter-editor";
import { CourseAssignPanel } from "@/components/admin/course-assign-panel";
import { CourseInfoForm } from "@/components/admin/course-info-form";
import { CoursePublishPanel } from "@/components/admin/course-publish-panel";
import { Icon } from "@/components/ui/icon";
import { AdminColumnSkeleton, PanelSkeleton } from "@/components/ui/skeletons";
import { requireAdmin } from "@/lib/auth";
import { vnDay } from "@/lib/dates";
import { getCourseForAdmin, listCategoriesForAdmin } from "@/server/queries/admin-courses";
import { listAssignments } from "@/server/queries/admin-progress";
import { listActiveUserOptions, listDepartments } from "@/server/queries/admin-users";

export const metadata: Metadata = { title: "Soạn khoá học — DEARMINE Academy" };

type AdminCourse = NonNullable<Awaited<ReturnType<typeof getCourseForAdmin>>>;

async function InfoForm({ course }: { course: AdminCourse }) {
  return <CourseInfoForm key={course.updatedAt.getTime()} course={course} categories={await listCategoriesForAdmin()} />;
}

async function AssignPanel({ course }: { course: AdminCourse }) {
  const [departments, users, assignments] = await Promise.all([listDepartments(), listActiveUserOptions(), listAssignments(course.id)]);
  return <CourseAssignPanel course={course} departments={departments} users={users} assignments={assignments} today={vnDay()} />;
}

/** /admin/courses/[id]: thông tin khoá + chương và bài (trái), trạng thái, xuất bản và giao khoá (phải). id sai dạng / khoá đã xoá → 404. */
export default async function AdminCourseEditPage({ params }: PageProps<"/admin/courses/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  // Khoá phải có (hoặc 404) TRƯỚC khi trang bắt đầu gửi: để mã 404 đúng, kiểm ở đây chứ không trong <Suspense>.
  const course = await getCourseForAdmin(id);
  if (!course) notFound();
  const lessonCount = course.chapters.reduce((sum, ch) => sum + ch.lessons.length, 0);

  return (
    <section className="glass sheet adminv rise">
      <div>
        <div className="sheet-head">
          <div>
            <Link className="chip" href="/admin/courses" style={{ marginBottom: 12 }}>
              <Icon name="left" size={14} /> Tất cả khoá
            </Link>
            <div className="eyebrow">Soạn khoá học</div>
            <h2>{course.title}</h2>
          </div>
        </div>
        <Suspense fallback={<AdminColumnSkeleton label="Đang tải thông tin khoá" rows={4} />}>
          <InfoForm course={course} />
        </Suspense>
        <ChapterEditor course={course} />
      </div>
      <aside className="admin-panel">
        <CoursePublishPanel course={course} lessonCount={lessonCount} />
        <Suspense fallback={<PanelSkeleton label="Đang tải khối giao khoá" />}>
          <AssignPanel course={course} />
        </Suspense>
      </aside>
    </section>
  );
}
