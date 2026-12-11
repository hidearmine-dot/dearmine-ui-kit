import { create } from "zustand";
import { initialTimer, reset, tick, toggle, type TimerFinish, type TimerState } from "@/lib/pomodoro";

// Không lưu localStorage (giống mockup): tải lại trang thì đồng hồ về 25:00.
// Đồng hồ vẫn chạy khi đổi trang vì nằm trong layout dùng chung.
// Thời gian tính theo giờ thật (mốc endsAt, lib/pomodoro.ts) nên tab ẩn / máy ngủ không làm đồng hồ chậm đi.

type TimerActions = {
  toggle: () => void;
  reset: () => void;
  /** gọi theo nhịp và khi quay lại tab; trả về chế độ vừa kết thúc (nếu có) để báo cho người dùng */
  tick: () => TimerFinish;
};

export const useTimerStore = create<TimerState & TimerActions>()((set, get) => ({
  ...initialTimer,
  toggle: () => set((s) => toggle(s, Date.now())),
  reset: () => set((s) => reset(s)),
  tick: () => {
    const { state, finished } = tick(get(), Date.now());
    set(state);
    return finished;
  },
}));
