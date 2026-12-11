"use client";

import { useToastStore } from "@/stores/toast-store";

/** Thông báo nổi dưới giữa màn hình (gọi `toast("…")` từ stores/toast-store). */
export function Toast() {
  const { message, visible } = useToastStore();
  return (
    <div className={`toast${visible ? " show" : ""}`} id="toast" role="status" aria-live="polite">
      {message}
    </div>
  );
}
