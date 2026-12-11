// Kéo thả dùng chung cho bảng nổi (.float, kéo bằng tiêu đề) và ghi chú dán (.sticky, kéo bằng thanh trên).
// Cách tính giữ như mockup/js/sticky-notes.js; dùng pointer events + setPointerCapture nên chạy được cả chuột lẫn cảm ứng
// (thanh kéo có `touch-action: none` trong shell.css để trình duyệt không cuộn trang thay vì kéo).

import type { PointerEvent as ReactPointerEvent } from "react";

let zTop = 45;

/** Bấm vào bảng nào thì bảng đó nổi lên trên cùng. */
export function bringToFront(win: HTMLElement) {
  win.style.zIndex = String(++zTop);
}

type ZoomAware = HTMLElement & { currentCSSZoom?: number };

/** Vùng được phép của góc trên trái (px màn hình): giữ ít nhất một phần thanh tiêu đề trong màn hình để luôn kéo lại được. */
const clampX = (x: number, w: number) => Math.max(80 - w, Math.min(x, innerWidth - 80));
const clampY = (y: number) => Math.max(0, Math.min(y, innerHeight - 50));

/**
 * Cửa sổ vừa thu nhỏ: bảng đã kéo (có left/top riêng) mà giờ nằm ngoài màn hình thì kéo về sát mép.
 * Bảng chưa kéo lần nào nằm theo CSS (left/right theo mép) nên không cần làm gì.
 */
export function keepWindowInView(win: HTMLElement) {
  if (!win.style.left) return;
  const r = win.getBoundingClientRect(), z = (win as ZoomAware).currentCSSZoom || 1;
  const x = clampX(r.left, r.width), y = clampY(r.top);
  if (x === r.left && y === r.top) return;
  Object.assign(win.style, { left: `${x / z}px`, top: `${y / z}px` });
}

/**
 * Bắt đầu kéo `win` từ sự kiện pointerdown trên thanh kéo. Bỏ qua khi bấm vào nút / ô nhập.
 * onDrop nhận vị trí mới (left, top theo CSS px) khi thả tay.
 */
export function startWindowDrag(e: ReactPointerEvent<HTMLElement>, win: HTMLElement, onDrop?: (left: number, top: number) => void) {
  const target = e.target as Element;
  if (e.button !== 0 || target.closest("button, input, textarea, a")) return;
  const handle = e.currentTarget;
  const r = win.getBoundingClientRect(), z = (win as ZoomAware).currentCSSZoom || 1;
  const dx = e.clientX - r.left, dy = e.clientY - r.top, w = r.width;
  win.classList.add("dragging");
  try {
    handle.setPointerCapture(e.pointerId); // ngón tay / chuột ra khỏi thanh kéo vẫn kéo tiếp
  } catch {
    // con trỏ đã nhả trước khi kịp giữ — vẫn kéo được bằng sự kiện trên thanh kéo
  }
  e.preventDefault();

  const move = (ev: PointerEvent) => {
    const x = clampX(ev.clientX - dx, w);
    const y = clampY(ev.clientY - dy);
    Object.assign(win.style, { left: `${x / z}px`, top: `${y / z}px`, right: "auto", bottom: "auto" });
  };
  const drop = () => {
    handle.removeEventListener("pointermove", move);
    handle.removeEventListener("pointerup", drop);
    handle.removeEventListener("pointercancel", drop);
    win.classList.remove("dragging");
    onDrop?.(win.offsetLeft, win.offsetTop);
  };
  handle.addEventListener("pointermove", move);
  handle.addEventListener("pointerup", drop);
  handle.addEventListener("pointercancel", drop);
}
