import { describe, expect, it } from "vitest";
import { addDays, vnDay, vnDayStart, vnMonthStart } from "@/lib/dates";

describe("vnDay", () => {
  it("trước 17:00 UTC vẫn là cùng ngày ở Việt Nam", () => {
    expect(vnDay(new Date("2026-11-23T16:59:59Z"))).toBe("2026-11-23");
  });
  it("từ 17:00 UTC đã sang ngày hôm sau ở Việt Nam", () => {
    expect(vnDay(new Date("2026-11-23T17:00:00Z"))).toBe("2026-11-24");
  });
  it("qua ranh giới tháng và năm", () => {
    expect(vnDay(new Date("2026-11-30T17:30:00Z"))).toBe("2026-12-01");
    expect(vnDay(new Date("2026-12-31T17:00:00Z"))).toBe("2027-01-01");
    expect(vnDay(new Date("2026-12-31T16:59:59Z"))).toBe("2026-12-31");
  });
  it("ngày nhuận", () => {
    expect(vnDay(new Date("2028-02-28T17:00:00Z"))).toBe("2028-02-29");
  });
});

describe("vnDayStart", () => {
  it("00:00 giờ Việt Nam = 17:00 UTC hôm trước", () => {
    expect(vnDayStart("2026-11-24").toISOString()).toBe("2026-11-23T17:00:00.000Z");
  });
  it("đi vòng: ngày của mốc đầu ngày là chính ngày đó, một mili giây trước là hôm trước", () => {
    const start = vnDayStart("2026-03-01");
    expect(vnDay(start)).toBe("2026-03-01");
    expect(vnDay(new Date(start.getTime() - 1))).toBe("2026-02-28");
  });
  it("chuỗi sai dạng → ném lỗi", () => {
    expect(() => vnDayStart("24/11/2026")).toThrow();
    expect(() => vnDayStart("")).toThrow();
  });
});

describe("vnMonthStart", () => {
  it("giữa tháng → 00:00 ngày 1 giờ Việt Nam", () => {
    expect(vnMonthStart(new Date("2026-11-23T05:00:00Z")).toISOString()).toBe("2026-10-31T17:00:00.000Z");
  });
  it("tối ngày cuối tháng theo UTC đã là tháng mới ở Việt Nam", () => {
    expect(vnMonthStart(new Date("2026-11-30T18:00:00Z")).toISOString()).toBe("2026-11-30T17:00:00.000Z");
  });
  it("đúng khoảnh khắc đầu tháng thuộc về tháng mới", () => {
    expect(vnMonthStart(new Date("2026-12-31T17:00:00Z")).toISOString()).toBe("2026-12-31T17:00:00.000Z");
    expect(vnMonthStart(new Date("2026-12-31T16:59:59Z")).toISOString()).toBe("2026-11-30T17:00:00.000Z");
  });
});

describe("addDays", () => {
  it("cộng, trừ qua ranh giới tháng và năm", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-11-23", 0)).toBe("2026-11-23");
  });
});
