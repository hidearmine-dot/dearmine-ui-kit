"use client";

import { useCallback, useState } from "react";
import { STICKY_COLORS } from "@/lib/space-sync";
import { MAX_STICKY_NOTES, useSpaceStore, type StickyNote as Note } from "@/stores/space-store";
import { toast } from "@/stores/toast-store";
import { StickyNote } from "./sticky-note";
import { useViewportSize } from "./use-viewport-size";

/** Màu đầu ("") là mặc định: kính tối trung tính như các bảng khác; bấm chấm tròn để đổi sang màu. */
const COLORS: readonly string[] = STICKY_COLORS;

const FULL_MESSAGE = `Đã đủ ${MAX_STICKY_NOTES} ghi chú. Xoá bớt tờ cũ rồi thêm nhé.`;

function makeNote(count: number, over: Partial<Note> = {}): Note {
  return {
    id: `${Date.now()}-${count}`, text: "", x: 150 + (count % 6) * 34, y: 130 + (count % 6) * 30, w: 280, h: 250, color: "", open: true,
    ...over,
  };
}

/** Nút Ghi chú trên dock: đang có tờ mở thì ẩn hết; chưa có thì mở lại tất cả (hoặc tạo tờ đầu tiên). */
export function toggleStickyNotes() {
  const { stickyNotes, setStickyNotes } = useSpaceStore.getState();
  if (stickyNotes.some((n) => n.open)) return setStickyNotes(stickyNotes.map((n) => ({ ...n, open: false })));
  if (!stickyNotes.length) return setStickyNotes([makeNote(0)]);
  setStickyNotes(stickyNotes.map((n) => ({ ...n, open: true })));
}

// Thao tác trên một tờ: đọc store lúc bấm (không giữ danh sách cũ trong closure) nên hàm không đổi giữa các lần vẽ
// → StickyNote (memo) chỉ vẽ lại tờ vừa đổi, gõ chữ ở một tờ không vẽ lại các tờ khác.
const updateNote = (id: string, patch: Partial<Note>) => useSpaceStore.getState().updateSticky(id, patch);
const hideNote = (id: string) => updateNote(id, { open: false });
const cycleColor = (id: string) => {
  const n = useSpaceStore.getState().stickyNotes.find((x) => x.id === id);
  if (n) updateNote(id, { color: COLORS[(COLORS.indexOf(n.color) + 1) % COLORS.length] });
};
const removeNote = (id: string) => {
  const { stickyNotes, setStickyNotes } = useSpaceStore.getState();
  const n = stickyNotes.find((x) => x.id === id);
  if (!n || (n.text.trim() && !window.confirm("Xoá hẳn ghi chú này?"))) return;
  setStickyNotes(stickyNotes.filter((x) => x.id !== id));
};

/** Ghi chú dán: nhiều tờ, kéo, đổi cỡ, đổi màu, ẩn, xoá có hỏi lại, tối đa 30 tờ. Lưu localStorage qua space-store, đồng bộ lên máy chủ qua use-space-sync.ts. */
export function StickyNotes() {
  const hydrated = useSpaceStore((s) => s.hydrated);
  const notes = useSpaceStore((s) => s.stickyNotes);
  const [focusId, setFocusId] = useState<string | null>(null);
  // Thu nhỏ cửa sổ → vẽ lại để kẹp các tờ vào màn hình
  const view = useViewportSize();

  const addAfter = useCallback((fromId: string) => {
    const { stickyNotes, setStickyNotes } = useSpaceStore.getState();
    const from = stickyNotes.find((x) => x.id === fromId);
    if (!from) return;
    if (stickyNotes.length >= MAX_STICKY_NOTES) return toast(FULL_MESSAGE);
    // Lệch dần để các tờ mới không đè khít lên nhau
    const step = 30 + (stickyNotes.length % 6) * 16;
    const n = makeNote(stickyNotes.length, { x: from.x + step, y: from.y + step });
    setStickyNotes([...stickyNotes, n]);
    setFocusId(n.id);
  }, []);

  if (!hydrated) return null;

  return notes
    .filter((n) => n.open)
    .map((n) => (
      <StickyNote
        key={n.id}
        note={n}
        viewW={view.w}
        viewH={view.h}
        autoFocus={n.id === focusId}
        onChange={updateNote}
        onNew={addAfter}
        onColor={cycleColor}
        onDelete={removeNote}
        onHide={hideNote}
      />
    ));
}
