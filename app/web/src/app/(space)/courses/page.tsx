import type { Metadata } from "next";
import { Suspense } from "react";
import { CourseGrid } from "@/components/courses/course-grid";
import { CoursesSkeleton } from "@/components/ui/skeletons";
import { requireUser, type CurrentUser } from "@/lib/auth";
import { listCategoryNames, listPublishedCourses } from "@/server/queries/courses";

export const metadata: Metadata = { title: "Khoá học — DEARMINE Academy" };

async function CoursesData({ user }: { user: CurrentUser }) {
  const [courses, categories] = await Promise.all([listPublishedCourses(user), listCategoryNames()]);
  return <CourseGrid courses={courses} categories={categories} />;
}

/** Thư viện khoá học (/courses): mọi khoá đã xuất bản, kèm % của tôi, nhãn "Bắt buộc" / "Mới". Danh sách tải trong <Suspense>. */
export default async function CoursesPage() {
  const user = await requireUser();
  return (
    <Suspense fallback={<CoursesSkeleton />}>
      <CoursesData user={user} />
    </Suspense>
  );
}
