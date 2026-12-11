"use client";

import { DndContext, DragOverlay } from "@dnd-kit/core";
import Link from "next/link";
import { useId, useOptimistic, useState } from "react";
import { createPortal } from "react-dom";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { Icon } from "@/components/ui/icon";
import { TASK_COLUMN_NAME, TASK_COLUMNS } from "@/lib/task-board";
import { createTask, deleteTask, moveTask, renameTask } from "@/server/actions/tasks";
import type { BoardTask } from "@/server/queries/work";
import { TaskCardBody, type CardHandlers } from "./task-card";
import { TaskColumn } from "./task-column";
import { useBoardDrag } from "./use-board-drag";

const instructions = {
  draggable: "Nhấn Space để nhấc việc, dùng phím mũi tên để chuyển chỗ hoặc sang cột khác, Space lần nữa để thả, Esc để huỷ.",
};

/**
 * Bảng việc (/board): ba cột Cần học · Đang học · Đã xong như mockup, kéo thả bằng dnd-kit (chuột, cảm ứng, bàn phím).
 * Thả thẻ → hiện ngay chỗ mới rồi mới báo máy chủ; máy chủ từ chối thì trang vẽ lại theo dữ liệu thật.
 */
export function TaskBoard({ tasks, today }: { tasks: BoardTask[]; today: string }) {
  const dndId = useId();
  const { pending, run } = useAdminAction();
  const [shown, setShown] = useOptimistic(tasks, (_cur, next: BoardTask[]) => next);
  const [editingId, setEditingId] = useState<string | null>(null);

  const { drag, sensors, collisionDetection, onDragStart, onDragOver, onDragEnd, onDragCancel } = useBoardDrag(shown, (taskId, col, index, next) =>
    run(() => moveTask({ taskId, col, index }), { before: () => setShown(next) }),
  );
  const list = drag?.list ?? shown;
  const activeTask = drag ? list.find((t) => t.id === drag.id) : undefined;

  const onAdd = () => run(() => createTask(), { onOk: (r) => setEditingId(r.taskId) });
  const onRename = (task: BoardTask, raw: string) => {
    setEditingId(null);
    const title = raw.trim();
    if (!title || title === task.title) return;
    run(() => renameTask({ taskId: task.id, title }), { before: () => setShown(shown.map((t) => (t.id === task.id ? { ...t, title } : t))) });
  };
  const onDelete = (task: BoardTask) => {
    if (!window.confirm(`Xoá việc “${task.title}”?`)) return;
    run(() => deleteTask({ taskId: task.id }), { success: "Đã xoá việc.", before: () => setShown(shown.filter((t) => t.id !== task.id)) });
  };
  const h: CardHandlers = { today, zoom: drag?.zoom ?? 1, editingId, busy: pending, onEdit: setEditingId, onRename, onDelete };

  return (
    <section className="glass sheet rise" aria-busy={pending}>
      <div className="sheet-head">
        <div>
          <div className="eyebrow">Kéo thẻ để đổi cột</div>
          <h2>Bảng việc &amp; bài tập</h2>
        </div>
        <button type="button" className="btn line sm" disabled={pending} onClick={onAdd}>
          <Icon name="plus" size={14} /> Thêm việc
        </button>
      </div>

      {list.length === 0 ? (
        <div className="empty">
          <p className="mute">Bảng việc của bạn đang trống. Thêm việc đầu tiên, hoặc chọn một khoá để học nhé.</p>
          <div className="row" style={{ justifyContent: "center", marginTop: 14, flexWrap: "wrap" }}>
            <button type="button" className="btn sm" disabled={pending} onClick={onAdd}>
              <Icon name="plus" size={14} /> Thêm việc
            </button>
            <Link className="btn line sm" href="/courses">
              <Icon name="book" size={14} /> Xem khoá học
            </Link>
          </div>
        </div>
      ) : (
        <DndContext
          id={dndId}
          sensors={sensors}
          collisionDetection={collisionDetection}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragEnd={onDragEnd}
          onDragCancel={onDragCancel}
          accessibility={{
            screenReaderInstructions: instructions,
            announcements: {
              onDragStart: () => "Đã nhấc việc lên.",
              onDragOver: () => (drag?.overCol ? `Đang ở cột ${TASK_COLUMN_NAME[drag.overCol]}.` : "Đang di chuyển."),
              onDragEnd: () => "Đã thả việc vào chỗ mới.",
              onDragCancel: () => "Đã huỷ, việc về chỗ cũ.",
            },
          }}
        >
          <div className="kanban">
            {TASK_COLUMNS.map((col) => (
              <TaskColumn key={col} col={col} tasks={list.filter((t) => t.col === col)} over={drag?.overCol === col} h={h} />
            ))}
          </div>
          {drag &&
            createPortal(
              // Bản sao bay theo con trỏ nằm ngoài #view (ngoài vùng zoom và khung kính) nên tự phóng theo cùng hệ số.
              <DragOverlay dropAnimation={null}>
                {activeTask && (
                  <article className="kcard soft dragging" style={{ zoom: drag.zoom }}>
                    <TaskCardBody task={activeTask} />
                  </article>
                )}
              </DragOverlay>,
              document.body,
            )}
        </DndContext>
      )}
    </section>
  );
}
