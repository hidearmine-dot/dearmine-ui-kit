"use client";

import { useRef, useState, type FormEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { MAX_OPTION_LENGTH, MAX_OPTIONS, MAX_QUESTION_LENGTH, MAX_QUIZ_QUESTIONS, MIN_OPTIONS } from "@/lib/validation/admin-courses";
import { deleteQuizQuestion, saveQuizQuestion } from "@/server/actions/admin-quiz";
import type { AdminQuizQuestion } from "@/server/queries/admin-courses";
import { useAdminAction } from "./use-admin-action";

/** Câu hỏi của một bài tập: thêm / sửa / xoá; mỗi câu 2–6 lựa chọn, chọn một đáp án đúng. */
export function QuizEditor({ lessonId, questions }: { lessonId: string; questions: AdminQuizQuestion[] }) {
  // Câu mới chưa lưu: chỉ là khoá để vẽ thẻ trống; lưu xong thì máy chủ trả về thành câu thật.
  const [drafts, setDrafts] = useState<number[]>(() => (questions.length === 0 ? [0] : []));
  const nextKey = useRef(1);
  const addDraft = () => setDrafts((d) => [...d, nextKey.current++]);
  const removeDraft = (key: number) => setDrafts((d) => d.filter((k) => k !== key));
  // Máy chủ chặn câu thứ 101 (saveQuizQuestion); ở đây chỉ ẩn nút để khỏi soạn một câu rồi không lưu được.
  const full = questions.length + drafts.length >= MAX_QUIZ_QUESTIONS;

  return (
    <div className="quiz-editor">
      <label className="lb">Câu hỏi ({questions.length})</label>
      {questions.map((q, i) => (
        <QuestionCard key={`${q.id}:${q.question}:${q.options.join("|")}:${q.correctIndex}`} lessonId={lessonId} number={i + 1} question={q} />
      ))}
      {drafts.map((key, i) => (
        <QuestionCard key={key} lessonId={lessonId} number={questions.length + i + 1} question={null} onDone={() => removeDraft(key)} />
      ))}
      {full ? (
        <small className="form-hint">Bài tập đã đủ {MAX_QUIZ_QUESTIONS} câu, là số tối đa. Muốn thêm thì xoá bớt câu cũ, hoặc tách thành bài tập khác nhé.</small>
      ) : (
        <button type="button" className="btn line sm" onClick={addDraft}>
          <Icon name="plus" size={14} /> Thêm câu hỏi
        </button>
      )}
    </div>
  );
}

function QuestionCard({ lessonId, number, question, onDone }: { lessonId: string; number: number; question: AdminQuizQuestion | null; onDone?: () => void }) {
  const { pending, run } = useAdminAction();
  const [text, setText] = useState(question?.question ?? "");
  const [options, setOptions] = useState<string[]>(question?.options ?? ["", ""]);
  const [correct, setCorrect] = useState(question?.correctIndex ?? 0);
  const name = `q-${question?.id ?? `new-${number}`}`;
  const filled = text.trim() !== "" && options.every((o) => o.trim() !== "");

  const setOption = (i: number, value: string) => setOptions((opts) => opts.map((o, j) => (j === i ? value : o)));
  const removeOption = (i: number) => {
    setOptions((opts) => opts.filter((_, j) => j !== i));
    setCorrect((c) => (c === i ? 0 : c > i ? c - 1 : c));
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    run(() => saveQuizQuestion({ id: question?.id ?? null, lessonId, question: text, options, correctIndex: correct }), {
      success: question ? "Đã lưu câu hỏi." : "Đã thêm câu hỏi.",
      onOk: () => onDone?.(),
    });
  };
  const onDelete = () => {
    if (!question) return onDone?.();
    if (!window.confirm(`Xoá câu ${number}?`)) return;
    run(() => deleteQuizQuestion({ id: question.id }), { success: "Đã xoá câu hỏi." });
  };

  return (
    <form className="soft qcard" onSubmit={onSubmit} aria-busy={pending}>
      <div className="row between">
        <span className="eyebrow">Câu {number}</span>
        <button type="button" className="ghost-ic" aria-label={`Xoá câu ${number}`} title="Xoá câu hỏi" disabled={pending} onClick={onDelete}>
          <Icon name="trash" size={14} />
        </button>
      </div>
      <textarea
        className="pad"
        rows={2}
        value={text}
        maxLength={MAX_QUESTION_LENGTH}
        placeholder="Nội dung câu hỏi"
        aria-label={`Nội dung câu ${number}`}
        required
        onChange={(e) => setText(e.target.value)}
      />
      <small>Chấm tròn đánh dấu đáp án đúng. Học viên không thấy đáp án.</small>
      {options.map((opt, i) => (
        <div key={i} className={`field qopt-edit${correct === i ? " on" : ""}`}>
          <input type="radio" name={name} checked={correct === i} onChange={() => setCorrect(i)} aria-label={`Lựa chọn ${i + 1} là đáp án đúng`} />
          <input value={opt} maxLength={MAX_OPTION_LENGTH} placeholder={`Lựa chọn ${i + 1}`} aria-label={`Lựa chọn ${i + 1}`} required onChange={(e) => setOption(i, e.target.value)} />
          {options.length > MIN_OPTIONS && (
            <button type="button" className="ghost-ic" aria-label={`Bỏ lựa chọn ${i + 1}`} title="Bỏ lựa chọn" onClick={() => removeOption(i)}>
              <Icon name="close" size={13} />
            </button>
          )}
        </div>
      ))}
      <div className="row" style={{ flexWrap: "wrap" }}>
        {options.length < MAX_OPTIONS && (
          <button type="button" className="chip" onClick={() => setOptions((o) => [...o, ""])}>
            <Icon name="plus" size={13} /> Thêm lựa chọn
          </button>
        )}
        <button type="submit" className="btn sm" disabled={pending || !filled}>
          <Icon name="check" size={14} /> {pending ? "Đang lưu…" : "Lưu câu hỏi"}
        </button>
      </div>
    </form>
  );
}
