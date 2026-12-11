"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { BREATH_PHASES } from "@/data/healing";
import { vnDay } from "@/lib/dates";
import { formatElapsed } from "@/lib/format-elapsed";
import { addBreathRounds } from "@/server/actions/healing";
import { toast } from "@/stores/toast-store";

type Mode = "ready" | "run" | "rest";

/** Gửi tối đa chừng này vòng mỗi lần (khớp giới hạn của action). */
const MAX_ROUNDS_PER_SAVE = 10;

/**
 * Thở 4-7-8 với quả cầu co giãn (chuyển từ mockup/js/screens-healing.js, giữ nguyên nhịp).
 * Xong một vòng (hết pha "Thở ra") → cộng 1 vòng và lưu lên máy chủ. Rời trang thì dừng.
 * Số hiện ra: vòng của lần này (về 0 mỗi lần bấm "Bắt đầu thở") và của hôm nay (về 0 khi sang ngày mới, giờ Việt Nam).
 */
export function BreathTile({ ownerId, day, initialTodayRounds }: { ownerId: string; day: string; initialTodayRounds: number }) {
  const [mode, setMode] = useState<Mode>("ready");
  const [phase, setPhase] = useState(0);
  const [sessionRounds, setSessionRounds] = useState(0);
  const [today, setToday] = useState({ day, rounds: initialTodayRounds });
  const [sessionStartedAt, setSessionStartedAt] = useState(0);
  const [phaseStartedAt, setPhaseStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  // Số vòng đã thở mà chưa lưu được (lỗi mạng) — gửi dồn ở vòng sau
  const unsaved = useRef(0);
  const sending = useRef(false);
  // Đang trong chuỗi lưu lỗi: chỉ báo một lần, không báo lại mỗi vòng
  const failing = useRef(false);

  const fail = (message: string) => {
    if (!failing.current) toast(message);
    failing.current = true;
  };

  const saveRounds = async () => {
    const n = Math.min(unsaved.current, MAX_ROUNDS_PER_SAVE);
    if (!n || sending.current) return;
    sending.current = true;
    try {
      const res = await addBreathRounds({ ownerId, rounds: n });
      if (res.ok) {
        unsaved.current -= n;
        failing.current = false;
      } else if (res.reason === "owner") {
        // Tab dựng cho tài khoản trước: không cộng vòng sang tài khoản mới, tải lại trang
        unsaved.current = 0;
        toast(res.message);
        window.location.reload();
      } else fail(res.message);
    } catch {
      fail("Chưa lưu được số vòng thở. Mình sẽ gửi lại ở vòng sau.");
    } finally {
      sending.current = false;
    }
  };
  const saveRef = useRef(saveRounds);
  useEffect(() => {
    saveRef.current = saveRounds;
  });

  // Mỗi pha hẹn giờ sang pha kế; hết pha cuối là xong một vòng
  useEffect(() => {
    if (mode !== "run") return;
    const timer = setTimeout(() => {
      if (phase === BREATH_PHASES.length - 1) {
        // Trang mở qua nửa đêm: vòng này thuộc ngày mới (máy chủ cũng ghi vào ngày mới)
        const doneDay = vnDay();
        setToday((t) => (t.day === doneDay ? { day: doneDay, rounds: t.rounds + 1 } : { day: doneDay, rounds: 1 }));
        setSessionRounds((r) => r + 1);
        unsaved.current += 1;
        void saveRef.current();
      }
      setPhaseStartedAt(Date.now());
      setPhase((phase + 1) % BREATH_PHASES.length);
    }, BREATH_PHASES[phase].seconds * 1000);
    return () => clearTimeout(timer);
  }, [mode, phase]);

  // Đồng hồ: đếm lùi giây của pha + thời gian lần thở này (tính theo giờ thật, không cộng dồn)
  useEffect(() => {
    if (mode !== "run") return;
    const tick = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(tick);
  }, [mode]);

  // Rời trang khi còn vòng chưa lưu → thử lưu lần cuối
  useEffect(() => () => void saveRef.current(), []);

  const toggle = () => {
    const t = Date.now();
    setNow(t);
    if (mode === "run") return setMode("rest");
    setSessionStartedAt(t);
    setPhaseStartedAt(t);
    setPhase(0);
    setSessionRounds(0);
    // Trang để mở qua nửa đêm rồi mới bấm: số hôm nay bắt đầu lại từ 0
    const startDay = vnDay();
    setToday((d) => (d.day === startDay ? d : { day: startDay, rounds: 0 }));
    setMode("run");
  };

  const current = BREATH_PHASES[phase];
  const secondsLeft = Math.max(1, Math.ceil((phaseStartedAt + current.seconds * 1000 - now) / 1000));
  const elapsed = formatElapsed(now - sessionStartedAt);
  const orbStyle: CSSProperties | undefined =
    mode === "run"
      ? { transitionDuration: `${current.seconds}s`, transform: `scale(${current.scale})` }
      : mode === "rest"
        ? { transitionDuration: "1s", transform: "scale(.55)" }
        : undefined;
  const title = mode === "run" ? current.name : mode === "rest" ? "Nghỉ" : "Sẵn sàng";
  // Chỉ hiện thời gian của cả lần thở sau khi dừng.
  const hint = mode === "rest" ? `Lần này ${elapsed}` : "Một vòng 19 giây";

  return (
    <section className="glass tile breath" aria-label="Thở 4 7 8">
      <header className="breath-heading">
        <h1>Thiền theo nhịp thở</h1>
        <p>Thở 4 · 7 · 8</p>
      </header>
      {/* Bấm thẳng vào quả cầu cũng bắt đầu / dừng như nút bên dưới.
          Tên nút cố ý khác "Bắt đầu thở" / "Dừng lại" để không trùng nút chính. */}
      <button
        type="button"
        className="orb-wrap"
        onClick={toggle}
        aria-label={mode === "run" ? "Quả cầu thở, bấm để dừng" : "Quả cầu thở, bấm để bắt đầu"}
        title={mode === "run" ? "Bấm để dừng" : "Bấm để bắt đầu"}
      >
        <span className="orb" style={orbStyle} />
        <span className="orb-txt">
          {/* Chỉ đọc tên pha cho trình đọc màn hình; số giây đổi mỗi giây nên không đọc */}
          <b aria-live="polite">{title}</b>
          {mode === "run" ? (
            <small className="tick" aria-hidden="true">
              {secondsLeft}
            </small>
          ) : (
            <small>{hint}</small>
          )}
        </span>
      </button>
      <ol className="breath-steps" aria-label="Các bước trong một vòng thở">
        {BREATH_PHASES.map((step, index) => (
          <li key={step.name} aria-current={mode === "run" && phase === index ? "step" : undefined}>
            {step.name} <strong>{step.seconds}s</strong>
          </li>
        ))}
      </ol>
      <div className="breath-controls">
        <button className="btn" onClick={toggle}>
          {mode === "run" ? "Dừng lại" : "Bắt đầu thở"}
        </button>
        <small>
          {mode === "ready" ? (
            <>
              Hôm nay bạn đã thở <b>{today.rounds}</b> vòng
            </>
          ) : (
            <>
              Lần này <b>{sessionRounds}</b> vòng thở · hôm nay {today.rounds}
            </>
          )}
        </small>
      </div>
    </section>
  );
}
