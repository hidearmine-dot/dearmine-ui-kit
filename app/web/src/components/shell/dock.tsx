"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import type { IconName } from "@/components/ui/icon-paths";
import { useSpaceStore, type PanelName } from "@/stores/space-store";
import { toggleFullscreen, useIsFullscreen } from "./fullscreen";
import { toggleStickyNotes } from "./sticky-notes";

type DockItem =
  | { kind: "nav"; href: string; icon: IconName; tip: string }
  | { kind: "panel"; panel: PanelName; icon: IconName; tip: string }
  | { kind: "notes"; icon: IconName; tip: string }
  | { kind: "full"; icon: IconName; tip: string };

// Đúng 12 nút, đúng thứ tự như mockup/js/app.js; null = vạch ngăn. Nút cuối (Quản trị) chỉ Admin thấy.
const ITEMS: (DockItem | null)[] = [
  { kind: "nav", href: "/", icon: "home", tip: "Không gian" },
  { kind: "nav", href: "/courses", icon: "book", tip: "Khoá học" },
  { kind: "nav", href: "/library", icon: "folder", tip: "Kho học liệu" },
  { kind: "nav", href: "/board", icon: "board", tip: "Bảng việc" },
  { kind: "nav", href: "/heal", icon: "leaf", tip: "Góc tịnh tâm" },
  null,
  { kind: "notes", icon: "note", tip: "Ghi chú" },
  { kind: "panel", panel: "timer", icon: "clock", tip: "Đồng hồ tập trung" },
  { kind: "panel", panel: "mixer", icon: "sliders", tip: "Âm thanh" },
  { kind: "panel", panel: "mymusic", icon: "video", tip: "Nhạc của tôi" },
  { kind: "panel", panel: "scene", icon: "image", tip: "Cảnh nền" },
  { kind: "full", icon: "focus", tip: "Toàn màn hình" },
  null,
  { kind: "nav", href: "/admin", icon: "settings", tip: "Quản trị học liệu" },
];

/** Trang đang mở thuộc nút nào: /courses/… và /learn/… sáng nút Khoá học, /admin/… sáng nút Quản trị. */
export function navGroup(pathname: string): string {
  const first = pathname.split("/")[1] ?? "";
  if (first === "learn") return "/courses";
  return `/${first}`;
}

/** Thanh công cụ dọc bên trái (dưới 760px thành thanh ngang phía dưới — xem shell.css). */
export function Dock({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const togglePanel = useSpaceStore((s) => s.togglePanel);
  const isFull = useIsFullscreen();
  const group = navGroup(pathname);
  // Học viên không thấy nút Quản trị (và vạch ngăn trước nó). Quyền thật kiểm ở máy chủ.
  const items = isAdmin ? ITEMS : ITEMS.slice(0, -2);

  return (
    <nav className="dock" id="dock" aria-label="Điều hướng">
      {items.map((d, i) => {
        if (!d) return <hr key={`hr-${i}`} />;
        if (d.kind === "nav") {
          const on = group === d.href;
          return (
            <Link key={d.href} href={d.href} className={on ? "on" : undefined} data-tip={d.tip} aria-label={d.tip} aria-current={on ? "page" : undefined}>
              <Icon name={d.icon} />
            </Link>
          );
        }
        if (d.kind === "full") {
          const tip = isFull ? "Thoát toàn màn hình" : d.tip;
          return (
            <button key="full" id="full-btn" className={isFull ? "on" : undefined} onClick={toggleFullscreen} data-tip={tip} aria-label={tip}>
              <Icon name={d.icon} />
            </button>
          );
        }
        if (d.kind === "notes") {
          return (
            <button key="notes" onClick={toggleStickyNotes} data-tip={d.tip} aria-label={d.tip}>
              <Icon name={d.icon} />
            </button>
          );
        }
        const { panel } = d;
        return (
          <button key={panel} onClick={() => togglePanel(panel)} data-tip={d.tip} aria-label={d.tip}>
            <Icon name={d.icon} />
          </button>
        );
      })}
    </nav>
  );
}
