"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { GRATITUDE_COUNT, GRATITUDE_PLACEHOLDERS, HEALING_MOODS, MAX_GRATITUDE_LENGTH, moodLine } from "@/data/healing";
import { saveHealingLog } from "@/server/actions/healing";
import type { HealingToday } from "@/server/queries/healing";
import { toast } from "@/stores/toast-store";

const SAVE_DELAY_MS = 1000;
type Entry = { mood: number | null; gratitude: string[] };

/**
 * Cảm xúc hôm nay + ba điều biết ơn (hai ô kính cạnh nhau trên lưới của trang).
 * Chọn cảm xúc → lưu ngay; gõ biết ơn → lưu sau 1 giây ngừng gõ. Mỗi lần lưu ghi đè bản của hôm nay.
 */
export function HealingJournal({ initial }: { initial: HealingToday }) {
  const [mood, setMood] = useState(initial.mood);
  const [gratitude, setGratitude] = useState(() => Array.from({ length: GRATITUDE_COUNT }, (_, i) => initial.gratitude[i] ?? ""));
  const pending = useRef<Entry | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const flush = async () => {
    clearTimeout(timer.current);
    const entry = pending.current;
    if (!entry) return;
    pending.current = null;
    try {
      const res = await saveHealingLog({ ownerId: initial.ownerId, day: initial.day, ...entry });
      if (res.ok) return;
      toast(res.message);
      // Tab này dựng cho tài khoản trước đó: bỏ chữ đang gõ (không gửi sang tài khoản mới), tải lại trang.
      if (res.reason === "owner") return window.location.reload();
    } catch {
      toast("Chưa lưu được. Mình sẽ thử lại khi bạn sửa tiếp.");
    }
    // Lỗi: giữ lại để lần sửa kế tiếp gửi lại (nếu chưa có bản mới hơn)
    pending.current ??= entry;
  };
  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  });

  // Rời trang hoặc đóng tab khi còn chữ chưa lưu → lưu ngay
  useEffect(() => {
    const onLeave = () => void flushRef.current();
    window.addEventListener("pagehide", onLeave);
    return () => {
      window.removeEventListener("pagehide", onLeave);
      onLeave();
    };
  }, []);

  const pickMood = (i: number) => {
    setMood(i);
    pending.current = { mood: i, gratitude };
    void flush();
  };

  const typeGratitude = (i: number, text: string) => {
    const next = gratitude.map((g, j) => (j === i ? text : g));
    setGratitude(next);
    pending.current = { mood, gratitude: next };
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flushRef.current(), SAVE_DELAY_MS);
  };

  return (
    <>
      <section className="glass tile" aria-labelledby="feel-title">
        <h3 id="feel-title">Hôm nay bạn thấy thế nào?</h3>
        <div className="moodrow">
          {HEALING_MOODS.map((m, i) => (
            <button
              key={m.name}
              className={i === mood ? "on" : ""}
              style={{ "--c": m.color } as CSSProperties}
              aria-pressed={i === mood}
              onClick={() => pickMood(i)}
            >
              <i />
              {m.name}
            </button>
          ))}
        </div>
        <small role="status">{moodLine(mood)}</small>
      </section>
      <section className="glass tile" aria-labelledby="thx-title">
        <h3 id="thx-title">Ba điều nhỏ đáng biết ơn</h3>
        {gratitude.map((text, i) => (
          <label key={i} className="field thx">
            <span aria-hidden="true">{i + 1}</span>
            <input
              value={text}
              maxLength={MAX_GRATITUDE_LENGTH}
              placeholder={GRATITUDE_PLACEHOLDERS[i]}
              aria-label={`Điều biết ơn thứ ${i + 1}`}
              onChange={(e) => typeGratitude(i, e.target.value)}
            />
          </label>
        ))}
      </section>
    </>
  );
}
