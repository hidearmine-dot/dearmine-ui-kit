import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { LESSON_TYPE_NAME } from "@/lib/course-progress";
import type { CourseDetail } from "@/server/queries/courses";

/** Danh sách chương và bài ở trang chi tiết khoá: bài đã xong màu xanh, bài "Học tiếp" sáng hổ phách. */
export function CourseChapters({ course }: { course: CourseDetail }) {
  if (course.lessons.length === 0) {
    return (
      <div className="chapters">
        <p className="mute empty">Khoá này chưa có bài nào. Người soạn đang chuẩn bị, bạn quay lại sau nhé.</p>
      </div>
    );
  }
  return (
    <div className="chapters">
      {course.chapters.map((ch, ci) => (
        <div className="chapter" key={ch.id}>
          <div className="eyebrow">
            Chương {ci + 1} · {ch.title}
          </div>
          {ch.lessons.map((l) => {
            const next = course.resume?.id === l.id;
            return (
              <Link
                key={l.id}
                className={["lesson", l.done && "done", next && "next"].filter(Boolean).join(" ")}
                href={`/learn/${course.slug}/${l.id}`}
              >
                <span className="lic">
                  <Icon name={l.done ? "check" : l.type} size={17} />
                </span>
                <b className="grow">{l.title}</b>
                <small>
                  {LESSON_TYPE_NAME[l.type]} · {l.minutes} phút
                </small>
              </Link>
            );
          })}
        </div>
      ))}
    </div>
  );
}
