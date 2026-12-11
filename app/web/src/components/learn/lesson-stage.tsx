"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Icon } from "@/components/ui/icon";
import { LESSON_TYPE_NAME } from "@/lib/course-progress";
import type { Embed } from "@/lib/embed-url";
import { formatClock } from "@/lib/pomodoro";
import { completeLesson } from "@/server/actions/learn";
import type { LessonType } from "@/server/queries/courses";
import type { QuizQuestionView } from "@/server/queries/learn";
import { useSpaceStore } from "@/stores/space-store";
import { useTimerStore } from "@/stores/timer-store";
import { toast } from "@/stores/toast-store";
import { LessonEmbed } from "./lesson-embed";
import { QuizPlayer } from "./quiz-player";
import { useRoomKeys } from "./use-room-keys";

/** Chip đồng hồ trên đầu bài: tách riêng để mỗi giây chỉ chip này vẽ lại, không phải cả cột giữa. */
function TimerChip() {
  const secondsLeft = useTimerStore((s) => s.secondsLeft);
  const timerOpen = useSpaceStore((s) => s.openPanels.includes("timer"));
  const togglePanel = useSpaceStore((s) => s.togglePanel);
  return (
    <button className="chip" onClick={() => !timerOpen && togglePanel("timer")} aria-label="Hiện đồng hồ tập trung" title="Đồng hồ tập trung">
      <Icon name="clock" size={14} /> <span>{formatClock(secondsLeft)}</span>
    </button>
  );
}

export type StageLesson = { id: string; title: string; type: LessonType; index: number };

/** Cột giữa phòng học: tên bài, đồng hồ, chế độ tập trung, nội dung bài, "Bài trước" và "Xong bài, học tiếp". */
export function LessonStage({
  slug,
  lesson,
  embed,
  quiz,
  completed,
  prevId,
  nextId,
}: {
  slug: string;
  lesson: StageLesson;
  embed: Embed | null;
  quiz: { questions: QuizQuestionView[]; bestScore: number | null } | null;
  completed: boolean;
  prevId: string | null;
  nextId: string | null;
}) {
  const router = useRouter();
  const [done, setDone] = useState(completed);
  const [pending, startTransition] = useTransition();
  const prevHref = prevId ? `/learn/${slug}/${prevId}` : null;
  const nextHref = nextId ? `/learn/${slug}/${nextId}` : null;
  const { focus, toggleFocus } = useRoomKeys({ prevHref, nextHref });

  const isQuiz = lesson.type === "quiz";
  const locked = isQuiz && !done;

  const finish = () =>
    startTransition(async () => {
      const res = await completeLesson({ lessonId: lesson.id });
      if (!res.ok) return toast(res.message);
      if (res.nextLessonId) return router.push(`/learn/${res.slug}/${res.nextLessonId}`);
      toast(res.courseDone ? "Bạn đã xong cả khoá. Giỏi lắm!" : "Đây là bài cuối rồi. Còn vài bài chưa xong, xem lại nhé.");
      router.push(`/courses/${res.slug}`);
    });

  return (
    <section className="glass stage">
      <header className="row between">
        <div className="row" style={{ minWidth: 0 }}>
          <span className="tag">{LESSON_TYPE_NAME[lesson.type]}</span>
          <b>
            Bài {lesson.index + 1} · {lesson.title}
          </b>
        </div>
        <div className="row">
          <TimerChip />
          <button className={focus ? "chip on" : "chip"} onClick={toggleFocus} aria-pressed={focus}>
            <Icon name="focus" size={14} /> Tập trung
          </button>
        </div>
      </header>

      <div id="stage">
        {isQuiz && quiz ? (
          <QuizPlayer lessonId={lesson.id} questions={quiz.questions} bestScore={quiz.bestScore} onPassed={() => setDone(true)} />
        ) : (
          <LessonEmbed embed={embed} title={lesson.title} />
        )}
      </div>

      <footer className="row between">
        {prevHref ? (
          <Link className="btn line sm" href={prevHref}>
            <Icon name="left" size={14} /> Bài trước
          </Link>
        ) : (
          <Link className="btn line sm" href={`/courses/${slug}`}>
            <Icon name="left" size={14} /> Về khoá
          </Link>
        )}
        <button
          className="btn"
          onClick={finish}
          disabled={pending || locked}
          title={locked ? "Làm bài tập đạt từ 70% để học tiếp" : undefined}
          style={locked ? { opacity: 0.5, cursor: "not-allowed" } : undefined}
        >
          <Icon name="check" size={14} /> {pending ? "Đang lưu…" : isQuiz ? (nextHref ? "Học tiếp" : "Về khoá học") : "Xong bài, học tiếp"}
        </button>
      </footer>
    </section>
  );
}
