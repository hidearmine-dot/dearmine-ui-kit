import type { CSSProperties, ReactNode } from "react";

// Trạng thái "Đang tải" cho từng khối dữ liệu (đặt làm `fallback` của <Suspense>), theo .claude/rules/design.md:
// khung kính mờ giữ đúng kích thước khối thật + các thanh mờ nhấp nháy nhẹ, không có vòng xoay toàn màn hình.
// Không dùng loading.tsx cấp trang: nó làm trang 404 trả mã 200 (xem "Quyết định đã chốt" trong docs/implementation-plan.md).
// Phần đầu trang (tiêu đề) vẽ sẵn bằng chữ thật để khi dữ liệu về, khung không nhảy.

/** Một thanh mờ. `w` / `h` là số px hoặc chuỗi CSS. */
function Bar({ w = "100%", h = 14, round }: { w?: number | string; h?: number | string; round?: boolean }) {
  const style: CSSProperties = { width: w, height: h };
  return <i className={round ? "sk round" : "sk"} style={style} aria-hidden="true" />;
}

const lines = (n: number, widths: (number | string)[] = ["100%", "82%", "64%"]) =>
  Array.from({ length: n }, (_, i) => <Bar key={i} w={widths[i % widths.length]} />);

/** Khung kính dùng chung: `role="status"` để trình đọc màn hình báo "đang tải". */
function Frame({ label, className = "glass sheet", children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <section className={className} role="status" aria-busy="true" aria-label={label}>
      {children}
    </section>
  );
}

function Head({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="sheet-head">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h2>{title}</h2>
      </div>
    </div>
  );
}

/** /courses */
export function CoursesSkeleton() {
  return (
    <Frame label="Đang tải thư viện khoá học" className="glass sheet sk-sheet">
      <Head eyebrow="Học viện" title="Thư viện khoá học" />
      <div className="chips">{[64, 92, 80, 110].map((w, i) => <Bar key={i} w={w} h={32} round />)}</div>
      <div className="cgrid">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="ccard">
            <i className="sk cover-sk" aria-hidden="true" />
            <Bar w="55%" h={11} />
            <Bar w="90%" h={18} />
            <Bar w="100%" h={8} />
          </div>
        ))}
      </div>
    </Frame>
  );
}

/** /library */
export function LibrarySkeleton() {
  return (
    <Frame label="Đang tải kho học liệu" className="glass sheet lib sk-sheet">
      <aside>
        <div className="eyebrow">Thư mục</div>
        {lines(6, [150, 120, 138, 100])}
      </aside>
      <div style={{ flex: 1, minWidth: 0 }}>
        <Head eyebrow="Kho học liệu" title="Tài liệu lẻ, tra nhanh" />
        <div className="sk-stack" style={{ marginTop: 16 }}>
          {Array.from({ length: 6 }, (_, i) => <Bar key={i} h={44} />)}
        </div>
      </div>
    </Frame>
  );
}

/** /board */
export function BoardSkeleton() {
  return (
    <Frame label="Đang tải bảng việc" className="glass sheet sk-sheet">
      <Head eyebrow="Kéo thẻ để đổi cột" title="Bảng việc & bài tập" />
      <div className="kanban">
        {[2, 3, 1].map((n, c) => (
          <div key={c} className="kcol sk-kcol">
            <Bar w="40%" h={12} />
            {Array.from({ length: n }, (_, i) => <Bar key={i} h={64} />)}
          </div>
        ))}
      </div>
    </Frame>
  );
}

/** Cột trái của /rank (bảng xếp hạng). */
export function LeaderboardSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Đang tải bảng xếp hạng" className="sk-stack">
      <div className="podium">{[120, 150, 100].map((h, i) => <Bar key={i} h={h} />)}</div>
      {Array.from({ length: 5 }, (_, i) => <Bar key={i} h={40} />)}
    </div>
  );
}

/** Cột phải của /rank (số liệu của tôi). */
export function MyStatsSkeleton() {
  return (
    <aside role="status" aria-busy="true" aria-label="Đang tải số liệu của bạn">
      <div className="soft stat sk-stack">
        <Bar w="40%" h={12} />
        <Bar h={90} />
      </div>
      <div className="soft stat sk-stack">{lines(3)}</div>
    </aside>
  );
}

/** Màn quản trị hai cột (/admin/*): `title` là tiêu đề thật của màn. */
export function AdminSkeleton({ title, label }: { title: string; label: string }) {
  return (
    <Frame label={label} className="glass sheet adminv sk-sheet">
      <div>
        <Head eyebrow="Chỉ Admin thấy màn này" title={title} />
        <div className="sk-stack" style={{ marginTop: 16 }}>
          {Array.from({ length: 5 }, (_, i) => <Bar key={i} h={46} />)}
        </div>
      </div>
      <aside className="admin-panel">
        <div className="soft stat sk-stack">{lines(4)}</div>
      </aside>
    </Frame>
  );
}

/** Một cột của màn quản trị (khi mỗi cột tải riêng). */
export function AdminColumnSkeleton({ label, rows = 4, aside = false }: { label: string; rows?: number; aside?: boolean }) {
  const inner = (
    <div className="sk-stack" role="status" aria-busy="true" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => <Bar key={i} h={aside ? 30 : 46} />)}
    </div>
  );
  return aside ? <aside className="admin-panel"><div className="soft stat">{inner}</div></aside> : <div>{inner}</div>;
}

/** Một ô (tile) trang chủ / góc tịnh tâm. */
export function TileSkeleton({ label, className = "glass tile sk-sheet sk-tile", rows = 3 }: { label: string; className?: string; rows?: number }) {
  return (
    <Frame label={label} className={className}>
      <Bar w="38%" h={12} />
      {lines(rows)}
    </Frame>
  );
}

/** Hàng 7 ngày ở đầu trang chủ. */
export function WeekSkeleton() {
  return (
    <div className="week" role="status" aria-busy="true" aria-label="Đang tải 7 ngày gần nhất">
      {Array.from({ length: 7 }, (_, i) => <Bar key={i} w={26} h={26} round />)}
    </div>
  );
}

/** Phòng học: cột giữa (nội dung bài) và cột phải (ghi chú). */
export function LessonStageSkeleton() {
  return (
    <section className="glass stage" role="status" aria-busy="true" aria-label="Đang tải nội dung bài">
      <Bar w="50%" h={22} />
      <i className="sk cover-sk" aria-hidden="true" />
    </section>
  );
}

export function LessonNotesSkeleton() {
  return (
    <aside className="glass notes" role="status" aria-busy="true" aria-label="Đang tải ghi chú">
      <Bar w="40%" h={14} />
      <Bar h={160} />
    </aside>
  );
}

/** Một khối bên phải màn quản trị (cột `aside.admin-panel`): thẻ mờ, không bọc thêm `<aside>`. */
export function PanelSkeleton({ label, rows = 4 }: { label: string; rows?: number }) {
  return (
    <div className="soft stat sk-stack" role="status" aria-busy="true" aria-label={label}>
      {lines(rows)}
    </div>
  );
}
