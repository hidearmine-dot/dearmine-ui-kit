"use client";

import { startTransition, useEffect } from "react";
import { Icon } from "@/components/ui/icon";
import { formatClock } from "@/lib/pomodoro";
import { logFocusSession } from "@/server/actions/stats";
import { useSpaceStore } from "@/stores/space-store";
import { useTimerStore } from "@/stores/timer-store";
import { toast } from "@/stores/toast-store";

const FINISH_MESSAGE = { focus: "Xong một phiên tập trung. Nghỉ 5 phút nhé.", break: "Hết giờ nghỉ. Mình học tiếp nào." } as const;

/** Nhịp kiểm đồng hồ. Thời gian còn lại tính theo giờ thật nên nhịp dày chỉ để chữ đổi đúng lúc, không làm đồng hồ nhanh hơn. */
const TICK_MS = 250;

/** Ghi phiên tập trung vừa xong; lỗi thì báo nhẹ (đồng hồ vẫn chạy bình thường). */
async function saveFocusSession() {
  try {
    const result = await logFocusSession({ kind: "focus" });
    if (!result.ok) toast(result.message);
  } catch {
    toast("Mất kết nối, phiên tập trung này chưa được ghi vào chuỗi ngày.");
  }
}

/** Viên đồng hồ tập trung trên giữa. Luôn gắn trong layout (ẩn bằng `hidden`) để đồng hồ vẫn chạy khi ẩn và khi đổi trang. */
export function TimerPill() {
  const visible = useSpaceStore((s) => s.hydrated && s.openPanels.includes("timer"));
  const closePanel = useSpaceStore((s) => s.closePanel);
  const secondsLeft = useTimerStore((s) => s.secondsLeft);
  const mode = useTimerStore((s) => s.mode);
  const running = useTimerStore((s) => s.running);
  const toggle = useTimerStore((s) => s.toggle);
  const reset = useTimerStore((s) => s.reset);

  // Nhịp duy nhất của đồng hồ (viên này luôn gắn). Quay lại tab / máy thức dậy → tính lại ngay.
  // Hết phiên tập trung → ghi vào máy chủ để tính chuỗi ngày (store chỉ trả "focus" đúng một lần mỗi phiên).
  useEffect(() => {
    if (!running) return;
    const check = () => {
      const finished = useTimerStore.getState().tick();
      if (!finished) return;
      toast(FINISH_MESSAGE[finished]);
      if (finished === "focus") startTransition(() => saveFocusSession());
    };
    const id = setInterval(check, TICK_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", check);
    };
  }, [running]);

  return (
    <div className="timer-pill" id="timer-pill" hidden={!visible}>
      <button className="round" onClick={toggle} aria-label={running ? "Tạm dừng" : "Bắt đầu"} title={running ? "Tạm dừng" : "Bắt đầu"}>
        <Icon name={running ? "pause" : "play"} size={16} />
      </button>
      <div>
        <b>{formatClock(secondsLeft)}</b>
        <small>{mode === "focus" ? "TẬP TRUNG" : "NGHỈ NGƠI"}</small>
      </div>
      <button className="ghost-ic" onClick={reset} aria-label="Đặt lại" title="Đặt lại">
        <Icon name="reset" size={16} />
      </button>
      <button className="ghost-ic" onClick={() => closePanel("timer")} aria-label="Ẩn đồng hồ" title="Ẩn đồng hồ">
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}
