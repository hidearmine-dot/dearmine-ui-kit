import type { CSSProperties } from "react";

/** Thanh tiến độ hồng → hổ phách (`.bar` trong base.css). */
export function ProgressBar({ percent, grow, style, label }: { percent: number; grow?: boolean; style?: CSSProperties; label?: string }) {
  return (
    <div
      className={grow ? "bar grow" : "bar"}
      style={style}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-label={label ?? "Tiến độ"}
    >
      <i style={{ width: `${percent}%` }} />
    </div>
  );
}
