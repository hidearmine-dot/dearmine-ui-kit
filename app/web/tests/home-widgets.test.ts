import { describe, expect, it } from "vitest";
import { vnClock } from "@/lib/dates";
import { HOME_WIDGETS, HOME_WIDGET_IDS, helloText, msToNextMinute, normalizeHomeWidgets, toggleHomeWidget } from "@/lib/home-widgets";

describe("giờ trang chủ", () => {
  it("giờ:phút theo giờ Việt Nam, có số 0 đứng trước, qua nửa đêm là 00", () => {
    expect(vnClock(new Date("2026-11-27T00:05:00Z"))).toBe("07:05");
    expect(vnClock(new Date("2026-11-27T16:59:59Z"))).toBe("23:59");
    expect(vnClock(new Date("2026-11-27T17:00:00Z"))).toBe("00:00");
  });
  it("ngày, lời chào, giờ đổi cùng nhau theo giờ Việt Nam", () => {
    const t = helloText(new Date("2026-11-27T08:30:00Z"));
    expect(t).toEqual({ day: "Thứ Sáu, 27 tháng 11", greet: "Chào buổi chiều", time: "15:30" });
    expect(helloText(new Date("2026-11-27T17:01:00Z")).day).toBe("Thứ Bảy, 28 tháng 11");
  });
  it("hẹn lần đổi kế tiếp đúng lúc sang phút mới", () => {
    expect(msToNextMinute(Date.UTC(2026, 10, 27, 8, 30, 0))).toBe(60_000);
    expect(msToNextMinute(Date.UTC(2026, 10, 27, 8, 30, 45, 500))).toBe(14_500);
  });
});

describe("tiện ích trang chủ", () => {
  it("mặc định không bật gì; dữ liệu hỏng cũng về mặc định", () => {
    expect(normalizeHomeWidgets(undefined)).toEqual([]);
    expect(normalizeHomeWidgets("timer")).toEqual([]);
    expect(normalizeHomeWidgets(null)).toEqual([]);
  });
  it("bỏ mã lạ, bỏ trùng, xếp theo thứ tự chuẩn", () => {
    expect(normalizeHomeWidgets(["jar", "x", "timer", "timer", 3])).toEqual(["timer", "jar"]);
  });
  it("bật / tắt từng cái", () => {
    const one = toggleHomeWidget([], "today");
    expect(one).toEqual(["today"]);
    const two = toggleHomeWidget(one, "timer");
    expect(two).toEqual(["timer", "today"]);
    expect(toggleHomeWidget(two, "today")).toEqual(["timer"]);
  });
  it("bảng chọn có đủ mọi tiện ích, mỗi cái một lần; vòng tuần luôn hiện nên không nằm trong bảng", () => {
    expect(HOME_WIDGETS.map((w) => w.id)).toEqual([...HOME_WIDGET_IDS]);
    expect(normalizeHomeWidgets(["lead", "week", "jar"])).toEqual(["jar"]);
  });
});
