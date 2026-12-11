"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/ui/icon";
import { timeAgo } from "@/lib/dates";
import { loadNotifications, markAllNotificationsRead, openNotification } from "@/server/actions/notifications";
import type { NotificationFeed, NotificationItem } from "@/server/queries/work";
import { toast } from "@/stores/toast-store";

const OFFLINE = "Mất kết nối với máy chủ. Bạn thử lại nhé.";

/**
 * Chuông trên phải: số chưa đọc, bảng 20 thông báo gần nhất, bấm một dòng → tới trang liên quan và đánh dấu đã đọc.
 * Nằm trong lớp không gian (không gắn lại khi đổi trang) nên tự hỏi máy chủ: khi đổi trang, khi quay lại tab, khi mở bảng.
 */
export function NotificationBell({ initialUnread }: { initialUnread: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [feed, setFeed] = useState<NotificationFeed & { loaded: boolean }>({ unread: initialUnread, items: [], loaded: false });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  /** Chạy một action của chuông; trả kết quả khi xong, null khi lỗi (đã ghi câu báo lỗi). */
  const call = useCallback(async <R extends { ok: true } | { ok: false; message: string }>(action: () => Promise<R>): Promise<Extract<R, { ok: true }> | null> => {
    try {
      const result = await action();
      if (result.ok) {
        setError(null);
        return result as Extract<R, { ok: true }>;
      }
      setError(result.message);
    } catch {
      setError(OFFLINE);
    }
    return null;
  }, []);

  const refresh = useCallback(() => {
    startTransition(async () => {
      const r = await call(loadNotifications);
      if (r) setFeed({ unread: r.unread, items: r.items, loaded: true });
    });
  }, [call]);

  // Đổi trang hoặc quay lại tab: lấy số mới (layout của lớp không gian không chạy lại nên không tự có).
  // Lúc mới gắn thì không hỏi: số chưa đọc vừa được layout gửi kèm (initialUnread); danh sách tải khi mở bảng.
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    refresh();
  }, [pathname, refresh]);
  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refresh]);

  // Bấm ra ngoài hoặc Esc → đóng bảng (bắt Esc ở pha capture để không đóng luôn bảng nổi bên dưới).
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !wrapRef.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  const onToggle = () => {
    if (!open) refresh();
    setOpen(!open);
  };

  const onOpenItem = (n: NotificationItem) =>
    startTransition(async () => {
      const r = await call(() => openNotification({ id: n.id }));
      if (!r) return;
      setFeed((cur) => ({ ...cur, unread: r.unread, items: cur.items.map((x) => (x.id === n.id ? { ...x, read: true } : x)) }));
      setOpen(false);
      if (r.link) router.push(r.link);
      else toast("Thông báo này không còn trang để mở.");
    });

  const onReadAll = () =>
    startTransition(async () => {
      const r = await call(markAllNotificationsRead);
      if (r) setFeed({ unread: r.unread, items: r.items, loaded: true });
    });

  const { unread, items, loaded } = feed;
  return (
    <div className="user-menu" ref={wrapRef}>
      <button
        className={open ? "pill ico on" : "pill ico"}
        onClick={onToggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={unread > 0 ? `Thông báo, ${unread} chưa đọc` : "Thông báo"}
        title="Thông báo"
      >
        <Icon name="bell" size={18} />
        {unread > 0 && <i className="dot num">{unread > 99 ? "99+" : unread}</i>}
      </button>
      {open && (
        <div className="glass user-pop notif-pop" role="dialog" aria-label="Thông báo" aria-busy={pending}>
          <div className="row between notif-head">
            <b>Thông báo</b>
            {unread > 0 && (
              <button type="button" className="chip" disabled={pending} onClick={onReadAll}>
                <Icon name="check" size={13} /> Đánh dấu đã đọc hết
              </button>
            )}
          </div>
          {error && (
            <p className="mute" role="alert">
              {error}{" "}
              <button type="button" className="notif-retry" onClick={refresh}>
                Thử lại
              </button>
            </p>
          )}
          {!loaded && !error && (
            <div className="notif-skel" aria-label="Đang tải thông báo">
              <i />
              <i />
              <i />
            </div>
          )}
          {loaded && items.length === 0 && (
            <div className="notif-empty">
              <p className="mute">Chưa có thông báo nào. Khi bạn được giao khoá mới, mình sẽ báo ở đây.</p>
              <Link className="btn line sm" href="/board" onClick={() => setOpen(false)}>
                Xem bảng việc
              </Link>
            </div>
          )}
          {items.length > 0 && (
            <div className="notif-list">
              {items.map((n) => (
                <button key={n.id} type="button" className={n.read ? "notif-item" : "notif-item new"} disabled={pending} onClick={() => onOpenItem(n)}>
                  <b>{n.title}</b>
                  {n.body && <span>{n.body}</span>}
                  <small>
                    {n.read ? "" : "Chưa đọc · "}
                    {timeAgo(new Date(n.createdAt))}
                  </small>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
