import { describe, expect, it } from "vitest";
import { vnHour, vnLongDay, weekdayShort } from "@/lib/dates";
import {
  barHeights,
  buildLeaderboard,
  computeBadges,
  displayName,
  greeting,
  lastDays,
  minutesByDay,
  quoteOfDay,
  sortLeaderboard,
  type RankEntry,
} from "@/lib/stats-rules";

describe("ngày giờ cho trang chủ", () => {
  it("giờ Việt Nam = UTC + 7, qua nửa đêm", () => {
    expect(vnHour(new Date("2026-11-23T00:30:00Z"))).toBe(7);
    expect(vnHour(new Date("2026-11-23T17:10:00Z"))).toBe(0);
  });
  it("thứ viết tắt", () => {
    expect(weekdayShort("2026-11-23")).toBe("T2");
    expect(weekdayShort("2026-11-29")).toBe("CN");
    expect(weekdayShort("2026-11-28")).toBe("T7");
  });
  it("dòng ngày dài viết hoa chữ đầu, theo giờ VN", () => {
    expect(vnLongDay(new Date("2026-11-22T18:00:00Z"))).toMatch(/^Thứ Hai, 23 tháng 11$/);
  });
  it("lời chào theo khung giờ của mockup", () => {
    expect(greeting(6)).toBe("Chào buổi sáng");
    expect(greeting(11)).toBe("Buổi trưa an lành");
    expect(greeting(14)).toBe("Chào buổi chiều");
    expect(greeting(18)).toBe("Buổi tối dịu nhé");
    expect(greeting(0)).toBe("Chào buổi sáng");
  });
});

describe("biểu đồ 7 ngày", () => {
  it("7 ngày gần nhất, cũ trước, kết thúc hôm nay, qua ranh giới tháng", () => {
    expect(lastDays("2026-12-02")).toEqual(["2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02"]);
  });
  it("cộng phút theo ngày giờ VN, bỏ phút ngoài khoảng", () => {
    const days = lastDays("2026-11-23");
    const out = minutesByDay(
      [
        { at: new Date("2026-11-23T02:00:00Z"), minutes: 20 },
        { at: new Date("2026-11-22T17:30:00Z"), minutes: 25 }, // 00:30 ngày 23 giờ VN
        { at: new Date("2026-11-22T16:30:00Z"), minutes: 15 }, // 23:30 ngày 22 giờ VN
        { at: new Date("2026-11-10T02:00:00Z"), minutes: 99 },
      ],
      days,
    );
    expect(out).toHaveLength(7);
    expect(out[6]).toEqual({ day: "2026-11-23", label: "T2", minutes: 45 });
    expect(out[5].minutes).toBe(15);
    expect(out.reduce((s, d) => s + d.minutes, 0)).toBe(60);
  });
  it("cả tuần 0 phút → không chia cho 0, mọi cột 6%", () => {
    expect(barHeights([0, 0, 0])).toEqual([6, 6, 6]);
    expect(barHeights([])).toEqual([]);
  });
  it("cột cao nhất 100%, cột nhỏ tối thiểu 6%", () => {
    expect(barHeights([60, 30, 1, 0])).toEqual([100, 50, 6, 6]);
  });
});

const entry = (userId: string, minutes: number, coursesDone = 0, name = userId): RankEntry => ({ userId, name, department: null, minutes, coursesDone });

describe("bảng xếp hạng", () => {
  it("giờ giảm dần, hoà giờ thì khoá đã xong giảm dần", () => {
    const out = sortLeaderboard([entry("a", 60, 1), entry("b", 120, 0), entry("c", 60, 3)]);
    expect(out.map((r) => [r.userId, r.rank])).toEqual([
      ["b", 1],
      ["c", 2],
      ["a", 3],
    ]);
  });
  it("tôi trong top 10 → không có dòng Bạn riêng", () => {
    const rows = Array.from({ length: 12 }, (_, i) => entry(`u${i}`, 100 - i));
    const out = buildLeaderboard(rows, rows[3]);
    expect(out.top).toHaveLength(10);
    expect(out.me).toBeNull();
  });
  it("tôi hạng 12 → dòng Bạn mang hạng 12", () => {
    const rows = Array.from({ length: 12 }, (_, i) => entry(`u${i}`, 100 - i));
    const out = buildLeaderboard(rows, rows[11]);
    expect(out.top.some((r) => r.userId === "u11")).toBe(false);
    expect(out.me).toMatchObject({ userId: "u11", rank: 12 });
  });
  it("chưa ai học tháng này → top rỗng; tôi chưa học → dòng Bạn không có hạng", () => {
    const me = entry("me", 0, 2);
    const out = buildLeaderboard([me, entry("x", 0)], me);
    expect(out.top).toEqual([]);
    expect(out.me).toMatchObject({ userId: "me", rank: null, coursesDone: 2 });
  });
  it("tên rỗng → phần trước @ của email", () => {
    expect(displayName("  ", "minh.anh@dearmine.com")).toBe("minh.anh");
    expect(displayName("Minh Anh", "x@y.z")).toBe("Minh Anh");
    expect(displayName(null, "x@y.z")).toBe("x");
  });
});

describe("huy hiệu", () => {
  const none = { coursesDone: 0, bestStreak: 0, sharedResources: 0, breathRounds: 0, monthMinutes: 0 };
  it("chưa làm gì → không huy hiệu nào", () => {
    expect(computeBadges(none).every((b) => !b.earned)).toBe(true);
    expect(computeBadges(none)).toHaveLength(5);
  });
  it("đúng ngưỡng là đạt, thiếu một chút là chưa", () => {
    const at = computeBadges({ coursesDone: 1, bestStreak: 7, sharedResources: 1, breathRounds: 10, monthMinutes: 600 });
    expect(at.every((b) => b.earned)).toBe(true);
    const below = computeBadges({ coursesDone: 0, bestStreak: 6, sharedResources: 0, breathRounds: 9, monthMinutes: 599 });
    expect(below.every((b) => !b.earned)).toBe(true);
  });
});

describe("lời nhắn hôm nay", () => {
  it("theo ngày trong tháng, vòng lại khi hết câu", () => {
    const q = ["a", "b", "c"];
    expect(quoteOfDay(q, "2026-11-01")).toBe("b");
    expect(quoteOfDay(q, "2026-11-03")).toBe("a");
  });
});
