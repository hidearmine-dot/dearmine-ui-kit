import { addDays, vnDay } from "./dates";

// Chuỗi ngày học (docs/database-schema.md "Công thức tính"). Hàm thuần nhận danh sách ngày "YYYY-MM-DD" theo giờ Việt Nam.

/** Tập ngày (giờ Việt Nam) của các mốc thời gian — một bài xong lúc 23:59 và một bài lúc 00:01 là hai ngày khác nhau. */
export function activeDays(times: Iterable<Date>): Set<string> {
  const days = new Set<string>();
  for (const at of times) days.add(vnDay(at));
  return days;
}

/**
 * Số ngày liên tiếp có hoạt động, đếm lùi từ hôm nay; hôm nay chưa có thì đếm từ hôm qua
 * (để sáng sớm chưa học, chuỗi chưa bị về 0). Hôm qua cũng không có → 0.
 */
export function countStreak(days: Iterable<string>, today: string): number {
  const set = days instanceof Set ? (days as Set<string>) : new Set(days);
  let day = set.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (set.has(day)) {
    count++;
    day = addDays(day, -1);
  }
  return count;
}

/** Chuỗi dài nhất từng có (cho huy hiệu "Bền bỉ": đã đạt rồi thì không mất khi chuỗi đứt). */
export function longestStreak(days: Iterable<string>): number {
  const sorted = [...new Set(days)].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const day of sorted) {
    run = prev !== null && addDays(prev, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    prev = day;
  }
  return best;
}
