"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { RESOURCE_TYPE_NAME, resourceColorClass } from "@/lib/resource-source";
import { deleteResource } from "@/server/actions/admin-library";
import type { AdminResource, LibraryFolder } from "@/server/queries/library";
import { ResourceForm } from "./resource-form";
import { useAdminAction } from "./use-admin-action";

/** Danh sách tài liệu ở /admin/library: bấm một hàng để sửa (form mở ngay dưới hàng), thùng rác để xoá mềm; "Thêm tài liệu" mở form mới ở đầu. */
export function AdminResourceList({ resources, folders }: { resources: AdminResource[]; folders: LibraryFolder[] }) {
  const { pending, run } = useAdminAction();
  // "new" = form tài liệu mới; id = đang sửa tài liệu đó; null = không mở form
  const [open, setOpen] = useState<string | null>(null);
  const close = () => setOpen(null);

  const onDelete = (r: AdminResource) => {
    if (!window.confirm(`Xoá tài liệu “${r.title}”? Tài liệu sẽ biến khỏi Kho học liệu của mọi người.`)) return;
    run(() => deleteResource({ id: r.id }), { success: "Đã xoá tài liệu.", onOk: () => open === r.id && close() });
  };

  return (
    <div>
      <div className="sheet-head">
        <div>
          <div className="eyebrow">Chỉ Admin thấy màn này</div>
          <h2>Quản lý kho học liệu</h2>
        </div>
        {open !== "new" && (
          <button className="btn sm" onClick={() => setOpen("new")}>
            <Icon name="plus" size={14} /> Thêm tài liệu
          </button>
        )}
      </div>

      {open === "new" && <ResourceForm resource={null} folders={folders} onClose={close} />}

      <div className="rows admin-table" aria-busy={pending}>
        {resources.map((r) => (
          <div key={r.id}>
            <div className={open === r.id ? "drow on" : "drow"}>
              <button className="drow-pick" aria-expanded={open === r.id} aria-label={`Sửa tài liệu ${r.title}`} onClick={() => setOpen(open === r.id ? null : r.id)}>
                <span className={`lic ${resourceColorClass(r.type)}`}>
                  <Icon name={r.type} size={17} />
                </span>
                <span className="grow admin-title">
                  <b>{r.title}</b>
                  <small>{[RESOURCE_TYPE_NAME[r.type], r.folderName ?? "Chưa xếp thư mục", r.note].filter(Boolean).join(" · ")}</small>
                </span>
                <small className="hide-s">cập nhật {r.dateLabel}</small>
              </button>
              <button className="ghost-ic" aria-label={`Xoá tài liệu ${r.title}`} title="Xoá tài liệu" disabled={pending} onClick={() => onDelete(r)}>
                <Icon name="trash" size={14} />
              </button>
            </div>
            {open === r.id && <ResourceForm key={r.id} resource={r} folders={folders} onClose={close} />}
          </div>
        ))}
        {resources.length === 0 && open !== "new" && (
          <div className="empty">
            <p className="mute">Kho học liệu chưa có tài liệu nào. Thêm tài liệu đầu tiên nhé.</p>
            <button className="btn line sm" style={{ marginTop: 14 }} onClick={() => setOpen("new")}>
              <Icon name="plus" size={14} /> Thêm tài liệu
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
