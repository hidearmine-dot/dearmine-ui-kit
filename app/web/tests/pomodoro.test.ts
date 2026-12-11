import { describe, expect, it } from "vitest";
import { DURATION, formatClock, initialTimer, pause, progress, reset, start, tick, toggle, type TimerState } from "@/lib/pomodoro";

const T0 = 1_800_000_000_000;

/** Chạy nhịp mỗi giây trong `seconds` giây, bắt đầu từ `from` (ms). */
const run = (s: TimerState, seconds: number, from = T0) => {
  let state = s;
  const finished = [];
  for (let i = 1; i <= seconds; i++) {
    const r = tick(state, from + i * 1000);
    state = r.state;
    if (r.finished) finished.push(r.finished);
  }
  return { state, finished };
};

describe("đồng hồ tập trung", () => {
  it("bắt đầu ở 25 phút tập trung, đang dừng", () => {
    expect(initialTimer).toEqual({ secondsLeft: 1500, mode: "focus", running: false, roundsToday: 0, endsAt: null });
  });

  it("đang dừng thì không đếm", () => {
    expect(tick(initialTimer, T0 + 60_000)).toEqual({ state: initialTimer, finished: null });
  });

  it("bấm chạy → chốt mốc hết giờ; mỗi giây bớt 1 giây", () => {
    const s = start(initialTimer, T0);
    expect(s.endsAt).toBe(T0 + 1500 * 1000);
    const { state } = run(s, 10);
    expect(state.secondsLeft).toBe(1490);
    expect(state.running).toBe(true);
  });

  it("nhịp bị trễ (tab ẩn, máy ngủ 10 phút) → vẫn đúng giờ thật", () => {
    const s = start(initialTimer, T0);
    const r = tick(s, T0 + 10 * 60_000);
    expect(r.state.secondsLeft).toBe(15 * 60);
    expect(r.finished).toBeNull();
  });

  it("nhịp dày hơn 1 giây không làm đồng hồ nhanh hơn, không đổi thì giữ nguyên state", () => {
    const s = start(initialTimer, T0);
    const a = tick(s, T0 + 250).state;
    expect(a.secondsLeft).toBe(1500);
    expect(a).toBe(s);
    expect(tick(a, T0 + 1250).state.secondsLeft).toBe(1499);
  });

  it("hết giờ khi tab đang ẩn → chỉ báo xong đúng một lần", () => {
    const s = start(initialTimer, T0);
    const first = tick(s, T0 + 40 * 60_000);
    expect(first.finished).toBe("focus");
    expect(first.state).toEqual({ secondsLeft: 300, mode: "break", running: false, roundsToday: 1, endsAt: null });
    // quay lại tab, nhịp kế tiếp: đã dừng nên không báo lần hai
    expect(tick(first.state, T0 + 41 * 60_000).finished).toBeNull();
  });

  it("hết 25 phút → đếm 1 phiên, sang nghỉ 5 phút và dừng", () => {
    const { state, finished } = run(start(initialTimer, T0), DURATION.focus);
    expect(finished).toEqual(["focus"]);
    expect(state).toEqual({ secondsLeft: 300, mode: "break", running: false, roundsToday: 1, endsAt: null });
  });

  it("hết giờ nghỉ → về tập trung, không đếm thêm phiên", () => {
    const s = start({ secondsLeft: 2, mode: "break", running: false, roundsToday: 3, endsAt: null }, T0);
    const { state, finished } = run(s, 2);
    expect(finished).toEqual(["break"]);
    expect(state).toEqual({ secondsLeft: 1500, mode: "focus", running: false, roundsToday: 3, endsAt: null });
  });

  it("tạm dừng giữ số giây còn lại; chạy tiếp tính từ lúc bấm lại", () => {
    const s = start(initialTimer, T0);
    const paused = pause(s, T0 + 100_000);
    expect(paused).toEqual({ ...initialTimer, secondsLeft: 1400 });
    // dừng 1 giờ rồi chạy tiếp → vẫn còn 1400 giây
    const resumed = toggle(paused, T0 + 3_700_000);
    expect(resumed.endsAt).toBe(T0 + 3_700_000 + 1_400_000);
    expect(tick(resumed, T0 + 3_710_000).state.secondsLeft).toBe(1390);
  });

  it("hai phiên tập trung liên tiếp (có nghỉ giữa) → đếm 2", () => {
    let s = start(initialTimer, T0);
    s = run(s, DURATION.focus).state;
    const t1 = T0 + DURATION.focus * 1000;
    s = run(start(s, t1), DURATION.break, t1).state;
    const t2 = t1 + DURATION.break * 1000;
    s = run(start(s, t2), DURATION.focus, t2).state;
    expect(s.roundsToday).toBe(2);
    expect(s.mode).toBe("break");
  });

  it("đặt lại → về đầu chế độ hiện tại, dừng, giữ số phiên", () => {
    const s: TimerState = { secondsLeft: 100, mode: "break", running: true, roundsToday: 2, endsAt: T0 };
    expect(reset(s)).toEqual({ secondsLeft: 300, mode: "break", running: false, roundsToday: 2, endsAt: null });
  });

  it("định dạng MM:SS và tiến độ", () => {
    expect(formatClock(1500)).toBe("25:00");
    expect(formatClock(65)).toBe("01:05");
    expect(progress({ ...initialTimer, secondsLeft: 750 })).toBe(0.5);
  });
});
