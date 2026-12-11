"use client";

import { useTransition, type KeyboardEvent } from "react";
import { toast } from "@/stores/toast-store";

/** Ô đổi tên tại chỗ: Enter = rời ô (lưu ở onBlur); Esc = trả lại tên cũ (đánh dấu đã xử lý để không đóng luôn bảng nổi). */
export function commitOnEnter(e: KeyboardEvent<HTMLInputElement>, original: string) {
  if (e.key === "Enter") {
    e.preventDefault();
    e.currentTarget.blur();
  }
  if (e.key === "Escape") {
    e.preventDefault();
    e.currentTarget.value = original;
    e.currentTarget.blur();
  }
}

type ActionResult = { ok: true } | { ok: false; message: string };
const OFFLINE = "Mất kết nối với máy chủ. Bạn thử lại nhé.";

/**
 * Chạy một action quản trị trong transition: đang chạy thì `pending`; lỗi → thông báo nổi bằng câu tiếng Việt của action;
 * xong → thông báo `success` (nếu có) và gọi `onOk`; không xong → gọi `onFail` kèm câu báo lỗi (ví dụ trả ô đổi tên về tên cũ,
 * hoặc hiện lời giải thích ngay cạnh nút — thông báo nổi tự ẩn sau 2 giây, câu dài đọc không kịp).
 * Action gọi revalidatePath nên trang tự vẽ lại dữ liệu mới.
 */
export function useAdminAction() {
  const [pending, startTransition] = useTransition();

  type Opts<R> = { success?: string; onOk?: (result: Extract<R, { ok: true }>) => void; onFail?: (message: string) => void; before?: () => void };

  function run<R extends ActionResult>(action: () => Promise<R>, opts: Opts<R> = {}) {
    startTransition(async () => {
      opts.before?.();
      let result: R;
      try {
        result = await action();
      } catch (error) {
        console.error("Lỗi gọi action quản trị", error);
        toast(OFFLINE);
        opts.onFail?.(OFFLINE);
        return;
      }
      // Action kết thúc bằng redirect() (tạo / xoá khoá) không trả gì: Next tự chuyển trang.
      if (!result) return;
      if (!result.ok) {
        toast(result.message);
        opts.onFail?.(result.message);
        return;
      }
      if (opts.success) toast(opts.success);
      opts.onOk?.(result as Extract<R, { ok: true }>);
    });
  }

  return { pending, run };
}
