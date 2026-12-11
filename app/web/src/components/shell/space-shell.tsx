"use client";

import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { Toast } from "@/components/ui/toast";
import { setAmbientLevel } from "@/lib/ambient-audio";
import type { ServerSpace } from "@/lib/space-sync";
import { useSpaceStore, type PanelName } from "@/stores/space-store";
import { Dock } from "./dock";
import { closeTopPanel } from "./floating-panel";
import { toggleFullscreen } from "./fullscreen";
import { MusicPlayer } from "./music-player";
import { MyMusicPanel } from "./my-music-panel";
import { SceneLayer } from "./scene-layer";
import { ScenePickerPanel } from "./scene-picker-panel";
import { SoundMixerPanel } from "./sound-mixer-panel";
import { StickyNotes } from "./sticky-notes";
import { TimerPill } from "./timer-pill";
import { TopBar } from "./top-bar";
import { useSignOutElsewhere } from "./use-sign-out-elsewhere";
import { useSpaceSync } from "./use-space-sync";
import type { ShellUser } from "./user-menu";

const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && (t.matches("input, textarea, select") || t.isContentEditable);
/** Ô gõ chữ (không tính thanh trượt âm lượng, ô đánh dấu…): Esc trong ô này không đóng bảng nổi. */
const TEXT_ENTRY = "textarea, select, input:not([type=range], [type=checkbox], [type=radio], [type=button], [type=submit], [type=reset])";
const isTextEntry = (t: EventTarget | null) => t instanceof HTMLElement && (t.matches(TEXT_ENTRY) || t.isContentEditable);

/**
 * Lớp không gian: gắn một lần trong app/(space)/layout.tsx, KHÔNG gắn lại khi đổi trang.
 * Cảnh nền, nhạc, đồng hồ, bảng nổi, ghi chú dán sống ở đây; trang con chỉ thay phần <main id="view">.
 */
export function SpaceShell({
  children,
  user,
  unread,
  streak,
  space,
}: {
  children: ReactNode;
  user: ShellUser;
  /** số thông báo chưa đọc lúc tải trang */
  unread: number;
  /** chuỗi ngày học (lib/streak.ts) */
  streak: number;
  /** cài đặt + ghi chú dán đã lưu trên máy chủ (GĐ8) */
  space: ServerSpace;
}) {
  const openPanels = useSpaceStore((s) => s.openPanels);
  const hydrated = useSpaceStore((s) => s.hydrated);

  // Đọc cài đặt đã lưu sau khi React gắn xong, để lần vẽ đầu khớp HTML máy chủ
  useEffect(() => {
    void Promise.resolve(useSpaceStore.persist.rehydrate()).then(() => useSpaceStore.setState({ hydrated: true }));
  }, []);

  // So cảnh, nhạc, ghi chú dán với bản trên máy chủ (bản mới hơn thắng), rồi tự lưu lên sau 1 giây không thao tác.
  // Gọi trước effect tiếng nền bên dưới: lỡ phải bỏ dữ liệu của tài khoản khác thì bỏ trước khi bật lại tiếng nền.
  useSpaceSync(space);
  // Đăng xuất ở tab khác → tab này không được ghi lại dữ liệu của người vừa đăng xuất.
  useSignOutElsewhere();

  // Tiếng nền đã lưu: trình duyệt chỉ cho phát sau lần bấm / gõ đầu tiên, nên bật lại lúc đó
  useEffect(() => {
    if (!hydrated) return;
    const levels = Object.entries(useSpaceStore.getState().ambientLevels).filter(([, v]) => v > 0);
    if (!levels.length) return;
    const resume = () => levels.forEach(([id, v]) => setAmbientLevel(id, v));
    window.addEventListener("pointerdown", resume, { once: true });
    window.addEventListener("keydown", resume, { once: true });
    return () => {
      window.removeEventListener("pointerdown", resume);
      window.removeEventListener("keydown", resume);
    };
  }, [hydrated]);

  // Phím tắt: F = toàn màn hình (khi không đang gõ), Esc = đóng bảng nổi trên cùng.
  // Esc khi đang gõ (ô đổi tên, ghi chú…) là việc của ô đó; Esc đã được xử lý (thoát tập trung…) thì không đóng thêm bảng.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (e.defaultPrevented || isTextEntry(e.target)) return;
        if (closeTopPanel()) e.preventDefault();
        return;
      }
      if (e.key.toLowerCase() === "f" && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(e.target)) toggleFullscreen();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const isOpen = (name: PanelName) => hydrated && openPanels.includes(name);

  return (
    <>
      <SceneLayer initialSceneId={space.settings?.sceneId} />
      <Link className="brand" href="/" aria-label="DEARMINE Academy — về Không gian">
        <span className="brand-mark">d</span>
        <span className="brand-name">
          DEARMINE <em>Academy</em>
        </span>
      </Link>
      <TimerPill />
      <TopBar user={user} unread={unread} streak={streak} />
      <Dock isAdmin={user.role === "admin"} />
      <main id="view">{children}</main>
      <div id="floats">
        {isOpen("scene") && <ScenePickerPanel />}
        {isOpen("mixer") && <SoundMixerPanel />}
        {isOpen("mymusic") && <MyMusicPanel />}
        <StickyNotes />
      </div>
      <MusicPlayer />
      <Toast />
    </>
  );
}
