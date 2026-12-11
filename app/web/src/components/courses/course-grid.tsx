"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CourseCover, courseTag } from "@/components/ui/course-cover";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";
import { formatHours, searchText } from "@/lib/course-progress";
import type { CourseCard } from "@/server/queries/courses";

const ALL = "Tất cả";

function cardStatus(c: CourseCard): string {
  if (c.percent === 100) return "Hoàn thành";
  if (c.percent > 0) return `${c.percent}%`;
  return `${c.lessonCount} bài · ${formatHours(c.minutes)} giờ`;
}

/** Thư viện khoá học: hàng chủ đề + ô tìm + lưới thẻ. Lọc ngay ở trình duyệt (vài chục khoá). */
export function CourseGrid({ courses, categories }: { courses: CourseCard[]; categories: string[] }) {
  const [cat, setCat] = useState(ALL);
  const [q, setQ] = useState("");

  const list = useMemo(() => {
    const needle = searchText(q);
    return courses.filter((c) => (cat === ALL || c.category === cat) && searchText(c.title).includes(needle));
  }, [courses, cat, q]);

  return (
    <section className="glass sheet rise">
      <div className="sheet-head">
        <div>
          <div className="eyebrow">Học viện</div>
          <h2>Thư viện khoá học</h2>
        </div>
        <label className="field" style={{ width: "min(300px, 100%)" }}>
          <Icon name="search" size={16} />
          <input id="q" type="search" placeholder="Tìm khoá học…" aria-label="Tìm khoá học" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>
      <div className="chips" role="group" aria-label="Lọc theo chủ đề">
        {[ALL, ...categories].map((name) => (
          <button key={name} className={name === cat ? "chip on" : "chip"} aria-pressed={name === cat} onClick={() => setCat(name)}>
            {name}
          </button>
        ))}
      </div>
      <div className="cgrid" id="cgrid">
        {courses.length === 0 ? (
          <div className="empty">
            <p className="mute">Chưa có khoá học nào được mở. Trong lúc chờ, ghé Kho học liệu xem tài liệu nhé.</p>
            <Link className="btn line sm" href="/library" style={{ marginTop: 14 }}>
              <Icon name="folder" size={14} /> Mở Kho học liệu
            </Link>
          </div>
        ) : list.length === 0 ? (
          <div className="empty">
            <p className="mute">Không có khoá nào khớp. Thử từ khoá khác nhé.</p>
            <button
              className="btn line sm"
              style={{ marginTop: 14 }}
              onClick={() => {
                setCat(ALL);
                setQ("");
              }}
            >
              Xem tất cả khoá
            </button>
          </div>
        ) : (
          list.map((c) => (
            <Link key={c.id} className="ccard" href={`/courses/${c.slug}`}>
              <CourseCover title={c.title} hue={c.coverHue} tag={courseTag(c)} />
              <small>{[c.category, c.teacherName].filter(Boolean).join(" · ")}</small>
              <h3>{c.title}</h3>
              <div className="row">
                <ProgressBar percent={c.percent} grow label={`Tiến độ khoá ${c.title}`} />
                <small>{cardStatus(c)}</small>
              </div>
            </Link>
          ))
        )}
      </div>
    </section>
  );
}
