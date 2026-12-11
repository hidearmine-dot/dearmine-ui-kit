import { create } from "zustand";

// Thông báo nổi ở dưới giữa màn hình, tự ẩn sau ~2 giây (như A.toast của mockup).

type ToastState = { message: string; visible: boolean; show: (message: string) => void };

let hideTimer: ReturnType<typeof setTimeout> | undefined;

export const useToastStore = create<ToastState>()((set) => ({
  message: "",
  visible: false,
  show: (message) => {
    set({ message, visible: true });
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => set({ visible: false }), 2200);
  },
}));

/** Gọi được từ bất cứ đâu ở phía trình duyệt, kể cả ngoài component. */
export const toast = (message: string) => useToastStore.getState().show(message);
