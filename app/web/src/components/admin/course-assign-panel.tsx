"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { fullDay } from "@/lib/dates";
import type { AssignCourseInput } from "@/lib/validation/assignments";
import { assignCourse } from "@/server/actions/admin-assignments";
import type { AssignmentRow } from "@/server/queries/admin-progress";
import type { DepartmentOption, UserOption } from "@/server/queries/admin-users";
import { toast } from "@/stores/toast-store";
import { useAdminAction } from "./use-admin-action";

type Props = {
  course: { id: string; status: "draft" | "published" };
  departments: DepartmentOption[];
  users: UserOption[];
  assignments: AssignmentRow[];
  /** hôm nay theo giờ Việt Nam, "YYYY-MM-DD" — hạn không được sớm hơn */
  today: string;
};

/** "" (chưa chọn) | "all" | id phòng ban | "user" */
type Target = string;
const NONE = "";
const ALL = "all";
const ONE = "user";

/**
 * Khối "Giao khoá" ở cột phải màn soạn: chip chọn cả công ty / phòng ban / một người (như hàng chip của mockup),
 * hạn tuỳ chọn, rồi danh sách các lần đã giao. Giao lại cùng phạm vi: cập nhật hạn và bù việc cho người mới.
 */
export function CourseAssignPanel({ course, departments, users, assignments, today }: Props) {
  const { pending, run } = useAdminAction();
  // Chưa chọn sẵn phạm vi nào: bấm nhầm "Giao khoá" không thể thành giao cho cả công ty.
  const [target, setTarget] = useState<Target>(NONE);
  const [userId, setUserId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const isDraft = course.status !== "published";

  const existingFor = (t: Target, uid: string) =>
    assignments.find((a) => (t === ALL ? a.scope === "all" : t === ONE ? a.scope === "user" && a.userId === uid : a.scope === "department" && a.departmentId === t));
  const existing = existingFor(target, userId);

  // Chọn một phạm vi đã giao rồi → điền sẵn hạn cũ, để bấm "Giao lại" không lỡ tay xoá hạn.
  const pick = (t: Target, uid = userId) => {
    setTarget(t);
    setUserId(uid);
    setDueDate(existingFor(t, uid)?.dueDate ?? "");
    setError(null);
  };

  const onAssign = () => {
    if (target === NONE) return;
    const due = dueDate || null;
    let input: AssignCourseInput;
    if (target === ALL) input = { courseId: course.id, scope: "all", dueDate: due };
    else if (target === ONE) input = { courseId: course.id, scope: "user", userId, dueDate: due };
    else input = { courseId: course.id, scope: "department", departmentId: target, dueDate: due };
    setError(null);
    run(() => assignCourse(input), {
      onFail: setError,
      onOk: (r) => {
        if (r.created > 0) toast(r.repeated ? `Đã bù việc và thông báo cho ${r.created} người mới.` : `Đã giao cho ${r.created} người. Mỗi người có một việc và một thông báo.`);
        else if (r.total === 0) toast("Đã ghi lần giao. Phạm vi này chưa có ai — người mới vào sẽ tự nhận việc.");
        else toast(r.repeated ? "Đã cập nhật. Mọi người trong phạm vi này đã có việc của khoá rồi." : "Mọi người trong phạm vi này đã có việc của khoá rồi.");
      },
    });
  };

  return (
    <div className="soft stat assign-panel" aria-busy={pending}>
      <div className="eyebrow">Giao khoá</div>
      <label className="lb">Giao cho</label>
      <div className="chips" role="group" aria-label="Giao cho">
        <button type="button" className={target === ALL ? "chip on" : "chip"} aria-pressed={target === ALL} onClick={() => pick(ALL)}>
          Cả công ty
        </button>
        {departments.map((d) => (
          <button key={d.id} type="button" className={target === d.id ? "chip on" : "chip"} aria-pressed={target === d.id} onClick={() => pick(d.id)}>
            {d.name}
          </button>
        ))}
        <button type="button" className={target === ONE ? "chip on" : "chip"} aria-pressed={target === ONE} onClick={() => pick(ONE)}>
          <Icon name="user" size={13} /> Một người
        </button>
      </div>
      {target === ONE && (
        <div className="field">
          <Icon name="user" size={16} />
          <select value={userId} onChange={(e) => pick(ONE, e.target.value)} aria-label="Chọn người nhận">
            <option value="">Chọn người nhận…</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name ? `${u.name} — ${u.email}` : u.email}
              </option>
            ))}
          </select>
        </div>
      )}
      <label className="lb" htmlFor="assign-due">
        Hạn hoàn thành (không bắt buộc)
      </label>
      <div className="field">
        <Icon name="clock" size={16} />
        <input id="assign-due" type="date" min={today} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </div>
      {existing && <small className="form-hint">Phạm vi này đã được giao{existing.dueDate ? ` (hạn ${fullDay(existing.dueDate)})` : ""}. Giao lại sẽ cập nhật hạn và bù việc cho người mới, không sinh việc trùng.</small>}
      {isDraft && <small className="form-hint">Khoá đang là bản nháp. Đăng khoá rồi mới giao được.</small>}
      {error && (
        <small className="form-hint bad" role="alert">
          {error}
        </small>
      )}
      <div className="row" style={{ marginTop: 14, flexWrap: "wrap" }}>
        <button type="button" className="btn" disabled={pending || isDraft || target === NONE || (target === ONE && !userId)} onClick={onAssign}>
          <Icon name="check" size={14} /> {existing ? "Giao lại" : "Giao khoá"}
        </button>
        <Link className="btn line sm" href={`/admin/progress?course=${course.id}`}>
          <Icon name="chart" size={14} /> Xem tiến độ
        </Link>
      </div>
      {assignments.length > 0 && (
        <div className="assign-list">
          <label className="lb">Đã giao</label>
          {assignments.map((a) => (
            <div key={a.id} className="prow">
              <span className="grow">{a.target}</span>
              <small>{a.dueDate ? `hạn ${fullDay(a.dueDate)}` : "không hạn"}</small>
              <small>{a.taskCount} việc</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
