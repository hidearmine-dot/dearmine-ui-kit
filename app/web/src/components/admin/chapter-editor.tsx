"use client";

import { useMemo, useOptimistic, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { moveItem, type CourseOrder } from "@/lib/course-order";
import { addChapter, reorderCourse } from "@/server/actions/admin-lessons";
import type { AdminCourse, AdminLesson } from "@/server/queries/admin-courses";
import { ChapterBlock, type OpenForm } from "./chapter-block";
import { SortableItem, SortableList } from "./sortable";
import { useAdminAction } from "./use-admin-action";

/**
 * Soạn chương và bài: kéo chương, kéo bài trong chương (chuyển chương: chọn ở form bài).
 * Mỗi lần thả gửi thứ tự của CẢ khoá lên máy chủ; giao diện đổi ngay (useOptimistic), lỗi thì trở lại thứ tự cũ.
 */
export function ChapterEditor({ course }: { course: AdminCourse }) {
  const { pending, run } = useAdminAction();
  const serverOrder = useMemo<CourseOrder>(() => course.chapters.map((ch) => ({ chapterId: ch.id, lessonIds: ch.lessons.map((l) => l.id) })), [course.chapters]);
  const [order, setOrder] = useOptimistic(serverOrder);
  const [open, setOpen] = useState<OpenForm>(null);

  const chapterById = new Map(course.chapters.map((ch) => [ch.id, ch]));
  const lessonById = new Map(course.chapters.flatMap((ch) => ch.lessons).map((l) => [l.id, l]));
  const chapterOptions = order.flatMap((e, i) => {
    const ch = chapterById.get(e.chapterId);
    return ch ? [{ id: ch.id, label: `Chương ${i + 1}: ${ch.title}` }] : [];
  });

  const saveOrder = (next: CourseOrder) => run(() => reorderCourse({ courseId: course.id, order: next }), { before: () => setOrder(next) });
  const moveChapter = (from: number, to: number) => saveOrder(moveItem(order, from, to));
  const moveLesson = (chapterId: string) => (from: number, to: number) =>
    saveOrder(order.map((e) => (e.chapterId === chapterId ? { ...e, lessonIds: moveItem(e.lessonIds, from, to) } : e)));

  return (
    <div className="chapter-editor" aria-busy={pending}>
      <label className="lb">Chương và bài</label>
      {order.length === 0 && <p className="mute">Khoá chưa có chương nào. Thêm một chương để bắt đầu soạn bài nhé.</p>}
      <SortableList ids={order.map((e) => e.chapterId)} onMove={moveChapter}>
        {order.map((entry, index) => {
          const chapter = chapterById.get(entry.chapterId);
          if (!chapter) return null;
          const lessons = entry.lessonIds.map((id) => lessonById.get(id)).filter((l): l is AdminLesson => Boolean(l));
          return (
            <SortableItem key={chapter.id} id={chapter.id} className="soft chapter-box">
              {(handle) => (
                <ChapterBlock
                  chapter={chapter}
                  index={index}
                  lessons={lessons}
                  handle={handle}
                  chapterOptions={chapterOptions}
                  open={open}
                  setOpen={setOpen}
                  onMoveLesson={moveLesson(chapter.id)}
                />
              )}
            </SortableItem>
          );
        })}
      </SortableList>
      <button
        type="button"
        className="btn line sm"
        style={{ marginTop: 10 }}
        disabled={pending}
        onClick={() => run(() => addChapter({ courseId: course.id, title: `Chương ${order.length + 1}` }), { success: "Đã thêm chương." })}
      >
        <Icon name="plus" size={14} /> Thêm chương
      </button>
    </div>
  );
}
