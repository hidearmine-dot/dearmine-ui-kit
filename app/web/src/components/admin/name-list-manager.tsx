"use client";

import { useOptimistic, useState, type FormEvent } from "react";
import { Icon } from "@/components/ui/icon";
import type { IconName } from "@/components/ui/icon-paths";
import { moveItem } from "@/lib/course-order";
import { MAX_NAME_LENGTH } from "@/lib/validation/admin-courses";
import { DragHandle, SortableItem, SortableList } from "./sortable";
import { commitOnEnter, useAdminAction } from "./use-admin-action";

export type NameItem = { id: string; name: string; /** số bản ghi đang dùng; còn dùng thì chưa xoá được */ count: number };
type Result = { ok: true } | { ok: false; message: string };

export type NameListActions = {
  create: (input: { name: string }) => Promise<Result>;
  rename: (input: { id: string; name: string }) => Promise<Result>;
  reorder: (input: { ids: string[] }) => Promise<Result>;
  remove: (input: { id: string }) => Promise<Result>;
};

export type NameListText = {
  eyebrow: string;
  heading: string;
  hint: string;
  /** "chủ đề", "thư mục" — dùng trong nhãn nút và thông báo */
  noun: string;
  /** đơn vị đếm: "khoá", "tài liệu" */
  unit: string;
  empty: string;
  addLabel: string;
  /** icon trên tay nắm kéo; mặc định là thư mục */
  icon?: IconName;
  /** câu nói thêm trong hộp hỏi lại khi xoá (hệ quả của việc xoá) */
  deleteNote?: string;
};

/**
 * Danh sách tên có thể thêm, đổi tên tại chỗ, kéo sắp xếp, xoá khi không còn gì dùng.
 * Dùng cho chủ đề khoá học (GĐ4), thư mục Kho học liệu (GĐ5) và phòng ban (GĐ6).
 */
export function NameListManager({ items, actions, text }: { items: NameItem[]; actions: NameListActions; text: NameListText }) {
  const { pending, run } = useAdminAction();
  const [order, setOrder] = useOptimistic(items);
  const [draft, setDraft] = useState("");
  const ids = order.map((c) => c.id);
  const { noun, unit } = text;

  const onMove = (from: number, to: number) => {
    const next = moveItem(order, from, to);
    run(() => actions.reorder({ ids: next.map((c) => c.id) }), { before: () => setOrder(next) });
  };

  const onRename = (c: NameItem, input: HTMLInputElement) => {
    const name = input.value.trim();
    if (!name) input.value = c.name;
    else if (name !== c.name) run(() => actions.rename({ id: c.id, name }), { success: `Đã đổi tên ${noun}.`, onFail: () => (input.value = c.name) });
  };

  const onDelete = (c: NameItem) => {
    if (!window.confirm(`Xoá ${noun} “${c.name}”?${text.deleteNote ? ` ${text.deleteNote}` : ""}`)) return;
    run(() => actions.remove({ id: c.id }), { success: `Đã xoá ${noun}.` });
  };

  const onAdd = (e: FormEvent) => {
    e.preventDefault();
    const name = draft.trim();
    if (!name) return;
    run(() => actions.create({ name }), { success: `Đã thêm ${noun}.`, onOk: () => setDraft("") });
  };

  return (
    <div aria-busy={pending}>
      <div className="eyebrow">{text.eyebrow}</div>
      <h3 style={{ margin: "6px 0 4px" }}>{text.heading}</h3>
      <small>{text.hint}</small>
      <div className="admin-list" style={{ marginTop: 12 }}>
        <SortableList ids={ids} onMove={onMove}>
          {order.map((c) => (
            <SortableItem key={c.id} id={c.id} className="field lrow">
              {(handle) => (
                <>
                  <DragHandle handle={handle} icon={text.icon ?? "folder"} label={c.name} />
                  <input
                    key={c.name}
                    defaultValue={c.name}
                    maxLength={MAX_NAME_LENGTH}
                    aria-label={`Tên ${noun} ${c.name}`}
                    onBlur={(e) => onRename(c, e.currentTarget)}
                    onKeyDown={(e) => commitOnEnter(e, c.name)}
                  />
                  <small>
                    {c.count} {unit}
                  </small>
                  <button
                    type="button"
                    className="ghost-ic"
                    aria-label={`Xoá ${noun} ${c.name}`}
                    title={c.count > 0 ? `Còn ${unit} dùng ${noun} này nên chưa xoá được` : `Xoá ${noun}`}
                    disabled={c.count > 0 || pending}
                    onClick={() => onDelete(c)}
                  >
                    <Icon name="trash" size={14} />
                  </button>
                </>
              )}
            </SortableItem>
          ))}
        </SortableList>
        {order.length === 0 && <p className="mute">{text.empty}</p>}
      </div>
      <form className="field" style={{ marginTop: 10 }} onSubmit={onAdd}>
        <Icon name="plus" size={16} />
        <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={MAX_NAME_LENGTH} placeholder={`Tên ${noun} mới`} aria-label={`Tên ${noun} mới`} />
        <button type="submit" className="btn line sm" disabled={pending || !draft.trim()}>
          {text.addLabel}
        </button>
      </form>
    </div>
  );
}
