"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/icon";
import { vnClock } from "@/lib/dates";
import { NotificationBell } from "./notification-bell";
import { UserMenu, type ShellUser } from "./user-menu";

// Giờ hiện tại "HH:MM" theo giờ Việt Nam (khớp giờ to ở trang chủ, không theo múi giờ của máy), cập nhật mỗi 20 giây
// như mockup. Máy chủ trả chuỗi rỗng để không lệch khi gắn React.
const subscribeClock = (cb: () => void) => {
  const id = setInterval(cb, 20000);
  return () => clearInterval(id);
};
const readClock = () => vnClock();

/**
 * Cụm trên phải: giờ, chuỗi ngày, cúp → /rank, chuông thông báo, avatar.
 * Ở trang chủ `/` đã có giờ to ở góc trên trái nên không vẽ ô giờ nhỏ; cụm neo bên phải nên các ô còn lại không xê dịch.
 * Chuỗi ngày do layout tính ở máy chủ; action ghi tiến độ / phiên tập trung vẽ lại layout nên số tự cập nhật.
 */
export function TopBar({ user, unread, streak }: { user: ShellUser; unread: number; streak: number }) {
  const pathname = usePathname();
  const clock = useSyncExternalStore(subscribeClock, readClock, () => "");

  return (
    <div className="top" id="top">
      {pathname !== "/" && (
        <span className="pill hide-m" id="clock" suppressHydrationWarning>
          {clock}
        </span>
      )}
      <span className="pill streak" title="Chuỗi ngày học liên tiếp">
        <Icon name="fire" size={16} /> {streak} ngày
      </span>
      <Link className={`pill ico${pathname === "/rank" ? " on" : ""}`} href="/rank" aria-label="Xếp hạng và báo cáo" title="Xếp hạng và báo cáo">
        <Icon name="trophy" size={18} />
      </Link>
      <NotificationBell initialUnread={unread} />
      <UserMenu user={user} />
    </div>
  );
}
