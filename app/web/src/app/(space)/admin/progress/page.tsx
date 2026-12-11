import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";
import { ProgressCoursePicker, RemindButton } from "@/components/admin/progress-controls";
import { ProgressTable } from "@/components/admin/progress-table";
import { Icon } from "@/components/ui/icon";
import { Pager } from "@/components/ui/pager";
import { AdminSkeleton } from "@/components/ui/skeletons";
import { nextRemindAt } from "@/lib/assignment-rules";
import { requireAdmin } from "@/lib/auth";
import { fullDay, vnDateTime, vnDay } from "@/lib/dates";
import { PAGE_SIZE, pageWindow, parsePage } from "@/lib/pagination";
import { getCourseProgress, listCoursesForProgress } from "@/server/queries/admin-progress";
import { listDepartments } from "@/server/queries/admin-users";

export const metadata: Metadata = { title: "Theo dõi tiến độ — DEARMINE Academy" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const uuid = (v: string | undefined) => (v && z.uuid().safeParse(v).success ? v : null);

type SearchParams = Awaited<PageProps<"/admin/progress">["searchParams"]>;

/** /admin/progress: chọn khoá → bảng người được giao × % × hạn, lọc phòng ban, nút "Nhắc người chưa học". Dữ liệu tải trong <Suspense>. */
export default async function AdminProgressPage({ searchParams }: PageProps<"/admin/progress">) {
  await requireAdmin();
  const sp = await searchParams;
  return (
    <Suspense fallback={<AdminSkeleton title="Theo dõi tiến độ" label="Đang tải tiến độ học" />}>
      <ProgressContent sp={sp} />
    </Suspense>
  );
}

async function ProgressContent({ sp }: { sp: SearchParams }) {
  const [courses, departments] = await Promise.all([listCoursesForProgress(), listDepartments()]);
  // Không chọn (hoặc chọn khoá lạ) → khoá đầu danh sách: khoá đã giao đứng trước.
  const courseId = courses.find((c) => c.id === uuid(first(sp.course)))?.id ?? courses[0]?.id;
  const data = courseId ? await getCourseProgress(courseId) : null;

  if (!data) {
    return (
      <section className="glass sheet rise">
        <div className="empty">
          <p className="mute">Chưa có khoá học nào để theo dõi. Tạo và đăng một khoá trước nhé.</p>
          <Link className="btn line sm" href="/admin/courses" style={{ marginTop: 14 }}>
            <Icon name="book" size={14} /> Tới danh sách khoá
          </Link>
        </div>
      </section>
    );
  }

  const deptId = departments.find((d) => d.id === uuid(first(sp.dept)))?.id ?? null;
  const people = deptId ? data.people.filter((p) => p.departmentId === deptId) : data.people;
  const at = pageWindow(people.length, parsePage(sp.page));
  const href = (dept: string | null, page = 1) => `/admin/progress?course=${data.course.id}${dept ? `&dept=${dept}` : ""}${page > 1 ? `&page=${page}` : ""}`;

  const finished = data.people.filter((p) => p.percent >= 100).length;
  const average = data.people.length ? Math.round(data.people.reduce((sum, p) => sum + p.percent, 0) / data.people.length) : 0;
  const wait = nextRemindAt(data.lastRemindedAt);
  const lastNote = data.lastRemindedAt ? `Đã nhắc lúc ${vnDateTime(data.lastRemindedAt)}.${wait ? ` Nhắc lại được sau ${vnDateTime(wait)}.` : ""}` : null;

  return (
    <section className="glass sheet adminv rise">
      <div>
        <div className="sheet-head">
          <div>
            <div className="eyebrow">Theo dõi tiến độ</div>
            <h2>{data.course.title}</h2>
          </div>
          <Link className="btn line sm" href={`/admin/courses/${data.course.id}`}>
            <Icon name="check" size={14} /> Giao khoá này
          </Link>
        </div>
        <ProgressCoursePicker courses={courses} courseId={data.course.id} />
        <div className="chips" role="group" aria-label="Lọc theo phòng ban" style={{ marginTop: 12 }}>
          <Link className={deptId ? "chip" : "chip on"} href={href(null)} aria-current={deptId ? undefined : "true"}>
            Mọi phòng ban
          </Link>
          {departments.map((d) => (
            <Link key={d.id} className={deptId === d.id ? "chip on" : "chip"} href={href(d.id)} aria-current={deptId === d.id ? "true" : undefined}>
              {d.name}
            </Link>
          ))}
        </div>
        <ProgressTable people={people.slice(at.offset, at.offset + PAGE_SIZE)} assigned={data.people.length > 0} today={vnDay()} courseId={data.course.id} />
        <Pager at={at} unit="người" hrefs={{ prev: at.page > 1 ? href(deptId, at.page - 1) : null, next: at.page < at.pages ? href(deptId, at.page + 1) : null }} />
      </div>
      <aside className="admin-panel">
        <div className="soft stat">
          <div className="eyebrow">Tổng quan</div>
          <div className="row between" style={{ marginTop: 10 }}>
            <Stat value={String(data.people.length)} label="người được giao" />
            <Stat value={String(finished)} label="đã học xong" />
            <Stat value={`${average}%`} label="tiến độ trung bình" />
          </div>
          {data.course.status === "draft" && <small className="form-hint">Khoá đang là bản nháp: học viên chưa mở được.</small>}
        </div>
        <RemindButton courseId={data.course.id} behind={data.people.length - finished} lastNote={lastNote} />
        {data.assignments.length > 0 && (
          <div className="soft stat assign-list">
            <div className="eyebrow">Đã giao cho</div>
            {data.assignments.map((a) => (
              <div key={a.id} className="prow">
                <span className="grow">{a.target}</span>
                <small>{a.dueDate ? `hạn ${fullDay(a.dueDate)}` : "không hạn"}</small>
              </div>
            ))}
          </div>
        )}
      </aside>
    </section>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <b style={{ fontSize: 22 }}>{value}</b>
      <br />
      <small>{label}</small>
    </div>
  );
}
