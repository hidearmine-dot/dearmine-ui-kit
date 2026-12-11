"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { TASK_COLUMN_NAME, type TaskColumn as Col } from "@/lib/task-board";
import type { BoardTask } from "@/server/queries/work";
import { TaskCard, type CardHandlers } from "./task-card";

/** id vùng thả của một cột (để thả được vào cột rỗng hoặc khoảng trống cuối cột). */
export const columnDropId = (col: Col) => `col:${col}`;

/** Một cột của bảng việc (`.kcol`): tên, số việc, các thẻ; viền hổ phách khi đang kéo thẻ ngang qua. */
export function TaskColumn({ col, tasks, over, h }: { col: Col; tasks: BoardTask[]; over: boolean; h: CardHandlers }) {
  const { setNodeRef } = useDroppable({ id: columnDropId(col) });
  return (
    <div ref={setNodeRef} className={over ? "kcol over" : "kcol"} role="group" aria-label={`${TASK_COLUMN_NAME[col]}, ${tasks.length} việc`}>
      <div className="row between">
        <b>{TASK_COLUMN_NAME[col]}</b>
        <small>{tasks.length}</small>
      </div>
      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        {tasks.map((t) => (
          <TaskCard key={t.id} task={t} h={h} />
        ))}
      </SortableContext>
    </div>
  );
}
