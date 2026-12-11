"use client";

import { useState, type FormEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { MAX_EMAIL_LENGTH } from "@/lib/validation/users";
import { deleteInvite, inviteEmail } from "@/server/actions/admin-users";
import type { AdminInvite, DepartmentOption } from "@/server/queries/admin-users";
import { toast } from "@/stores/toast-store";
import { useAdminAction } from "./use-admin-action";

/**
 * Lời mời ở /admin/users: mời một email kèm phòng ban, danh sách lời mời, xoá lời mời.
 * Lời mời là "vé vào cửa" được xét lại ở MỖI lần đăng nhập (lib/auth.ts) — xoá thì người đó không đăng nhập lại được.
 */
export function InvitePanel({ invites, departments }: { invites: AdminInvite[]; departments: DepartmentOption[] }) {
  const { pending, run } = useAdminAction();
  const [email, setEmail] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const onInvite = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setError(null);
    run(() => inviteEmail({ email, departmentId: departmentId || null }), {
      onFail: setError,
      onOk: (r) => {
        setEmail("");
        toast(r.alreadyUser ? "Người này đã có tài khoản. Mình giữ lời mời để họ đăng nhập lại được." : "Đã mời. Người này đăng nhập bằng Google là vào được.");
      },
    });
  };

  const onDelete = (invite: AdminInvite) => {
    const warn = "Người này sẽ không đăng nhập lại được sau khi phiên đăng nhập hiện tại hết hạn (trừ khi email thuộc miền công ty). Tài khoản và tiến độ đã có vẫn giữ nguyên; muốn chặn ngay thì dùng nút Khoá.";
    if (!window.confirm(`Xoá lời mời của ${invite.email}?\n\n${warn}`)) return;
    setError(null);
    run(() => deleteInvite({ id: invite.id }), { success: "Đã xoá lời mời.", onFail: setError });
  };

  return (
    <div className="soft stat" aria-busy={pending}>
      <div className="eyebrow">Mời người mới</div>
      <form onSubmit={onInvite}>
        <label className="lb" htmlFor="invite-email">
          Email Google của người được mời
        </label>
        <div className="field">
          <Icon name="user" size={16} />
          <input id="invite-email" type="email" value={email} maxLength={MAX_EMAIL_LENGTH} placeholder="ten@congty.com" autoComplete="off" onChange={(e) => setEmail(e.target.value)} />
        </div>
        <label className="lb" htmlFor="invite-dept">
          Phòng ban
        </label>
        <div className="field">
          <Icon name="folder" size={16} />
          <select id="invite-dept" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
            <option value="">Chưa xếp phòng</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        {error && (
          <small className="form-hint bad" role="alert">
            {error}
          </small>
        )}
        <button type="submit" className="btn sm" style={{ marginTop: 14 }} disabled={pending || !email.trim()}>
          <Icon name="plus" size={14} /> Mời
        </button>
      </form>

      <label className="lb">Lời mời đã gửi ({invites.length})</label>
      {invites.length === 0 ? (
        <small>Chưa có lời mời nào. Người ngoài miền email công ty cần được mời mới đăng nhập được.</small>
      ) : (
        <div className="invite-list">
          {invites.map((i) => (
            <div key={i.id} className="prow">
              <span className="grow admin-title">
                <b>{i.email}</b>
                <small>
                  {i.departmentName ?? "Chưa xếp phòng"} · {i.joined ? "đã vào" : "chưa vào"}
                </small>
              </span>
              <button type="button" className="ghost-ic" aria-label={`Xoá lời mời của ${i.email}`} title="Xoá lời mời" disabled={pending} onClick={() => onDelete(i)}>
                <Icon name="trash" size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
      <small className="form-hint">Lời mời được xét lại ở mỗi lần đăng nhập: xoá lời mời thì người đó không đăng nhập lại được sau khi phiên hết hạn.</small>
    </div>
  );
}
