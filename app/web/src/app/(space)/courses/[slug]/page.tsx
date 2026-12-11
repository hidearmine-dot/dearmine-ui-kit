import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CourseChapters } from "@/components/courses/course-chapters";
import { CourseCover, courseTag } from "@/components/ui/course-cover";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";
import { requireUser } from "@/lib/auth";
import { formatHours } from "@/lib/course-progress";
import { getCourseForUser, type CourseDetail } from "@/server/queries/courses";

export const metadata: Metadata = { title: "Khoá học — DEARMINE Academy" };

/** Nút chính: "Bắt đầu học" (chưa xong bài nào) / "Học tiếp" (tới bài chưa xong đầu tiên) / "Xem lại" (xong hết). */
function startButton(c: CourseDetail) {
  const first = c.lessons[0];
  if (!first) return null;
  const target = c.resume ?? first;
  const label = !c.resume ? "Xem lại từ đầu" : c.doneCount > 0 ? "Học tiếp" : "Bắt đầu học";
  return (
    <Link className="btn" style={{ marginTop: 20 }} href={`/learn/${c.slug}/${target.id}`}>
      <Icon name="play" size={14} /> {label}
    </Link>
  );
}

/** Chi tiết khoá (/courses/[slug]). Khoá nháp mà không phải Admin, khoá đã xoá, slug lạ → 404. */
export default async function CourseDetailPage({ params }: PageProps<"/courses/[slug]">) {
  const user = await requireUser();
  const { slug } = await params;
  const course = await getCourseForUser(slug, user);
  if (!course) notFound();

  const teacherInitial = course.teacherName.trim().split(/\s+/).pop()?.charAt(0) ?? "";
  return (
    <section className="glass sheet detail rise">
      <aside>
        <CourseCover title={course.title} hue={course.coverHue} tag={courseTag(course)} />
        <Link className="chip" href="/courses" style={{ marginTop: 14 }}>
          <Icon name="left" size={14} /> Tất cả khoá
        </Link>
        {course.status === "draft" && (
          <span className="tag rose" style={{ marginLeft: 8 }}>
            Bản nháp
          </span>
        )}
        <h2>{course.title}</h2>
        {course.description && <p className="mute">{course.description}</p>}
        <div className="meta">
          <span>
            <b>{course.lessonCount}</b>bài học
          </span>
          <span>
            <b>{formatHours(course.minutes)}h</b>thời lượng
          </span>
          <span>
            <b>{course.percent}%</b>đã xong
          </span>
        </div>
        <ProgressBar percent={course.percent} label="Tiến độ của bạn trong khoá này" />
        {course.teacherName && (
          <div className="row" style={{ marginTop: 16 }}>
            <span className="avatar" aria-hidden="true">
              {teacherInitial}
            </span>
            <div>
              <b>{course.teacherName}</b>
              <br />
              <small>Người hướng dẫn</small>
            </div>
          </div>
        )}
        {startButton(course)}
      </aside>
      <CourseChapters course={course} />
    </section>
  );
}
