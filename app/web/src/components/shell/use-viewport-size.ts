"use client";

import { useSyncExternalStore } from "react";

// Cỡ cửa sổ, báo lại sau khi người dùng ngừng kéo cỡ (gom nhịp 150ms) — để ghi chú dán, bảng nổi kẹp lại vào màn hình.

const SETTLE_MS = 150;

/** Gọi `onSettled` sau khi cửa sổ ngừng đổi cỡ. Trả hàm huỷ. */
export function onResizeSettled(onSettled: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const onResize = () => {
    clearTimeout(timer);
    timer = setTimeout(onSettled, SETTLE_MS);
  };
  window.addEventListener("resize", onResize);
  return () => {
    clearTimeout(timer);
    window.removeEventListener("resize", onResize);
  };
}

let size = { w: 0, h: 0 };
const snapshot = () => {
  if (size.w !== innerWidth || size.h !== innerHeight) size = { w: innerWidth, h: innerHeight };
  return size;
};
const serverSnapshot = () => size;

export function useViewportSize(): { w: number; h: number } {
  return useSyncExternalStore(onResizeSettled, snapshot, serverSnapshot);
}
