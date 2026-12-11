"use client";

import { Fragment } from "react";
import { Icon } from "@/components/ui/icon";
import { LESSON_TYPE_NAME } from "@/lib/course-progress";
import { MAX_NAME_LENGTH } from "@/lib/validation/admin-courses";
import { deleteChapter, deleteLesson, renameChapter } from "@/server/actions/admin-lessons";
import type { AdminChapter, AdminLesson } from "@/server/queries/admin-courses";
import { deleteChapterWarning, deleteLessonWarning } from "./delete-warnings";
import { LessonForm, type ChapterOption } from "./lesson-form";
import { DragHandle, SortableItem, SortableList, type DragHandleProps } from "./sortable";
import { commitOnEnter, useAdminAction } from "./use-admin-action";

/** Form bài đang mở: sửa một bài, hoặc thêm bài mới (có link / bài tập) vào một chương. */
export type OpenForm = { mode: "edit"; lessonId: string } | { mode: "new"; chapterId: string; quiz: boolean } | null;

type Props = {
  chapter: AdminChapter;
  index: number;
  lessons: AdminLesson[];
  handle: DragHandleProps;
  chapterOptions: ChapterOption[];
  open: OpenForm;
  setOpen: (open: OpenForm) => void;
  onMoveLesson: (from: number, to: number) => void;
};

/** Một chương: đổi tên tại chỗ, xoá, danh sách bài kéo được, nút thêm bài. */
export function ChapterBlock({ chapter, index, lessons, handle, chapterOptions, open, setOpen, onMoveLesson }: Props) {
  const { pending, run } = useAdminAction();
  const close = () => setOpen(null);

  const onRename = (input: HTMLInputElement) => {
    const title = input.value.trim();
    if (!title) input.value = chapter.title;
    else if (title !== chapter.title) run(() => renameChapter({ id: chapter.id, title }), { success: "Đã đổi tên chương.", onFail: () => (input.value = chapter.title) });
  };
  // Xoá bài là xoá hẳn tiến độ + ghi chú của bài đó: hộp hỏi lại nêu số người đã học (đếm lúc tải trang) và họ mất gì.
  const onDeleteChapter = () => {
    if (!window.confirm(deleteChapterWarning(chapter.title, lessons.length, chapter.learnerCount))) return;
    run(() => deleteChapter({ id: chapter.id }), { success: "Đã xoá chương." });
  };
  const onDeleteLesson = (l: AdminLesson) => {
    if (!window.confirm(deleteLessonWarning(l.title, l.learnerCount))) return;
    run(() => deleteLesson({ id: l.id }), { success: "Đã xoá bài.", onOk: () => open?.mode === "edit" && open.lessonId === l.id && close() });
  };
  const formFor = (lesson: AdminLesson | null, quiz: boolean) => (
    <LessonForm
      key={lesson ? `edit-${lesson.id}` : `new-${chapter.id}-${quiz}`}
      lesson={lesson}
      chapterId={chapter.id}
      quiz={quiz}
      chapterOptions={chapterOptions}
      onClose={close}
      onCreated={(lessonId) => (quiz ? setOpen({ mode: "edit", lessonId }) : close())}
    />
  );

  return (
    <div aria-busy={pending}>
      <div className="row chapter-head">
        <DragHandle handle={handle} icon="book" label={chapter.title} />
        <span className="eyebrow">Chương {index + 1}</span>
        <input
          key={chapter.title}
          className="grow chapter-title"
          defaultValue={chapter.title}
          maxLength={MAX_NAME_LENGTH}
          aria-label={`Tên chương ${index + 1}`}
          onBlur={(e) => onRename(e.currentTarget)}
          onKeyDown={(e) => commitOnEnter(e, chapter.title)}
        />
        <small>{lessons.length} bài</small>
        <button type="button" className="ghost-ic" aria-label={`Xoá chương ${chapter.title}`} title="Xoá chương" disabled={pending} onClick={onDeleteChapter}>
          <Icon name="trash" size={14} />
        </button>
      </div>

      <SortableList ids={lessons.map((l) => l.id)} onMove={onMoveLesson}>
        {lessons.map((l) => (
          <Fragment key={l.id}>
            <SortableItem id={l.id} className={`field lrow${open?.mode === "edit" && open.lessonId === l.id ? " on" : ""}`}>
              {(lessonHandle) => (
                <>
                  <DragHandle handle={lessonHandle} icon={l.type} label={l.title} />
                  <button type="button" className="grow lesson-open" onClick={() => setOpen(open?.mode === "edit" && open.lessonId === l.id ? null : { mode: "edit", lessonId: l.id })}>
                    {l.title}
                  </button>
                  <small>{LESSON_TYPE_NAME[l.type]}</small>
                  <small className="hide-s">{l.minutes} phút</small>
                  <button type="button" className="ghost-ic" aria-label={`Xoá bài ${l.title}`} title="Xoá bài" disabled={pending} onClick={() => onDeleteLesson(l)}>
                    <Icon name="close" size={14} />
                  </button>
                </>
              )}
            </SortableItem>
            {open?.mode === "edit" && open.lessonId === l.id && formFor(l, l.type === "quiz")}
          </Fragment>
        ))}
      </SortableList>
      {lessons.length === 0 && <small className="chapter-empty">Chương này chưa có bài nào.</small>}

      {open?.mode === "new" && open.chapterId === chapter.id ? (
        formFor(null, open.quiz)
      ) : (
        <div className="row chapter-add">
          <button type="button" className="chip" onClick={() => setOpen({ mode: "new", chapterId: chapter.id, quiz: false })}>
            <Icon name="link" size={13} /> Thêm bài từ link
          </button>
          <button type="button" className="chip" onClick={() => setOpen({ mode: "new", chapterId: chapter.id, quiz: true })}>
            <Icon name="quiz" size={13} /> Thêm bài tập
          </button>
        </div>
      )}
    </div>
  );
}
