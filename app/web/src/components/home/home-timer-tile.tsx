"use client";

import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/icon";
import { formatClock, progress } from "@/lib/pomodoro";
import { useTimerStore } from "@/stores/timer-store";

/**
 * Ô đồng hồ ở trang chủ: cùng một đồng hồ với viên đồng hồ trên giữa (store chung, nhịp chạy nằm ở TimerPill).
 * `focusToday` = số phiên tập trung đã ghi hôm nay (máy chủ đếm; hết phiên thì trang vẽ lại).
 */
export function HomeTimerTile({ focusToday }: { focusToday: number }) {
  const timer = useTimerStore();
  const { secondsLeft, mode, running, toggle, reset } = timer;

  return (
    <section className="glass tile timer-tile" aria-label="Đồng hồ tập trung">
      <div className="ring" style={{ "--p": progress(timer) } as CSSProperties}>
        <div>
          <b>{formatClock(secondsLeft)}</b>
          <small>{mode === "focus" ? "TẬP TRUNG" : "NGHỈ NGƠI"}</small>
        </div>
      </div>
      <div className="row">
        <button className="btn" onClick={toggle} aria-label={running ? "Tạm dừng" : "Bắt đầu"} title={running ? "Tạm dừng" : "Bắt đầu"}>
          <Icon name={running ? "pause" : "play"} size={16} />
        </button>
        <button className="btn line sm" onClick={reset}>
          Đặt lại
        </button>
      </div>
      <small>Đã xong {focusToday} phiên hôm nay</small>
    </section>
  );
}
