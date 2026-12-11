"use client";

import { useState, useTransition } from "react";
import { Icon } from "@/components/ui/icon";
import { QUIZ_PASS_SCORE } from "@/lib/course-progress";
import { submitQuiz, type SubmitQuizResult } from "@/server/actions/learn";
import type { QuizQuestionView } from "@/server/queries/learn";

type Result = Extract<SubmitQuizResult, { ok: true }>;

/**
 * Bài tập trắc nghiệm: từng câu một, chọn một đáp án; trả lời hết mới nộp. Chấm ở máy chủ (submitQuiz) —
 * trình duyệt không có đáp án đúng, nên kết quả chỉ báo số câu đúng, không chỉ ra câu nào sai.
 */
export function QuizPlayer({
  lessonId,
  questions,
  bestScore,
  onPassed,
}: {
  lessonId: string;
  questions: QuizQuestionView[];
  bestScore: number | null;
  onPassed: () => void;
}) {
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [at, setAt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (questions.length === 0) {
    return (
      <div className="canvas embed-msg">
        <Icon name="quiz" size={30} />
        <h3>Bài tập này chưa có câu hỏi</h3>
        <p className="mute">Người soạn khoá đang chuẩn bị. Bạn học các bài khác trước nhé.</p>
      </div>
    );
  }

  const allAnswered = answers.every((a) => a !== null);
  const choose = (k: number) => setAnswers((prev) => prev.map((a, i) => (i === at ? k : a)));
  const restart = () => {
    setAnswers(questions.map(() => null));
    setAt(0);
    setResult(null);
  };
  const submit = () =>
    startTransition(async () => {
      setError(null);
      // Gửi kèm id câu: máy chủ chấm theo id, Admin vừa sửa đề thì máy chủ báo tải lại thay vì chấm nhầm câu.
      const res = await submitQuiz({ lessonId, answers: questions.map((q, i) => ({ questionId: q.id, answer: answers[i] })) });
      if (!res.ok) return setError(res.message);
      setResult(res);
      if (res.passed) onPassed();
    });

  if (result) {
    const best = result.bestScore;
    return (
      <div className="canvas quiz" role="status">
        <div className="eyebrow">Kết quả</div>
        <h2>
          {result.passed ? "Đạt rồi" : "Chưa đạt"}, <em>{result.score}%</em>
        </h2>
        <p className="mute">
          Bạn đúng {result.correct}/{result.total} câu.{" "}
          {result.passed ? "Bài này đã tính là xong." : `Cần đúng từ ${QUIZ_PASS_SCORE}% để qua. Làm lại nhé, không sao đâu.`}
        </p>
        {best !== null && <small>Điểm cao nhất của bạn: {best}%</small>}
        <div className="row">
          <button className="btn line sm" onClick={restart}>
            <Icon name="reset" size={14} /> Làm lại
          </button>
        </div>
      </div>
    );
  }

  const q = questions[at];
  const last = at === questions.length - 1;
  return (
    <div className="canvas quiz">
      <div className="row between">
        <div className="eyebrow">
          Câu {at + 1} / {questions.length}
        </div>
        {bestScore !== null && <small>Bạn đã đạt bài này · cao nhất {bestScore}%</small>}
      </div>
      <h2>{q.question}</h2>
      {q.options.map((opt, k) => (
        <button key={k} className={answers[at] === k ? "opt pick" : "opt"} aria-pressed={answers[at] === k} onClick={() => choose(k)}>
          {opt}
        </button>
      ))}
      {error && (
        <small role="alert" style={{ color: "var(--rose)" }}>
          {error}
        </small>
      )}
      <div className="pager">
        <button className="ghost-ic" onClick={() => setAt(at - 1)} disabled={at === 0} aria-label="Câu trước" title="Câu trước">
          <Icon name="left" size={18} />
        </button>
        <div className="dots" aria-hidden="true">
          {questions.map((x, i) => (
            <i key={x.id} className={i === at ? "on" : answers[i] !== null ? "done" : undefined} />
          ))}
        </div>
        {last ? (
          <button className="btn sm" onClick={submit} disabled={!allAnswered || pending}>
            {pending ? "Đang chấm…" : allAnswered ? "Nộp bài" : "Trả lời hết để nộp"}
          </button>
        ) : (
          <button className="ghost-ic" onClick={() => setAt(at + 1)} aria-label="Câu sau" title="Câu sau">
            <Icon name="right" size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
