// Tiếng nền sinh bằng WebAudio (không cần file) — chuyển nguyên từ mockup/js/widgets.js.
// Một đoạn nhiễu trắng 2 giây lặp lại, mỗi tiếng đi qua một bộ lọc riêng; sóng và gió có dao động âm lượng chậm.
import { AMBIENT_SOUNDS } from "@/data/ambient-sounds";

let ctx: AudioContext | null = null;
const gains: Record<string, GainNode> = {};
/** Mức đang đặt của từng tiếng — để biết khi nào tất cả về 0 thì tạm dừng WebAudio cho đỡ tốn CPU. */
const levels: Record<string, number> = {};
let suspendTimer: ReturnType<typeof setTimeout> | undefined;
/** Đợi tiếng nhỏ dần hết (setTargetAtTime 0,15 giây) rồi mới tạm dừng, để không bị "bụp". */
const SUSPEND_AFTER_MS = 800;

/** Mọi tiếng đã về 0 → tạm dừng bộ xử lý âm thanh (vòng nhiễu trắng vẫn chạy nếu không dừng). */
function suspendIfSilent() {
  clearTimeout(suspendTimer);
  if (!ctx || Object.values(levels).some((v) => v > 0)) return;
  const c = ctx;
  suspendTimer = setTimeout(() => {
    if (c.state === "running" && !Object.values(levels).some((v) => v > 0)) void c.suspend();
  }, SUSPEND_AFTER_MS);
}

function boot(): AudioContext {
  if (ctx) return ctx;
  const c = new AudioContext();
  const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  for (const s of AMBIENT_SOUNDS) {
    if (!s.filter) continue;
    const src = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain(), out = c.createGain();
    src.buffer = buf;
    src.loop = true;
    flt.type = s.filter[0];
    flt.frequency.value = s.filter[1];
    g.gain.value = 0;
    src.connect(flt).connect(g).connect(out).connect(c.destination);
    src.start();
    if (s.lfo) {
      const o = c.createOscillator(), og = c.createGain();
      o.frequency.value = s.lfo;
      og.gain.value = 0.45;
      out.gain.value = 0.55;
      o.connect(og).connect(out.gain);
      o.start();
    }
    gains[s.id] = g;
  }
  ctx = c;
  return c;
}

/** Đặt mức một tiếng nền (0 → 1). Trả false nếu trình duyệt không phát được. */
export function setAmbientLevel(id: string, v: number): boolean {
  try {
    const c = boot();
    levels[id] = v;
    if (v > 0) {
      clearTimeout(suspendTimer);
      if (c.state === "suspended") void c.resume();
    }
    gains[id]?.gain.setTargetAtTime(v * 0.5, c.currentTime, 0.15);
    suspendIfSilent();
    return true;
  } catch {
    return false;
  }
}

/** Đặt mọi tiếng nền về 0 ngay (không dùng bộ đệm phục hồi dần như `setAmbientLevel`). Chưa bật WebAudio thì không làm gì. */
export function silenceAllAmbient(): void {
  if (!ctx) return;
  for (const g of Object.values(gains)) {
    g.gain.cancelScheduledValues(ctx.currentTime);
    g.gain.setValueAtTime(0, ctx.currentTime);
  }
  for (const id of Object.keys(levels)) levels[id] = 0;
  suspendIfSilent();
}

/** Đã bật WebAudio chưa (trình duyệt chỉ cho bật sau một lần bấm / gõ). */
export const ambientStarted = () => ctx !== null;
