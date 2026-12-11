"use client";

import { useState } from "react";
import { ROLE_NAME, type UserRole } from "@/lib/user-admin-rules";
import { setUserDepartment, setUserRole, setUserStatus } from "@/server/actions/admin-users";
import type { AdminUserRow, DepartmentOption } from "@/server/queries/admin-users";
import { useAdminAction } from "./use-admin-action";

export type UserTableRow = Omit<AdminUserRow, "lastSeenAt"> & { /** "5 phút trước", "Chưa vào lần nào" — máy chủ viết sẵn */ lastSeen: string };

const NO_DEPARTMENT = "";

/**
 * Danh sách người dùng ở /admin/users: đổi vai, đổi phòng ban, khoá / mở khoá ngay trên hàng.
 * Ô chọn luôn hiện giá trị thật của máy chủ: bị từ chối (tự hạ vai, tự khoá, Admin cuối cùng) thì ô trở về như cũ
 * và lời giải thích hiện phía trên danh sách.
 */
export function UserTable({ rows, departments, meId }: { rows: UserTableRow[]; departments: DepartmentOption[]; meId: string }) {
  const { pending, run } = useAdminAction();
  const [error, setError] = useState<string | null>(null);
  const label = (u: UserTableRow) => u.name || u.email;

  const act = (action: () => Promise<{ ok: true } | { ok: false; message: string }>, success: string) => {
    setError(null);
    run(action, { success, onFail: setError });
  };

  const onRole = (u: UserTableRow, role: UserRole) => {
    if (role === u.role) return;
    if (role === "admin" && !window.confirm(`Cho ${label(u)} làm Admin? Admin soạn được mọi khoá, giao khoá và xem tiến độ của mọi người.`)) return;
    act(() => setUserRole({ userId: u.id, role }), `Đã đổi vai của ${label(u)} thành ${ROLE_NAME[role]}.`);
  };

  const onDepartment = (u: UserTableRow, value: string) => {
    const departmentId = value === NO_DEPARTMENT ? null : value;
    if (departmentId === u.departmentId) return;
    act(() => setUserDepartment({ userId: u.id, departmentId }), `Đã đổi phòng ban của ${label(u)}.`);
  };

  const onStatus = (u: UserTableRow) => {
    const blocking = u.status === "active";
    if (blocking && !window.confirm(`Khoá ${label(u)}? Lần tải trang kế tiếp, người này sẽ bị đưa về màn đăng nhập và không vào lại được cho tới khi bạn mở khoá.`)) return;
    act(() => setUserStatus({ userId: u.id, status: blocking ? "blocked" : "active" }), blocking ? `Đã khoá ${label(u)}.` : `Đã mở khoá ${label(u)}.`);
  };

  return (
    <div aria-busy={pending}>
      {error && (
        <p className="form-hint bad user-error" role="alert">
          {error}
        </p>
      )}
      <div className="rows user-table">
        {rows.map((u) => (
          <div key={u.id} className={u.status === "blocked" ? "drow urow off" : "drow urow"}>
            <span className="avatar" style={{ width: 30, height: 30, fontSize: 12 }} aria-hidden="true">
              {(label(u).trim()[0] ?? "?").toUpperCase()}
            </span>
            <span className="grow admin-title">
              <b>
                {label(u)}
                {u.id === meId ? " (bạn)" : ""}
              </b>
              <small>{u.email}</small>
              <small>{u.lastSeen}</small>
            </span>
            {u.status === "blocked" && <span className="tag rose">Đã khoá</span>}
            <span className="field mini">
              <select value={u.role} disabled={pending} aria-label={`Vai của ${label(u)}`} onChange={(e) => onRole(u, e.target.value as UserRole)}>
                <option value="learner">{ROLE_NAME.learner}</option>
                <option value="admin">{ROLE_NAME.admin}</option>
              </select>
            </span>
            <span className="field mini">
              <select value={u.departmentId ?? NO_DEPARTMENT} disabled={pending} aria-label={`Phòng ban của ${label(u)}`} onChange={(e) => onDepartment(u, e.target.value)}>
                <option value={NO_DEPARTMENT}>Chưa xếp phòng</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </span>
            <button type="button" className="btn line sm" disabled={pending} onClick={() => onStatus(u)}>
              {u.status === "active" ? "Khoá" : "Mở khoá"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
