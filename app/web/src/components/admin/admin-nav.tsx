"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import type { IconName } from "@/components/ui/icon-paths";

// Hàng chuyển màn quản trị (kiểu `.chips` của mockup).
const SCREENS: { href: string; label: string; icon: IconName }[] = [
  { href: "/admin/courses", label: "Khoá học", icon: "book" },
  { href: "/admin/library", label: "Kho học liệu", icon: "folder" },
  { href: "/admin/progress", label: "Tiến độ", icon: "chart" },
  { href: "/admin/users", label: "Người dùng", icon: "user" },
];

/** Chip màn đang mở sáng màu (`.chip.on`); khớp theo tiền tố để `/admin/courses/[id]` vẫn sáng chip "Khoá học". */
export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="chips admin-nav" aria-label="Màn quản trị">
      {SCREENS.map((s) => {
        const on = pathname === s.href || pathname.startsWith(`${s.href}/`);
        return (
          <Link key={s.href} href={s.href} className={on ? "chip on" : "chip"} aria-current={on ? "page" : undefined}>
            <Icon name={s.icon} size={13} /> {s.label}
          </Link>
        );
      })}
    </nav>
  );
}
