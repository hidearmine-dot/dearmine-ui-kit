import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";
import type { CourseDetail } from "@/server/queries/courses";

/** Cột trái phòng học: về khoá, tiến độ, mục lục mọi bài (bài đang học sáng hổ phách, bài đã xong có dấu tích). */
export function LessonOutline({ course, currentId }: { course: CourseDetail; currentId: string }) {
  return (
    <aside className="glass outline" aria-label="Mục lục khoá học">
      <Link className="chip" href={`/courses/${course.slug}`}>
        <Icon name="left" size={14} /> {course.title}
      </Link>
      <ProgressBar percent={course.percent} style={{ margin: "14px 0 6px" }} label="Tiến độ khoá học" />
      <small>
        {course.doneCount}/{course.lessonCount} bài đã xong
      </small>
      <nav className="olist">
        {course.lessons.map((l) => {
          const cur = l.id === currentId;
          return (
            <Link
              key={l.id}
              className={["lesson", l.done && "done", cur && "cur"].filter(Boolean).join(" ")}
              href={`/learn/${course.slug}/${l.id}`}
              aria-current={cur ? "page" : undefined}
            >
              <span className="lic">
                <Icon name={l.done ? "check" : l.type} size={15} />
              </span>
              <span className="grow">{l.title}</span>
              <small>{l.minutes}&apos;</small>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
