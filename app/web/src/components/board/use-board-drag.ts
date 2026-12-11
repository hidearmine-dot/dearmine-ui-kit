"use client";

import {
  closestCenter,
  getFirstCollision,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  rectIntersection,
  TouchSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useCallback, useEffect, useRef, useState } from "react";
import { effectiveZoom } from "@/lib/css-zoom";
import { indexInColumn, placeTask, TASK_COLUMNS, type TaskColumn as Col } from "@/lib/task-board";
import type { BoardTask } from "@/server/queries/work";
import { columnDropId } from "./task-column";

type DragState = { id: string; list: BoardTask[]; overCol: Col | null; zoom: number };

const columnOfDropId = (id: string) => TASK_COLUMNS.find((c) => columnDropId(c) === id) ?? null;
/** Cột của một vùng thả: id cột → cột đó; id thẻ → cột thẻ đang đứng. */
const columnOf = (overId: string, list: BoardTask[]) => columnOfDropId(overId) ?? list.find((t) => t.id === overId)?.col ?? null;

/**
 * Trạng thái kéo thả của bảng việc. Trong lúc kéo, danh sách hiển thị là bản tạm (`drag.list`);
 * thả xong mới gọi `onMove(taskId, cột, vị trí, danh sách mới)` để ghi máy chủ.
 * Chuột: kéo quá 6px. Cảm ứng: giữ 180ms rồi kéo (vuốt nhanh vẫn cuộn trang). Bàn phím: Space, mũi tên.
 */
export function useBoardDrag(tasks: BoardTask[], onMove: (taskId: string, col: Col, index: number, next: BoardTask[]) => void) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // Cho hàm dò va chạm đọc danh sách mới nhất mà không phải tạo lại hàm (tạo lại là dnd-kit đo lại mọi thứ).
  const listRef = useRef(tasks);
  const lastOverId = useRef<string | null>(null);
  const justChangedColumn = useRef(false);
  useEffect(() => {
    listRef.current = drag?.list ?? tasks;
  }, [drag, tasks]);

  /**
   * Dò vùng thả theo cách của ví dụ nhiều cột trong tài liệu dnd-kit: ưu tiên vùng nằm dưới con trỏ (bàn phím thì theo khung thẻ),
   * trúng cột thì chọn thẻ gần nhất trong cột đó. Thẻ vừa sang cột khác làm bố cục xê dịch (nhất là khi ba cột xếp dọc ở điện thoại):
   * lúc đó giữ kết quả cũ, không thì thẻ nhảy qua lại giữa hai cột không dứt.
   */
  const collisionDetection = useCallback<CollisionDetection>((args) => {
    const pointer = pointerWithin(args);
    let overId = getFirstCollision(pointer.length > 0 ? pointer : rectIntersection(args), "id");
    if (overId != null) {
      const col = columnOfDropId(String(overId));
      if (col) {
        const inColumn = new Set(listRef.current.filter((t) => t.col === col && t.id !== args.active.id).map((t) => t.id));
        const nearest = closestCenter({ ...args, droppableContainers: args.droppableContainers.filter((c) => inColumn.has(String(c.id))) })[0]?.id;
        if (nearest != null) overId = nearest;
      }
      lastOverId.current = String(overId);
      return [{ id: overId }];
    }
    if (justChangedColumn.current) lastOverId.current = String(args.active.id);
    return lastOverId.current ? [{ id: lastOverId.current }] : [];
  }, []);

  const onDragStart = ({ active, activatorEvent }: DragStartEvent) => {
    lastOverId.current = null;
    setDrag({ id: String(active.id), list: tasks, overCol: tasks.find((t) => t.id === active.id)?.col ?? null, zoom: effectiveZoom(activatorEvent.target) });
  };

  // Kéo sang cột khác: chuyển thẻ sang cột đó ngay (bản tạm) để các thẻ khác dạt ra đúng chỗ.
  const onDragOver = ({ over }: DragOverEvent) => {
    const cur = drag;
    if (!cur) return;
    const overId = over ? String(over.id) : null;
    const overCol = overId ? columnOf(overId, cur.list) : null;
    const active = cur.list.find((t) => t.id === cur.id);
    if (!overId || !overCol || !active) return;
    if (active.col === overCol) {
      if (cur.overCol !== overCol) setDrag({ ...cur, overCol });
      return;
    }
    const index = columnOfDropId(overId) ? cur.list.filter((t) => t.col === overCol).length : indexInColumn(cur.list, overId);
    justChangedColumn.current = true;
    setTimeout(() => (justChangedColumn.current = false), 80);
    setDrag({ ...cur, overCol, list: placeTask(cur.list, cur.id, overCol, index) });
  };

  const onDragEnd = ({ over }: DragEndEvent) => {
    const cur = drag;
    setDrag(null);
    const active = cur?.list.find((t) => t.id === cur.id);
    if (!cur || !active || !over) return;
    const overId = String(over.id);
    const overCol = columnOf(overId, cur.list);
    if (!overCol) return;

    let index: number;
    if (columnOfDropId(overId)) index = active.col === overCol ? indexInColumn(cur.list, cur.id) : cur.list.filter((t) => t.col === overCol).length;
    else index = indexInColumn(cur.list, overId);
    const next = placeTask(cur.list, cur.id, overCol, index);

    const before = tasks.find((t) => t.id === cur.id);
    if (before && before.col === overCol && indexInColumn(tasks, cur.id) === indexInColumn(next, cur.id)) return;
    onMove(cur.id, overCol, indexInColumn(next, cur.id), next);
  };

  return { drag, sensors, collisionDetection, onDragStart, onDragOver, onDragEnd, onDragCancel: () => setDrag(null) };
}
