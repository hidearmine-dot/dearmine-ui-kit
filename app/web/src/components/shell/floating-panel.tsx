"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { bringToFront, keepWindowInView, startWindowDrag } from "@/lib/drag-window";
import { useSpaceStore, type PanelName } from "@/stores/space-store";
import { onResizeSettled } from "./use-viewport-size";

type FloatingPanelProps = {
  name: PanelName;
  /** vị trí mặc định theo shell.css: left, right, left2, right2 */
  pos: "left" | "right" | "left2" | "right2";
  title: string;
  /** thu nhỏ: chỉ còn thanh tiêu đề */
  mini?: boolean;
  /** nút thêm cạnh nút đóng (ví dụ "Thu nhỏ") */
  extra?: ReactNode;
  children: ReactNode;
};

/** Khung bảng nổi dùng chung: kéo bằng tiêu đề, bấm vào là nổi lên trên, nút đóng. Esc đóng bảng trên cùng (xem SpaceShell). */
export function FloatingPanel({ name, pos, title, mini, extra, children }: FloatingPanelProps) {
  const ref = useRef<HTMLElement>(null);
  const closePanel = useSpaceStore((s) => s.closePanel);

  // Bảng vừa mở nằm trên cùng
  useEffect(() => {
    if (ref.current) bringToFront(ref.current);
  }, []);

  // Thu nhỏ cửa sổ → bảng đã kéo ra xa được kẹp lại vào màn hình
  useEffect(() => onResizeSettled(() => ref.current && keepWindowInView(ref.current)), []);

  return (
    <section
      ref={ref}
      className={`float glass ${pos}${mini ? " mini" : ""}`}
      data-float={name}
      aria-label={title}
      onPointerDownCapture={() => ref.current && bringToFront(ref.current)}
    >
      <button className="ghost-ic x" onClick={() => closePanel(name)} aria-label="Đóng" title="Đóng">
        <Icon name="close" size={16} />
      </button>
      {extra}
      <h3 onPointerDown={(e) => ref.current && startWindowDrag(e, ref.current)}>{title}</h3>
      {children}
    </section>
  );
}

/** Đóng bảng nổi nằm trên cùng (z-index cao nhất; bằng nhau thì bảng mở sau). Trả false nếu không có bảng nào. */
export function closeTopPanel(): boolean {
  const panels = [...document.querySelectorAll<HTMLElement>("[data-float]")];
  if (!panels.length) return false;
  const z = (el: HTMLElement) => Number(el.style.zIndex) || 40;
  const top = panels.reduce((a, b) => (z(b) >= z(a) ? b : a));
  useSpaceStore.getState().closePanel(top.dataset.float as PanelName);
  return true;
}
