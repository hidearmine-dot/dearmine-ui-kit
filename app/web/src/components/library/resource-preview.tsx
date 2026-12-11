import { Icon } from "@/components/ui/icon";
import { RESOURCE_TYPE_NAME, resourceColorClass } from "@/lib/resource-source";
import type { LibraryResource } from "@/server/queries/library";

type Props = { resource: LibraryResource | null; busy: boolean; onOpen: (r: LibraryResource) => void; onAddTask: (r: LibraryResource) => void };

/** Thẻ xem trước bên phải (aside.preview của mockup): biểu tượng loại, tên, dòng phụ, nút "Mở xem", "Thêm vào việc cần học". */
export function ResourcePreview({ resource, busy, onOpen, onAddTask }: Props) {
  if (!resource) {
    return (
      <aside className="preview soft" aria-label="Xem trước">
        <div className="pv">
          <Icon name="folder" size={40} />
        </div>
        <p className="mute">Chọn một tài liệu để xem trước nhé.</p>
      </aside>
    );
  }
  const meta = [resource.folderName, resource.note].filter(Boolean).join(" · ");
  return (
    <aside className="preview soft" aria-label="Xem trước" aria-live="polite">
      <div className={`pv ${resourceColorClass(resource.type)}`}>
        <Icon name={resource.type} size={40} />
      </div>
      <span className="tag">{RESOURCE_TYPE_NAME[resource.type]}</span>
      <h3>{resource.title}</h3>
      <small>
        {meta ? `${meta} · ` : ""}cập nhật {resource.dateLabel}
      </small>
      <button className="btn" style={{ marginTop: 14 }} onClick={() => onOpen(resource)}>
        Mở xem
      </button>
      <button className="btn line sm" disabled={busy} onClick={() => onAddTask(resource)}>
        Thêm vào việc cần học
      </button>
    </aside>
  );
}
