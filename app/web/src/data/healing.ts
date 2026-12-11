// Dữ liệu tĩnh của Góc tịnh tâm, chép từ mockup/js/screens-healing.js.

/** 5 mức cảm xúc: chỉ số 0–4 là giá trị lưu ở cột healing_logs.mood. */
export const HEALING_MOODS: { name: string; color: string }[] = [
  { name: "Mệt", color: "#8fa3b8" },
  { name: "Hơi căng", color: "#c9a27e" },
  { name: "Bình thường", color: "#b9b3a6" },
  { name: "Ổn", color: "#a3cba6" },
  { name: "Rất vui", color: "#f3b56c" },
];

/** Nhịp thở 4-7-8: hít 4 giây, giữ 7 giây, thở ra 8 giây. `scale` là cỡ quả cầu cuối pha. */
export const BREATH_PHASES: { name: string; seconds: number; scale: number }[] = [
  { name: "Hít vào", seconds: 4, scale: 1 },
  { name: "Giữ lại", seconds: 7, scale: 1 },
  { name: "Thở ra", seconds: 8, scale: 0.55 },
];

export const GRATITUDE_COUNT = 3;
export const MAX_GRATITUDE_LENGTH = 200;
export const GRATITUDE_PLACEHOLDERS =["Một ly cà phê ngon…", "Một người đã giúp mình…", "Một việc mình làm xong…"];

/** Câu dưới hàng cảm xúc: chưa chọn / mệt hoặc hơi căng / còn lại. */
export function moodLine(mood: number | null): string {
  if (mood === null) return "Chỉ mình bạn thấy điều này.";
  return mood < 2 ? "Mệt thì nghỉ một chút nhé. Thử thở vài vòng xem sao." : "Đã ghi lại. Cảm ơn bạn đã thành thật với mình.";
}
