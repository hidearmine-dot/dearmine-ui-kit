"use client";

import Link from "next/link";
import { CourseCover } from "@/components/ui/course-cover";
import { Icon } from "@/components/ui/icon";
import { deleteCourse, publishCourse, unpublishCourse } from "@/server/actions/admin-courses";
import type { AdminCourse } from "@/server/queries/admin-courses";
import { deleteCourseWarning } from "./delete-warnings";
import { useAdminAction } from "./use-admin-action";

const dateVN = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });

/** Cột phải màn soạn: bìa, trạng thái, Đăng / Gỡ, xem như học viên, xoá mềm, lưu ý chia sẻ file Drive. */
export function CoursePublishPanel({ course, lessonCount }: { course: AdminCourse; lessonCount: number }) {
  const { pending, run } = useAdminAction();
  const published = course.status === "published";

  const onDelete = () => {
    if (!window.confirm(deleteCourseWarning(course.title, published))) return;
    run(() => deleteCourse({ id: course.id }));
  };

  return (
    <div className="admin-panel" aria-busy={pending}>
      <CourseCover title={course.title} hue={course.coverHue} tag={published ? null : "Bản nháp"} />
      <div className="soft stat">
        <div className="eyebrow">Trạng thái</div>
        <div className="row" style={{ margin: "8px 0 4px" }}>
          {published ? <span className="tag sage">Đã đăng</span> : <span className="tag rose">Bản nháp</span>}
          <small>{published ? "Học viên thấy khoá này trong thư viện." : "Chỉ Admin thấy khoá này."}</small>
        </div>
        <small>
          {lessonCount} bài
          {course.publishedAt ? ` · đăng lần đầu ${dateVN.format(course.publishedAt)}` : ""}
        </small>
        <div className="row" style={{ marginTop: 14, flexWrap: "wrap" }}>
          {published ? (
            <button type="button" className="btn line" disabled={pending} onClick={() => run(() => unpublishCourse({ id: course.id }), { success: "Đã gỡ khoá về bản nháp." })}>
              Gỡ về bản nháp
            </button>
          ) : (
            <button type="button" className="btn" disabled={pending} onClick={() => run(() => publishCourse({ id: course.id }), { success: "Đã đăng khoá học." })}>
              <Icon name="upload" size={14} /> Đăng khoá học
            </button>
          )}
          <Link className="btn line sm" href={`/courses/${course.slug}`}>
            <Icon name="book" size={14} /> Xem như học viên
          </Link>
        </div>
      </div>
      <div className="soft tip">
        <Icon name="link" size={16} />
        <span>
          File trên Google Drive phải bật chia sẻ “Bất kỳ ai có đường liên kết – Người xem” (hoặc “Mọi người trong tổ chức”), không thì học viên chỉ thấy trang xin quyền.
        </span>
      </div>
      <button type="button" className="btn line sm danger" disabled={pending} onClick={onDelete}>
        <Icon name="trash" size={14} /> Xoá khoá học
      </button>
    </div>
  );
}
