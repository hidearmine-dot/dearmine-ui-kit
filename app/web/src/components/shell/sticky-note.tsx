"use client";

import { memo, useEffect, useRef, type CSSProperties } from "react";
import { Icon } from "@/components/ui/icon";
import { bringToFront, startWindowDrag } from "@/lib/drag-window";
import { MAX_STICKY_TEXT } from "@/lib/space-sync";
import type { StickyNote as Note } from "@/stores/space-store";

export const stickyTitle = (n: Note) => (n.text.trim().split("\n")[0] || "Ghi chú mới").slice(0, 40);

type StickyNoteProps = {
  note: Note;
  /** cỡ cửa sổ hiện tại (vẽ lại khi thu nhỏ cửa sổ để kẹp tờ vào màn hình) */
  viewW: number;
  viewH: number;
  autoFocus: boolean;
  /** Các hàm nhận id tờ và không đổi giữa các lần vẽ (sticky-notes.tsx) để memo có tác dụng. */
  onChange: (id: string, patch: Partial<Note>) => void;
  onNew: (id: string) => void;
  onColor: (id: string) => void;
  onDelete: (id: string) => void;
  onHide: (id: string) => void;
};

/** Một tờ ghi chú: cửa sổ nhỏ kéo bằng thanh trên (chuột hoặc cảm ứng), đổi cỡ ở góc phải dưới. */
export const StickyNote = memo(function StickyNote({ note, viewW, viewH, autoFocus, onChange, onNew, onColor, onDelete, onHide }: StickyNoteProps) {
  const ref = useRef<HTMLElement>(null);
  const id = note.id;

  // Mở tờ mới thì nổi lên trên; tờ vừa tạo bằng nút "+" thì đặt con trỏ vào luôn
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    bringToFront(el);
    if (autoFocus) el.querySelector("textarea")?.focus();
  }, [autoFocus]);

  // Người dùng kéo góc để đổi cỡ → ghi lại (trễ 300ms như mockup)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const watch = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (el.offsetWidth) onChange(id, { w: el.offsetWidth, h: el.offsetHeight });
      }, 300);
    });
    watch.observe(el);
    return () => {
      clearTimeout(timer);
      watch.disconnect();
    };
  }, [id, onChange]);

  // Giữ tờ trong màn hình nếu cửa sổ đã nhỏ đi (từ lần trước, hoặc vừa thu nhỏ) — chỉ khi vẽ, không đổi vị trí đã lưu
  const x = Math.max(0, Math.min(note.x, viewW - 120));
  const y = Math.max(0, Math.min(note.y, viewH - 60));
  const style: CSSProperties & Record<"--c", string | undefined> = {
    left: x, top: y, width: note.w, height: note.h, "--c": note.color || undefined,
  };

  return (
    <section
      ref={ref}
      className={`sticky${note.color ? "" : " plain"}`}
      data-sid={note.id}
      style={style}
      aria-label={`Ghi chú: ${stickyTitle(note)}`}
      onPointerDownCapture={() => ref.current && bringToFront(ref.current)}
    >
      <header className="sbar" onPointerDown={(e) => ref.current && startWindowDrag(e, ref.current, (left, top) => onChange(id, { x: left, y: top }))}>
        <button className="ghost-ic" onClick={() => onNew(id)} aria-label="Thêm ghi chú" title="Thêm ghi chú">
          <Icon name="plus" size={15} />
        </button>
        <span className="grow stitle">{stickyTitle(note)}</span>
        <button className="ghost-ic" onClick={() => onColor(id)} aria-label="Đổi màu" title="Đổi màu">
          <i className="sdot" />
        </button>
        <button className="ghost-ic" onClick={() => onDelete(id)} aria-label="Xoá ghi chú" title="Xoá ghi chú">
          <Icon name="trash" size={15} />
        </button>
        <button className="ghost-ic" onClick={() => onHide(id)} aria-label="Ẩn ghi chú" title="Ẩn (không xoá)">
          <Icon name="close" size={15} />
        </button>
      </header>
      <textarea
        value={note.text}
        maxLength={MAX_STICKY_TEXT}
        onChange={(e) => onChange(id, { text: e.target.value })}
        placeholder="Viết gì đó… tự lưu, mở máy khác vẫn thấy."
        aria-label="Nội dung ghi chú"
      />
    </section>
  );
});
