import Link from "next/link";
import { CourseCover } from "@/components/ui/course-cover";
import { ProgressBar } from "@/components/ui/progress-bar";
import type { ResumeTarget } from "@/server/queries/home";

const EYEBROW: Record<ResumeTarget["kind"], string> = { resume: "Học tiếp", required: "Khoá được giao cho bạn", newest: "Gợi ý cho bạn" };

/** Ô "Học tiếp" ở trang chủ: bài chưa xong của khoá học gần nhất, hoặc gợi ý một khoá để bắt đầu. */
export function ResumeTile({ target }: { target: ResumeTarget | null }) {
  if (!target) {
    return (
      <section className="glass tile resume resume-empty">
        <div>
          <div className="eyebrow">Học tiếp</div>
          <h3>Chưa có bài nào đang chờ bạn</h3>
          <small>Bạn đã học xong hết, hoặc chưa có khoá nào được đăng. Ghé thư viện xem có gì mới nhé.</small>
          <Link className="btn line sm" href="/courses" style={{ marginTop: 14 }}>
            Xem thư viện khoá
          </Link>
        </div>
      </section>
    );
  }

  const { course, lesson, kind } = target;
  return (
    <Link className="glass tile resume" href={`/learn/${course.slug}/${lesson.id}`}>
      <CourseCover title={course.title} hue={course.coverHue} />
      <div>
        <div className="eyebrow">{EYEBROW[kind]}</div>
        <h3>{course.title}</h3>
        <small>
          Bài {lesson.number} · {lesson.title} · {lesson.minutes} phút
        </small>
        <div className="row" style={{ marginTop: 12 }}>
          <ProgressBar percent={course.percent} grow label={`Tiến độ khoá ${course.title}`} />
          <small>{course.percent}%</small>
        </div>
      </div>
    </Link>
  );
}
