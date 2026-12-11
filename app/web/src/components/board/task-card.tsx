"use client";

import { useSortable } from "@dnd-kit/sortable";
import Link from "next/link";
import type { CSSProperties } from "react";
import { commitOnEnter } from "@/components/admin/use-admin-action";
import { Icon } from "@/components/ui/icon";
import { zoomedTranslate } from "@/lib/css-zoom";
import { dueTag } from "@/lib/task-board";
import { MAX_NAME_LENGTH } from "@/lib/validation/admin-courses";
import type { BoardTask } from "@/server/queries/work";

export type CardHandlers = {
  today: string;
  /** hệ số zoom của khung chứa, đo lúc nhấc thẻ (xem lib/css-zoom.ts) */
  zoom: number;
  editingId: string | null;
  busy: boolean;
  onEdit: (id: string | null) => void;
  onRename: (task: BoardTask, title: string) => void;
  onDelete: (task: BoardTask) => void;
};

/** Phần nhìn thấy của thẻ việc (cũng dùng cho bản sao bay theo con trỏ lúc kéo). */
export function TaskCardBody({ task, h }: { task: BoardTask; h?: CardHandlers }) {
  const tag = dueTag(task.dueDate, task.col, h?.today ?? "");
  const editing = h?.editingId === task.id;
  return (
    <>
      {editing ? (
        <input
          className="kcard-edit"
          defaultValue={task.title}
          maxLength={MAX_NAME_LENGTH}
          aria-label="Tên việc"
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
          onKeyDown={(e) => commitOnEnter(e, task.title)}
          onBlur={(e) => h?.onRename(task, e.currentTarget.value)}
        />
      ) : (
        <button type="button" className="kcard-title" title="Bấm để đổi tên" onClick={() => h?.onEdit(task.id)}>
          <b>{task.title}</b>
        </button>
      )}
      {task.source.href ? (
        <Link className="kcard-src" href={task.source.href}>
          {task.source.label}
        </Link>
      ) : (
        <small>{task.source.label}</small>
      )}
      {tag && <span className={tag.tone ? `tag ${tag.tone}` : "tag"}>{tag.text}</span>}
      {h && !task.assigned && (
        <button type="button" className="ghost-ic kcard-del" aria-label={`Xoá việc ${task.title}`} title="Xoá việc" disabled={h.busy} onClick={() => h.onDelete(task)}>
          <Icon name="trash" size={13} />
        </button>
      )}
    </>
  );
}

/**
 * Thẻ việc kéo được (`.kcard.soft` của mockup): kéo cả thẻ bằng chuột hoặc giữ ngón tay;
 * bàn phím dùng nút "Di chuyển" (chỉ hiện khi Tab tới) — Space nhấc, mũi tên, Space thả.
 */
export function TaskCard({ task, h }: { task: BoardTask; h: CardHandlers }) {
  const editing = h.editingId === task.id;
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: task.id, disabled: editing });
  const style: CSSProperties = {
    transform: zoomedTranslate(transform, h.zoom),
    transition,
  };
  return (
    <article ref={setNodeRef} style={style} className={`kcard soft${isDragging ? " ghost" : ""}${editing ? " editing" : ""}`} {...listeners}>
      <TaskCardBody task={task} h={h} />
      <button type="button" className="kcard-move" ref={setActivatorNodeRef} {...attributes} aria-label={`Di chuyển việc ${task.title}`}>
        Di chuyển
      </button>
    </article>
  );
}
