"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  type DraggableAttributes,
  type DraggableSyntheticListeners,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { createContext, useContext, useId, useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import type { IconName } from "@/components/ui/icon-paths";
import { effectiveZoom, zoomedTranslate } from "@/lib/css-zoom";

// Danh sách kéo đổi thứ tự bằng dnd-kit: chuột, cảm ứng và bàn phím (Space nhấc, ↑ ↓ di chuyển, Space thả, Esc huỷ).
// Chỉ kéo được bằng tay nắm (ô icon bên trái) để ô nhập chữ trong hàng vẫn gõ, bôi chữ bình thường.

const instructions = {
  draggable: "Nhấn Space để nhấc, dùng phím mũi tên lên xuống để đổi chỗ, Space lần nữa để thả, Esc để huỷ.",
};
const announcements = {
  onDragStart: () => "Đã nhấc lên.",
  onDragOver: () => "Đang di chuyển.",
  onDragEnd: () => "Đã thả vào chỗ mới.",
  onDragCancel: () => "Đã huỷ, giữ thứ tự cũ.",
};

/** Hệ số zoom của vùng chứa danh sách, đo lúc nhấc hàng (xem lib/css-zoom.ts). */
const ZoomContext = createContext(1);

export function SortableList({ ids, onMove, children }: { ids: string[]; onMove: (from: number, to: number) => void; children: ReactNode }) {
  // id cố định để thuộc tính aria của dnd-kit giống nhau giữa HTML máy chủ và trình duyệt.
  const id = useId();
  const [zoom, setZoom] = useState(1);
  const onDragStart = ({ activatorEvent }: DragStartEvent) => setZoom(effectiveZoom(activatorEvent.target));
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from >= 0 && to >= 0) onMove(from, to);
  };
  return (
    <DndContext id={id} sensors={sensors} collisionDetection={closestCenter} onDragStart={onDragStart} onDragEnd={onDragEnd} accessibility={{ screenReaderInstructions: instructions, announcements }}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ZoomContext.Provider value={zoom}>{children}</ZoomContext.Provider>
      </SortableContext>
    </DndContext>
  );
}

/** Thuộc tính gắn vào tay nắm (nút kéo). */
export type DragHandleProps = { setActivator: (element: HTMLElement | null) => void; attributes: DraggableAttributes; listeners: DraggableSyntheticListeners };

/** Tay nắm: ô icon bên trái hàng (như `.lic` của mockup), con trỏ hình bàn tay. */
export function DragHandle({ handle: { setActivator, attributes, listeners }, icon, label }: { handle: DragHandleProps; icon: IconName; label: string }) {
  return (
    <button
      type="button"
      className="lic grab"
      ref={setActivator}
      {...attributes}
      {...listeners}
      aria-label={`Kéo để đổi thứ tự: ${label}`}
      title="Kéo để đổi thứ tự"
    >
      <Icon name={icon} size={16} />
    </button>
  );
}

export function SortableItem({ id, className, children }: { id: string; className?: string; children: (handle: DragHandleProps) => ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const zoom = useContext(ZoomContext);
  const style: CSSProperties = {
    transform: zoomedTranslate(transform, zoom),
    transition,
    position: "relative",
    zIndex: isDragging ? 5 : undefined,
  };
  return (
    <div ref={setNodeRef} style={style} className={`${className ?? ""}${isDragging ? " dragging" : ""}`}>
      {children({ setActivator: setActivatorNodeRef, attributes, listeners })}
    </div>
  );
}
