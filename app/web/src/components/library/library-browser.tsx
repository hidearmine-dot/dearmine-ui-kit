"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { Icon } from "@/components/ui/icon";
import { Pager } from "@/components/ui/pager";
import { RESOURCE_FILTER_NAME, RESOURCE_TYPES, resourceColorClass } from "@/lib/resource-source";
import { libraryHref, type LibraryFilter } from "@/lib/validation/library";
import { togglePin } from "@/server/actions/library";
import { addResourceTask } from "@/server/actions/tasks";
import type { LibraryFolder, LibraryPage, LibraryResource } from "@/server/queries/library";
import { toast } from "@/stores/toast-store";
import { ResourcePreview } from "./resource-preview";
import { ResourceViewer } from "./resource-viewer";

/** Đã ghim lên đầu; trong mỗi nhóm giữ thứ tự máy chủ gửi (mới cập nhật trước). */
function pinnedFirst(list: LibraryResource[]): LibraryResource[] {
  return [...list.filter((r) => r.pinned), ...list.filter((r) => !r.pinned)];
}

/**
 * Kho học liệu: thư mục trái, hàng lọc loại, danh sách, thẻ xem trước phải (như mockup).
 * Lọc và chia trang ở máy chủ (50 dòng mỗi trang) qua thanh địa chỉ, nên lọc vẫn đúng khi kho dài nhiều trang.
 * Ghim hiện ngay rồi mới báo máy chủ; "Mở xem" mở khung nhúng lớn trong bảng phủ.
 */
export function LibraryBrowser({ folders, data, filter, isAdmin }: { folders: LibraryFolder[]; data: LibraryPage; filter: LibraryFilter; isAdmin: boolean }) {
  const router = useRouter();
  const [navigating, startNav] = useTransition();
  const [selId, setSelId] = useState<string | null>(null);
  const [viewing, setViewing] = useState<LibraryResource | null>(null);
  const { pending, run } = useAdminAction();
  const [items, flipPin] = useOptimistic(data.items, (cur, id: string) => cur.map((r) => (r.id === id ? { ...r, pinned: !r.pinned } : r)));

  const list = useMemo(() => pinnedFirst(items), [items]);
  const selected = list.find((r) => r.id === selId) ?? list[0] ?? null;
  const { at } = data;

  // Đổi lọc → về trang 1 của bộ lọc mới; giữ chỗ cuộn để hàng nút không nhảy.
  const go = (next: LibraryFilter) => startNav(() => router.push(libraryHref(next), { scroll: false }));

  const onPin = (r: LibraryResource) =>
    run(() => togglePin({ resourceId: r.id }), {
      before: () => flipPin(r.id),
      onOk: (res) => toast(res.pinned ? "Đã ghim lên đầu danh sách." : "Đã bỏ ghim."),
    });

  const onAddTask = (r: LibraryResource) => run(() => addResourceTask({ resourceId: r.id }), { success: "Đã thêm vào Bảng việc." });

  return (
    <section className="glass sheet lib rise">
      <aside aria-label="Thư mục">
        <div className="eyebrow">Thư mục</div>
        <FolderButton name="Tất cả" count={data.allCount} on={filter.folderId === null} onClick={() => go({ ...filter, folderId: null })} />
        {folders.map((f) => (
          <FolderButton key={f.id} name={f.name} count={f.count} on={filter.folderId === f.id} onClick={() => go({ ...filter, folderId: f.id })} />
        ))}
        {isAdmin && (
          <Link className="btn line sm" href="/admin/library" style={{ marginTop: 16 }}>
            <Icon name="upload" size={14} /> Đăng học liệu
          </Link>
        )}
      </aside>

      <div className="grow">
        <div className="sheet-head">
          <div>
            <div className="eyebrow">Tài liệu lẻ, tra nhanh</div>
            <h2>Kho học liệu</h2>
          </div>
        </div>
        <div className="chips" role="group" aria-label="Lọc theo loại">
          {([null, ...RESOURCE_TYPES] as const).map((k) => (
            <button key={k ?? "all"} className={k === filter.type ? "chip on" : "chip"} aria-pressed={k === filter.type} onClick={() => go({ ...filter, type: k })}>
              {k === null ? "Mọi loại" : RESOURCE_FILTER_NAME[k]}
            </button>
          ))}
        </div>
        <div className="rows" aria-busy={pending || navigating} style={navigating ? { opacity: 0.6 } : undefined}>
          {list.map((r) => (
            <div key={r.id} className={r.id === selected?.id ? "drow on" : "drow"}>
              <button className="drow-pick" aria-pressed={r.id === selected?.id} onClick={() => setSelId(r.id)}>
                <span className={`lic ${resourceColorClass(r.type)}`}>
                  <Icon name={r.type} size={17} />
                </span>
                <b className="grow">{r.title}</b>
                <small className="hide-s">{r.folderName ?? ""}</small>
                <small className="hide-s">{r.note}</small>
                <small>{r.dateLabel}</small>
              </button>
              <button
                className={r.pinned ? "pinb on" : "pinb"}
                aria-pressed={r.pinned}
                aria-label={`${r.pinned ? "Bỏ ghim" : "Ghim"}: ${r.title}`}
                title={r.pinned ? "Bỏ ghim" : "Ghim"}
                onClick={() => onPin(r)}
              >
                <Icon name="pin" size={15} />
              </button>
            </div>
          ))}
          {list.length === 0 && <EmptyList total={data.allCount} typed={filter.type !== null} isAdmin={isAdmin} />}
        </div>
        <Pager
          at={at}
          unit="tài liệu"
          hrefs={{ prev: at.page > 1 ? libraryHref(filter, at.page - 1) : null, next: at.page < at.pages ? libraryHref(filter, at.page + 1) : null }}
        />
      </div>

      <ResourcePreview resource={selected} busy={pending} onOpen={setViewing} onAddTask={onAddTask} />
      {viewing && <ResourceViewer resource={viewing} onClose={() => setViewing(null)} />}
    </section>
  );
}

function FolderButton({ name, count, on, onClick }: { name: string; count: number; on: boolean; onClick: () => void }) {
  return (
    <button className={on ? "frow on" : "frow"} aria-pressed={on} onClick={onClick}>
      <Icon name="folder" size={16} />
      <span className="grow">{name}</span>
      <small>{count}</small>
    </button>
  );
}

function EmptyList({ total, typed, isAdmin }: { total: number; typed: boolean; isAdmin: boolean }) {
  if (total > 0) return <p className="mute empty">{typed ? "Thư mục này chưa có tài liệu loại đó." : "Thư mục này chưa có tài liệu nào."}</p>;
  return (
    <div className="empty">
      <p className="mute">Kho học liệu chưa có tài liệu nào. {isAdmin ? "Đăng tài liệu đầu tiên nhé." : "Khi có tài liệu mới, mình sẽ để ở đây."}</p>
      {isAdmin && (
        <Link className="btn line sm" href="/admin/library" style={{ marginTop: 14 }}>
          <Icon name="upload" size={14} /> Đăng học liệu
        </Link>
      )}
    </div>
  );
}
