"use client";

import { useState, type CSSProperties } from "react";
import { QUOTES } from "@/data/quotes";

type SlipStyle = CSSProperties & Record<"--r" | "--x" | "--y" | "--c", string>;

/** 7 mẩu giấy trong hũ — vị trí, góc nghiêng, màu tính cố định như mockup. */
const SLIPS: SlipStyle[] = [0, 1, 2, 3, 4, 5, 6].map((i) => ({
  "--r": `${((i * 47) % 60) - 30}deg`,
  "--x": `${12 + ((i * 29) % 62)}%`,
  "--y": `${18 + ((i * 37) % 58)}%`,
  "--c": ["#f3b56c", "#e99c8c", "#a3cba6", "#f7efe4"][i % 4],
}));

/** Hũ lời nhắn: rút ngẫu nhiên một câu trong data/quotes.ts. Không lưu gì. */
export function MessageJar() {
  const [quote, setQuote] = useState<string | null>(null);
  // Đổi key mỗi lần rút để thẻ chạy lại hiệu ứng lật
  const [draws, setDraws] = useState(0);

  const draw = () => {
    setQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
    setDraws((n) => n + 1);
  };

  return (
    <section className="glass tile jarc">
      <div className="eyebrow">Hũ lời nhắn</div>
      <div className="jarbox" aria-hidden="true">
        <div className="lid" />
        <div className="glassjar">
          {SLIPS.map((style, i) => (
            <i key={i} style={style} />
          ))}
        </div>
      </div>
      <p key={draws} className={`card${quote ? " flip" : ""}`} aria-live="polite">
        {quote ? `“${quote}”` : "Bấm để rút một lời nhắn cho mình."}
      </p>
      <button className="btn line" onClick={draw}>
        Rút một thẻ
      </button>
    </section>
  );
}
