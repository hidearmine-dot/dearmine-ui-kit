/** Mili giây → "m:ss" (vd 155000 → "2:35"). Dùng cho đồng hồ lần thở. */
export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}
