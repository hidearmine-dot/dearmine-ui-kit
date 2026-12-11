// Ngày và mốc thời gian theo giờ Việt Nam. Mọi phép tính "hôm nay", "tháng này" trong app đi qua file này,
// không dùng giờ của máy chủ (VPS thường chạy UTC).

export const VN_TIME_ZONE = "Asia/Ho_Chi_Minh";

// Việt Nam cố định UTC+7, không đổi giờ mùa hè.
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: VN_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

/** Ngày theo giờ Việt Nam của một thời điểm, dạng "YYYY-MM-DD" (khớp cột `date` trong cơ sở dữ liệu). */
export function vnDay(at: Date = new Date()): string {
  return dayFormat.format(at);
}

function parseDay(day: string): [number, number, number] {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) throw new Error(`Ngày sai dạng (cần YYYY-MM-DD): ${day}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

/** Thời điểm 00:00 giờ Việt Nam của một ngày "YYYY-MM-DD". */
export function vnDayStart(day: string): Date {
  const [y, mo, d] = parseDay(day);
  return new Date(Date.UTC(y, mo - 1, d) - VN_OFFSET_MS);
}

/** Thời điểm 00:00 giờ Việt Nam của ngày đầu tháng chứa `at`. */
export function vnMonthStart(at: Date = new Date()): Date {
  const [y, mo] = parseDay(vnDay(at));
  return new Date(Date.UTC(y, mo - 1, 1) - VN_OFFSET_MS);
}

/** Cộng (hoặc trừ, khi `days` âm) số ngày vào một ngày "YYYY-MM-DD". */
export function addDays(day: string, days: number): string {
  const [y, mo, d] = parseDay(day);
  return new Date(Date.UTC(y, mo - 1, d) + days * DAY_MS).toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" → "dd/mm". */
export function shortDay(day: string): string {
  return `${day.slice(8, 10)}/${day.slice(5, 7)}`;
}

/** "YYYY-MM-DD" → "dd/mm/yyyy". */
export function fullDay(day: string): string {
  return `${shortDay(day)}/${day.slice(0, 4)}`;
}

const clockFormat = new Intl.DateTimeFormat("en-GB", { timeZone: VN_TIME_ZONE, hour: "2-digit", minute: "2-digit", hour12: false });

/** Một thời điểm theo giờ Việt Nam: "HH:mm dd/mm/yyyy". */
export function vnDateTime(at: Date): string {
  return `${clockFormat.format(at)} ${fullDay(vnDay(at))}`;
}

/** Giờ (0–23) theo giờ Việt Nam — cho lời chào sáng / trưa / chiều / tối. */
export function vnHour(at: Date = new Date()): number {
  return new Date(at.getTime() + VN_OFFSET_MS).getUTCHours();
}

const WEEKDAY_SHORT = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"] as const;

/** Thứ viết tắt của một ngày "YYYY-MM-DD": "T2" … "T7", "CN". */
export function weekdayShort(day: string): string {
  const [y, mo, d] = parseDay(day);
  return WEEKDAY_SHORT[new Date(Date.UTC(y, mo - 1, d)).getUTCDay()];
}

/** Ngày trong tháng (1–31) của một ngày "YYYY-MM-DD". */
export const dayOfMonth = (day: string) => parseDay(day)[2];
/** Tháng (1–12) của một ngày "YYYY-MM-DD". */
export const monthOf = (day: string) => parseDay(day)[1];

const longDayFormat = new Intl.DateTimeFormat("vi-VN", { timeZone: VN_TIME_ZONE, weekday: "long", day: "numeric", month: "long" });

/** "Thứ Hai, 23 tháng 11" theo giờ Việt Nam (dòng nhỏ trên lời chào ở trang chủ). */
export function vnLongDay(at: Date = new Date()): string {
  const text = longDayFormat.format(at);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Giờ:phút theo giờ Việt Nam, "07:05" / "23:59" (đồng hồ lớn ở trang chủ).
 * Tính tay thay vì Intl để máy chủ và trình duyệt ra đúng một chuỗi (không lệch "24:00" giữa các trình duyệt).
 */
export function vnClock(at: Date = new Date()): string {
  const local = new Date(at.getTime() + VN_OFFSET_MS);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`;
}

const MINUTE_MS = 60 * 1000;

/** Cách đây bao lâu, viết kiểu trò chuyện: "Vừa xong", "5 phút trước", "3 giờ trước", "Hôm qua", rồi ngày tháng. */
export function timeAgo(at: Date, now: Date = new Date()): string {
  const minutes = Math.floor((now.getTime() - at.getTime()) / MINUTE_MS);
  if (minutes < 1) return "Vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} giờ trước`;
  if (vnDay(at) === addDays(vnDay(now), -1)) return "Hôm qua";
  return fullDay(vnDay(at));
}
