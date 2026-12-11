import { addDays, dayOfMonth, vnDay, weekdayShort } from "./dates";

// Hàm thuần cho trang chủ và màn Xếp hạng (docs/project-overview-pdr.md mục 8). Có test trong tests/stats-rules.test.ts.

/** Lời chào theo giờ — như hello() của mockup, nhưng tính theo giờ Việt Nam. */
export function greeting(hour: number): string {
  if (hour < 11) return "Chào buổi sáng";
  if (hour < 14) return "Buổi trưa an lành";
  if (hour < 18) return "Chào buổi chiều";
  return "Buổi tối dịu nhé";
}

/** `n` ngày gần nhất tính tới hôm nay, cũ trước mới sau. */
export function lastDays(today: string, n = 7): string[] {
  return Array.from({ length: n }, (_, i) => addDays(today, i - (n - 1)));
}

export type DayMinutes = { day: string; label: string; minutes: number };

/** Cộng phút học theo ngày (giờ Việt Nam) cho đúng các ngày `days`; ngày không học = 0. */
export function minutesByDay(rows: readonly { at: Date; minutes: number }[], days: readonly string[]): DayMinutes[] {
  const sum = new Map<string, number>(days.map((d) => [d, 0]));
  for (const r of rows) {
    const day = vnDay(r.at);
    if (sum.has(day)) sum.set(day, (sum.get(day) ?? 0) + r.minutes);
  }
  return days.map((day) => ({ day, label: weekdayShort(day), minutes: sum.get(day) ?? 0 }));
}

/** Chiều cao cột biểu đồ (%) — như mockup: tối thiểu 6%, cột cao nhất 100%. Cả tuần 0 phút → mọi cột 6% (không chia cho 0). */
export function barHeights(values: readonly number[]): number[] {
  const max = Math.max(0, ...values);
  return values.map((v) => (max > 0 ? Math.max(6, (v / max) * 100) : 6));
}

/** Tên hiện trên bảng xếp hạng: tên Google, thiếu thì lấy phần trước @ của email. */
export function displayName(name: string | null, email: string): string {
  return name?.trim() || email.split("@")[0];
}

/** Chữ cái trên avatar. */
export const initialOf = (name: string) => (name.trim()[0] ?? "?").toUpperCase();

export type RankEntry = { userId: string; name: string; department: string | null; minutes: number; coursesDone: number };
export type RankedEntry = RankEntry & { rank: number };

export const LEADERBOARD_SIZE = 10;

/** Giờ học tháng giảm dần, hoà thì số khoá đã xong giảm dần, rồi theo tên (để thứ tự không nhảy giữa các lần tải). */
export function sortLeaderboard<T extends RankEntry>(rows: readonly T[]): (T & { rank: number })[] {
  return [...rows]
    .sort((a, b) => b.minutes - a.minutes || b.coursesDone - a.coursesDone || a.name.localeCompare(b.name, "vi") || a.userId.localeCompare(b.userId))
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

/**
 * Top 10 + dòng "Bạn" khi tôi ngoài top 10. Chỉ người có giờ học trong tháng mới có hạng;
 * tôi chưa học tháng này → dòng "Bạn" không có hạng (`rank: null`).
 */
export function buildLeaderboard(rows: readonly RankEntry[], me: RankEntry): { top: RankedEntry[]; me: (RankEntry & { rank: number | null }) | null } {
  const ranked = sortLeaderboard(rows.filter((r) => r.minutes > 0));
  const top = ranked.slice(0, LEADERBOARD_SIZE);
  if (top.some((r) => r.userId === me.userId)) return { top, me: null };
  const mine = ranked.find((r) => r.userId === me.userId);
  return { top, me: mine ?? { ...me, rank: null } };
}

export type Badge = { name: string; hint: string; earned: boolean };

export type BadgeInput = { coursesDone: number; bestStreak: number; sharedResources: number; breathRounds: number; monthMinutes: number };

/** Huy hiệu tính khi mở trang, không lưu bảng riêng (docs/project-overview-pdr.md mục 8). */
export function computeBadges(s: BadgeInput): Badge[] {
  return [
    { name: "Khởi đầu", hint: "Xong khoá đầu tiên", earned: s.coursesDone >= 1 },
    { name: "Bền bỉ", hint: "7 ngày liên tiếp", earned: s.bestStreak >= 7 },
    { name: "Người chia sẻ", hint: "Đăng 1 học liệu", earned: s.sharedResources >= 1 },
    { name: "Tĩnh tâm", hint: "10 vòng thở", earned: s.breathRounds >= 10 },
    { name: "Chăm chỉ", hint: "10 giờ học trong tháng", earned: s.monthMinutes >= 10 * 60 },
  ];
}

/** Lời nhắn hôm nay: đổi theo ngày trong tháng (như mockup: `quotes[ngày % số câu]`). */
export function quoteOfDay<T>(quotes: readonly T[], today: string): T {
  return quotes[dayOfMonth(today) % quotes.length];
}
