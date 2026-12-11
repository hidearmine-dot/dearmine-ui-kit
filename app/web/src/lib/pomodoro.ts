// Logic đồng hồ tập trung 25/5 phút, chuyển từ mockup/js/widgets.js. Hàm thuần để test được.
// Khác mockup: không đếm số nhịp (trình duyệt bóp nhịp khi tab ẩn / máy ngủ → đồng hồ chạy chậm),
// mà lưu mốc hết giờ `endsAt` lúc bấm chạy rồi mỗi nhịp tính lại từ giờ hiện tại.

export type TimerMode = "focus" | "break";

export const DURATION: Record<TimerMode, number> = { focus: 25 * 60, break: 5 * 60 };

export type TimerState = {
  /** số giây còn lại (đang chạy: tính từ endsAt ở nhịp gần nhất; đang dừng: giữ nguyên) */
  secondsLeft: number;
  mode: TimerMode;
  running: boolean;
  roundsToday: number;
  /** giờ hết phiên (ms) khi đang chạy; null khi đang dừng */
  endsAt: number | null;
};

/** "focus" = vừa xong một phiên tập trung; "break" = vừa hết giờ nghỉ; null = chưa hết giờ */
export type TimerFinish = TimerMode | null;

export const initialTimer: TimerState = { secondsLeft: DURATION.focus, mode: "focus", running: false, roundsToday: 0, endsAt: null };

/** Số giây còn lại tại thời điểm `now` (làm tròn lên: còn 0,2 giây vẫn hiện 00:01). */
export const remainingAt = (state: TimerState, now: number) =>
  state.running && state.endsAt !== null ? Math.ceil((state.endsAt - now) / 1000) : state.secondsLeft;

/** Bấm chạy: chốt mốc hết giờ từ số giây còn lại. */
export const start = (state: TimerState, now: number): TimerState =>
  state.running ? state : { ...state, running: true, endsAt: now + state.secondsLeft * 1000 };

/** Tạm dừng: giữ lại số giây còn lại, bỏ mốc hết giờ. */
export const pause = (state: TimerState, now: number): TimerState =>
  state.running ? { ...state, running: false, endsAt: null, secondsLeft: Math.max(1, remainingAt(state, now)) } : state;

export const toggle = (state: TimerState, now: number): TimerState => (state.running ? pause(state, now) : start(state, now));

/**
 * Một nhịp (gọi bao nhiêu lần cũng được, kể cả trễ nhiều phút). Hết giờ: phiên tập trung được đếm,
 * đổi sang chế độ kia, đặt lại thời gian và dừng chờ người bấm — nên `finished` chỉ trả về đúng một lần.
 * Không đổi gì thì trả lại đúng `state` cũ (để store không vẽ lại).
 */
export function tick(state: TimerState, now: number): { state: TimerState; finished: TimerFinish } {
  if (!state.running) return { state, finished: null };
  const left = remainingAt(state, now);
  if (left > 0) return { state: left === state.secondsLeft ? state : { ...state, secondsLeft: left }, finished: null };
  const next: TimerMode = state.mode === "focus" ? "break" : "focus";
  return {
    state: {
      secondsLeft: DURATION[next],
      mode: next,
      running: false,
      roundsToday: state.mode === "focus" ? state.roundsToday + 1 : state.roundsToday,
      endsAt: null,
    },
    finished: state.mode,
  };
}

/** Đặt lại về đầu chế độ hiện tại, dừng. */
export const reset = (state: TimerState): TimerState => ({ ...state, secondsLeft: DURATION[state.mode], running: false, endsAt: null });

/** "MM:SS" */
export const formatClock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

/** Phần đã chạy của phiên, 0 → 1 (cho vòng tròn tiến độ). */
export const progress = (state: Pick<TimerState, "secondsLeft" | "mode">) => 1 - state.secondsLeft / DURATION[state.mode];
