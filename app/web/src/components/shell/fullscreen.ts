"use client";

import { useSyncExternalStore } from "react";
import { toast } from "@/stores/toast-store";

/** Bật / tắt toàn màn hình (nút dock hoặc phím F). Esc để thoát do trình duyệt tự xử lý. */
export function toggleFullscreen() {
  const el = document.documentElement;
  if (!document.fullscreenEnabled || !el.requestFullscreen) return toast("Trình duyệt này không cho phóng toàn màn hình.");
  if (document.fullscreenElement) void document.exitFullscreen();
  else el.requestFullscreen().catch(() => toast("Chưa phóng to được. Thử bấm lại nhé."));
}

const subscribe = (cb: () => void) => {
  document.addEventListener("fullscreenchange", cb);
  return () => document.removeEventListener("fullscreenchange", cb);
};

export function useIsFullscreen(): boolean {
  return useSyncExternalStore(subscribe, () => !!document.fullscreenElement, () => false);
}
