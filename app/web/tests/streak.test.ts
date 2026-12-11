import { describe, expect, it } from "vitest";
import { activeDays, countStreak, longestStreak } from "@/lib/streak";

const TODAY = "2026-11-23";

describe("countStreak", () => {
  it("rỗng → 0", () => {
    expect(countStreak([], TODAY)).toBe(0);
  });
  it("ba ngày liên tiếp tính tới hôm nay → 3", () => {
    expect(countStreak(["2026-11-21", "2026-11-22", "2026-11-23"], TODAY)).toBe(3);
  });
  it("hôm nay chưa học: đếm từ hôm qua, chuỗi chưa mất", () => {
    expect(countStreak(["2026-11-20", "2026-11-21", "2026-11-22"], TODAY)).toBe(3);
  });
  it("hôm nay và hôm qua đều chưa học → 0", () => {
    expect(countStreak(["2026-11-20", "2026-11-21"], TODAY)).toBe(0);
  });
  it("đứt quãng: chỉ đếm đoạn sát hôm nay", () => {
    expect(countStreak(["2026-11-18", "2026-11-19", "2026-11-20", "2026-11-22", "2026-11-23"], TODAY)).toBe(2);
    // xoá ngày giữa của 3 ngày liên tiếp → còn 1
    expect(countStreak(["2026-11-21", "2026-11-23"], TODAY)).toBe(1);
  });
  it("ngày lặp lại không làm tăng chuỗi", () => {
    expect(countStreak(["2026-11-23", "2026-11-23", "2026-11-22"], TODAY)).toBe(2);
  });
  it("qua ranh giới tháng và năm", () => {
    expect(countStreak(["2026-12-30", "2026-12-31", "2027-01-01"], "2027-01-01")).toBe(3);
    expect(countStreak(["2026-11-30", "2026-12-01"], "2026-12-01")).toBe(2);
  });
  it("ngày trong tương lai không được tính", () => {
    expect(countStreak(["2026-11-24"], TODAY)).toBe(0);
  });
});

describe("activeDays — ranh giới nửa đêm giờ Việt Nam", () => {
  it("23:59 và 00:01 giờ VN là hai ngày, dù cùng một ngày UTC", () => {
    const late = new Date("2026-11-22T16:59:00Z"); // 23:59 ngày 22 giờ VN
    const early = new Date("2026-11-22T17:01:00Z"); // 00:01 ngày 23 giờ VN
    const days = activeDays([late, early]);
    expect([...days].sort()).toEqual(["2026-11-22", "2026-11-23"]);
    expect(countStreak(days, TODAY)).toBe(2);
  });
  it("01:00 sáng giờ VN thuộc hôm nay, không phải hôm qua như giờ UTC", () => {
    const days = activeDays([new Date("2026-11-22T18:00:00Z")]);
    expect([...days]).toEqual(["2026-11-23"]);
  });
  it("hai mốc cùng một ngày VN → một ngày", () => {
    expect(activeDays([new Date("2026-11-23T01:00:00Z"), new Date("2026-11-23T15:00:00Z")]).size).toBe(1);
  });
});

describe("longestStreak", () => {
  it("rỗng → 0; một ngày → 1", () => {
    expect(longestStreak([])).toBe(0);
    expect(longestStreak(["2026-11-01"])).toBe(1);
  });
  it("lấy đoạn dài nhất, không cần sát hôm nay, không cần sắp sẵn", () => {
    const days = ["2026-11-20", "2026-11-05", "2026-11-03", "2026-11-04", "2026-11-06", "2026-11-21", "2026-11-04"];
    expect(longestStreak(days)).toBe(4);
  });
});
