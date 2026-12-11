import Link from "next/link";
import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/icon";
import type { AdminCourseRow } from "@/server/queries/admin-courses";
import { CreateCourseButton } from "./create-course-button";

/** Bảng khoá ở /admin/courses: tên (+ chủ đề bên dưới), trạng thái, số bài, số người đã xong. Bấm một hàng → màn soạn. */
export function AdminCourseTable({ rows }: { rows: AdminCourseRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="empty">
        <p className="mute">Chưa có khoá học nào. Tạo khoá đầu tiên nhé.</p>
        <div style={{ marginTop: 14 }}>
          <CreateCourseButton />
        </div>
      </div>
    );
  }

  return (
    <div className="rows admin-table" role="table" aria-label="Danh sách khoá học">
      <div className="drow admin-thead" role="row">
        <small className="grow" role="columnheader">
          Khoá học · chủ đề
        </small>
        <small className="col-status" role="columnheader">
          Trạng thái
        </small>
        <small className="col-num" role="columnheader">
          Số bài
        </small>
        <small className="col-num hide-s" role="columnheader">
          Đã xong
        </small>
      </div>
      {rows.map((c) => (
        <Link key={c.id} href={`/admin/courses/${c.id}`} className="drow admin-trow" role="row">
          <span className="grow row" role="cell">
            <span className="lic swatch" style={{ "--h": c.coverHue } as CSSProperties} aria-hidden="true">
              <Icon name="book" size={15} />
            </span>
            <span className="grow admin-title">
              <b>{c.title}</b>
              <small>{c.category ?? "Chưa có chủ đề"}</small>
            </span>
          </span>
          <span className="col-status" role="cell">
            {c.status === "published" ? <span className="tag sage">Đã đăng</span> : <span className="tag rose">Bản nháp</span>}
          </span>
          <small className="col-num" role="cell">
            {c.lessonCount} bài
          </small>
          <small className="col-num hide-s" role="cell" title="Số người đã xong mọi bài">
            {c.finishedCount} người
          </small>
        </Link>
      ))}
    </div>
  );
}
