import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";
import { dueTag } from "@/lib/task-board";
import type { ProgressPerson } from "@/server/queries/admin-progress";

type Props = {
  people: ProgressPerson[];
  /** khoá đã giao cho ai chưa (để phân biệt "chưa giao" với "lọc ra rỗng") */
  assigned: boolean;
  today: string;
  courseId: string;
};

/** Bảng người được giao × % × hạn (hàng `.prow` của mockup, thêm phòng ban và hạn). */
export function ProgressTable({ people, assigned, today, courseId }: Props) {
  if (people.length === 0) {
    return (
      <div className="empty">
        <p className="mute">{assigned ? "Phòng ban này không có ai được giao khoá này." : "Khoá này chưa giao cho ai. Giao khoá để bắt đầu theo dõi nhé."}</p>
        {!assigned && (
          <Link className="btn line sm" href={`/admin/courses/${courseId}`} style={{ marginTop: 14 }}>
            <Icon name="check" size={14} /> Giao khoá này
          </Link>
        )}
      </div>
    );
  }
  return (
    <div className="rows admin-table progress-table" role="table" aria-label="Tiến độ của người được giao">
      <div className="drow admin-thead" role="row">
        <small className="grow" role="columnheader">
          Người học · phòng ban
        </small>
        <small className="col-bar" role="columnheader">
          Tiến độ
        </small>
        <small className="col-due" role="columnheader">
          Hạn
        </small>
      </div>
      {people.map((p) => {
        const due = p.percent >= 100 ? { text: "Đã xong", tone: "sage" } : dueTag(p.dueDate, "todo", today);
        return (
          <div key={p.userId} className="drow" role="row">
            <span className="grow row" role="cell">
              <span className="avatar" style={{ width: 26, height: 26, fontSize: 11 }} aria-hidden="true">
                {(p.name.trim()[0] ?? p.email[0] ?? "?").toUpperCase()}
              </span>
              <span className="grow admin-title">
                <b>{p.name || p.email}</b>
                <small>{p.departmentName ?? "Chưa xếp phòng"}</small>
              </span>
            </span>
            <span className="col-bar row" role="cell">
              <ProgressBar percent={p.percent} grow label={`Tiến độ của ${p.name || p.email}`} />
              <small>{p.percent}%</small>
            </span>
            <span className="col-due" role="cell">
              {due ? <span className={due.tone ? `tag ${due.tone}` : "tag"}>{due.text}</span> : <small>—</small>}
            </span>
          </div>
        );
      })}
    </div>
  );
}
