"use client";

import { useState, type FormEvent } from "react";
import { LessonEmbed } from "@/components/learn/lesson-embed";
import { Icon } from "@/components/ui/icon";
import { LESSON_TYPE_NAME } from "@/lib/course-progress";
import { checkLessonSource, TYPES_FOR_KIND, type LinkLessonType } from "@/lib/lesson-source";
import { MAX_LESSON_MINUTES, MAX_NAME_LENGTH, MAX_URL_LENGTH } from "@/lib/validation/admin-courses";
import { saveLesson } from "@/server/actions/admin-lessons";
import type { AdminLesson } from "@/server/queries/admin-courses";
import { QuizEditor } from "./quiz-editor";
import { useAdminAction } from "./use-admin-action";

export type ChapterOption = { id: string; label: string };

const KIND_NAME = { video: "video YouTube", slides: "Google Slides", doc: "Google Docs", sheet: "Google Sheets", file: "file trên Google Drive" } as const;

type Props = {
  /** null = bài mới */
  lesson: AdminLesson | null;
  chapterId: string;
  quiz: boolean;
  chapterOptions: ChapterOption[];
  onClose: () => void;
  onCreated: (lessonId: string) => void;
};

/**
 * Form bài: dán link → toEmbed ngay trong trình duyệt → tự điền loại + xem trước; file Drive phải tự chọn loại.
 * Link sai thì báo lỗi và không gửi lên máy chủ (máy chủ vẫn kiểm lại). Bài tập không có link, soạn câu hỏi bên dưới.
 */
export function LessonForm({ lesson, chapterId: initialChapterId, quiz, chapterOptions, onClose, onCreated }: Props) {
  const { pending, run } = useAdminAction();
  const [title, setTitle] = useState(lesson?.title ?? "");
  const [url, setUrl] = useState(lesson?.sourceUrl ?? "");
  const [picked, setPicked] = useState<LinkLessonType | null>(lesson && lesson.type !== "quiz" ? lesson.type : null);
  const [minutes, setMinutes] = useState(lesson?.minutes ?? 5);
  const [chapterId, setChapterId] = useState(initialChapterId);
  const [touched, setTouched] = useState(Boolean(lesson));

  // Loại đã chọn chỉ có nghĩa với file Drive; link khác tự biết loại.
  const raw = quiz ? null : checkLessonSource(url, null);
  const embed = raw?.embed ?? null;
  const allowed = embed ? TYPES_FOR_KIND[embed.kind] : [];
  const type: LinkLessonType | null = embed && allowed.length > 1 ? (picked && allowed.includes(picked) ? picked : null) : (allowed[0] ?? null);
  const check = quiz ? null : checkLessonSource(url, type);
  const showError = !quiz && touched && url.trim() !== "" && check && !check.ok;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const lessonType = quiz ? "quiz" : check?.ok ? check.type : null;
    if (!lessonType) return;
    const payload = { id: lesson?.id ?? null, chapterId, title, minutes, type: lessonType, sourceUrl: quiz ? "" : url };
    run(() => saveLesson(payload), {
      success: lesson ? "Đã lưu bài." : quiz ? "Đã thêm bài tập. Giờ thêm câu hỏi nhé." : "Đã thêm bài.",
      onOk: (res) => (lesson ? onClose() : onCreated(res.lessonId)),
    });
  };

  const formId = `lesson-form-${lesson?.id ?? `new-${initialChapterId}`}`;
  return (
    <div className="soft lesson-form">
      <form id={formId} onSubmit={onSubmit} aria-busy={pending}>
        <div className="row between">
          <b>{lesson ? `Sửa bài: ${lesson.title}` : quiz ? "Bài tập mới" : "Bài mới từ link"}</b>
          <button type="button" className="ghost-ic" aria-label="Đóng form bài" title="Đóng" onClick={onClose}>
            <Icon name="close" size={14} />
          </button>
        </div>

        {!quiz && (
          <>
            <label className="lb" htmlFor={`${formId}-url`}>
              Link học liệu
            </label>
            <div className="field">
              <Icon name="link" size={16} />
              <input
                id={`${formId}-url`}
                value={url}
                maxLength={MAX_URL_LENGTH}
                placeholder="Dán link YouTube, Google Drive, Docs, Sheets hoặc Slides"
                aria-invalid={showError || undefined}
                aria-describedby={`${formId}-hint`}
                onChange={(e) => setUrl(e.target.value)}
                onBlur={() => setTouched(true)}
              />
            </div>
            <small id={`${formId}-hint`} className={`form-hint${showError ? " bad" : ""}`} role={showError ? "alert" : undefined}>
              {showError && check && !check.ok
                ? check.message
                : embed && type
                  ? `Nhận ra ${KIND_NAME[embed.kind]} → loại bài: ${LESSON_TYPE_NAME[type]}.`
                  : embed
                    ? "Đây là file trên Google Drive. Chọn giúp mình loại bài bên dưới."
                    : "Mình tự nhận loại bài từ link."}
            </small>
            {embed && allowed.length > 1 && (
              <div className="chips" role="radiogroup" aria-label="Loại bài" style={{ margin: "10px 0 0" }}>
                {allowed.map((t) => (
                  <button key={t} type="button" role="radio" aria-checked={type === t} className={`chip${type === t ? " on" : ""}`} onClick={() => setPicked(t)}>
                    <Icon name={t} size={13} /> {LESSON_TYPE_NAME[t]}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        <div className="two">
          <div>
            <label className="lb" htmlFor={`${formId}-title`}>
              Tên bài
            </label>
            <div className="field">
              <input id={`${formId}-title`} value={title} maxLength={MAX_NAME_LENGTH} required placeholder={quiz ? "Bài tập: …" : "Tên bài học"} onChange={(e) => setTitle(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="lb" htmlFor={`${formId}-min`}>
              Số phút
            </label>
            <div className="field">
              <input id={`${formId}-min`} type="number" min={1} max={MAX_LESSON_MINUTES} value={minutes} required onChange={(e) => setMinutes(Math.round(Number(e.target.value)))} />
            </div>
          </div>
        </div>
        {lesson && chapterOptions.length > 1 && (
          <>
            <label className="lb" htmlFor={`${formId}-chapter`}>
              Thuộc chương
            </label>
            <div className="field">
              <select id={`${formId}-chapter`} value={chapterId} onChange={(e) => setChapterId(e.target.value)}>
                {chapterOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {embed && (
          <div className="admin-preview">
            <label className="lb">Xem trước</label>
            <LessonEmbed key={embed.embedUrl} embed={embed} title={`Xem trước: ${title || "bài mới"}`} />
          </div>
        )}

        <div className="row" style={{ marginTop: 14 }}>
          <button type="submit" className="btn sm" disabled={pending || !title.trim() || (!quiz && !check?.ok)}>
            <Icon name="check" size={14} /> {pending ? "Đang lưu…" : lesson ? "Lưu bài" : quiz ? "Tạo bài tập" : "Thêm bài"}
          </button>
          <button type="button" className="btn line sm" onClick={onClose}>
            Huỷ
          </button>
        </div>
      </form>
      {quiz && lesson && <QuizEditor lessonId={lesson.id} questions={lesson.questions} />}
    </div>
  );
}
