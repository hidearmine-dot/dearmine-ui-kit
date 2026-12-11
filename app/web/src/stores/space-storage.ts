import type { PersistStorage, StorageValue } from "zustand/middleware";

// Nơi lưu store "không gian" trong localStorage (space-store.ts), thay cho createJSONStorage:
// - Gom ghi: gõ ghi chú dán không ghi (và JSON hoá) cả store mỗi phím, chỉ ghi bản mới nhất sau 300ms.
//   Rời trang / ẩn tab thì ghi ngay để không mất mấy phím cuối.
// - Khoá được: tab này phát hiện người dùng đã đăng xuất ở tab khác thì không ghi gì nữa
//   (để dữ liệu của người cũ còn trong bộ nhớ tab này không quay lại localStorage).

const WRITE_DELAY_MS = 300;

export type SpaceStorage<S> = PersistStorage<S> & {
  /** ghi ngay bản đang chờ (nếu có) */
  flush: () => void;
  /** từ giờ không ghi gì nữa (bỏ cả bản đang chờ) */
  lock: () => void;
};

export function createSpaceStorage<S>(): SpaceStorage<S> {
  let pending: { name: string; value: StorageValue<S> } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let locked = false;

  const write = (name: string, value: StorageValue<S>) => {
    try {
      localStorage.setItem(name, JSON.stringify(value));
    } catch (error) {
      // Hết chỗ / trình duyệt chặn: vẫn dùng được trong phiên này, chỉ là không nhớ sau khi tải lại.
      console.error("Không ghi được không gian vào localStorage", error);
    }
  };

  const flush = () => {
    clearTimeout(timer);
    if (!pending || locked) return;
    const { name, value } = pending;
    pending = null;
    write(name, value);
  };

  if (typeof window !== "undefined") {
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && flush());
  }

  return {
    getItem: (name) => {
      const raw = localStorage.getItem(name);
      return raw === null ? null : (JSON.parse(raw) as StorageValue<S>);
    },
    setItem: (name, value) => {
      if (locked) return;
      pending = { name, value };
      clearTimeout(timer);
      timer = setTimeout(flush, WRITE_DELAY_MS);
    },
    removeItem: (name) => {
      clearTimeout(timer);
      pending = null;
      localStorage.removeItem(name);
    },
    flush,
    lock: () => {
      locked = true;
      clearTimeout(timer);
      pending = null;
    },
  };
}
