import type { ReactNode } from "react";

/**
 * Khung kính nhỏ ở giữa màn cho trang 404 và trang lỗi (dùng lại khung `.loginv` của màn đăng nhập).
 * Không dùng hook, nên dùng được cả trong Server Component lẫn error boundary (Client Component).
 */
export function StatusSheet({ eyebrow, title, children, actions }: { eyebrow: string; title: ReactNode; children: ReactNode; actions: ReactNode }) {
  return (
    <section className="glass loginv rise" aria-labelledby="status-title">
      <span className="brand-mark" style={{ width: 46, height: 46, fontSize: 30 }} aria-hidden="true">
        d
      </span>
      <div className="eyebrow">{eyebrow}</div>
      <h2 id="status-title">{title}</h2>
      <p className="mute">{children}</p>
      <div className="row" style={{ justifyContent: "center", flexWrap: "wrap", marginTop: 4 }}>
        {actions}
      </div>
    </section>
  );
}
