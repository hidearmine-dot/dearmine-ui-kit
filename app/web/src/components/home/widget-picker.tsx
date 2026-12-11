"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/icon";
import { HOME_WIDGETS, type HomeWidgetId } from "@/lib/home-widgets";
import { useSpaceStore } from "@/stores/space-store";

/**
 * Nút "+" kính mờ dưới lời chào → bảng chọn tiện ích trang chủ: bấm để bật / tắt từng cái.
 * Bảng gắn thẳng vào <body> (nằm ngoài #view: không bị cắt, không bị đè, kính mờ làm mờ đúng cảnh phía sau),
 * cố định ở góc phải dưới cụm trên để không nhảy theo khi bố cục trang đổi. Không tự đóng sau mỗi lần bấm
 * để bật được nhiều cái liền; Esc, nút đóng, bấm ra ngoài hoặc Tab ra khỏi bảng thì đóng.
 */
export function WidgetPicker({ active }: { active: readonly HomeWidgetId[] }) {
  const [open, setOpen] = useState(false);
  const toggle = useSpaceStore((s) => s.toggleHomeWidget);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    popRef.current?.querySelector<HTMLButtonElement>(".widget-opt")?.focus();
    const inside = (t: EventTarget | null) => t instanceof Node && (!!popRef.current?.contains(t) || !!buttonRef.current?.contains(t));
    const onDown = (e: PointerEvent) => !inside(e.target) && setOpen(false);
    // Bắt Esc ở pha capture để chỉ đóng bảng này, không đóng luôn bảng nổi của lớp không gian
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onFocus = (e: FocusEvent) => !inside(e.target) && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("focusin", onFocus);
    };
  }, [open]);

  return (
    <div className="widget-picker">
      <button
        ref={buttonRef}
        className={open ? "pill ico on" : "pill ico"}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Thêm tiện ích"
        title="Thêm tiện ích"
      >
        <Icon name="plus" size={18} />
      </button>
      {open &&
        createPortal(
          <div className="glass widget-pop" ref={popRef} role="dialog" aria-label="Tiện ích trang chủ">
            <div className="widget-pop-head">
              <div className="grow">
                <b>Tiện ích</b>
                <small>Chọn thứ bạn muốn thấy ở trang chủ</small>
              </div>
              <button className="ghost-ic" onClick={() => close(true)} aria-label="Đóng bảng tiện ích" title="Đóng">
                <Icon name="close" size={16} />
              </button>
            </div>
            {HOME_WIDGETS.map((w) => {
              const on = active.includes(w.id);
              return (
                <button key={w.id} className={on ? "widget-opt on" : "widget-opt"} aria-pressed={on} onClick={() => toggle(w.id)}>
                  <span className="lic">
                    <Icon name={w.icon} size={16} />
                  </span>
                  <span className="grow">
                    <b>{w.label}</b>
                    <small>{w.hint}</small>
                  </span>
                  <span className="widget-check" aria-hidden="true">
                    {on && <Icon name="check" size={14} />}
                  </span>
                </button>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
}
