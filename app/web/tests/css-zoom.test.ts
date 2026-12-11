import { describe, expect, it } from "vitest";
import { effectiveZoom, zoomedTranslate } from "@/lib/css-zoom";

describe("effectiveZoom", () => {
  it("đọc hệ số zoom thực của phần tử", () => {
    expect(effectiveZoom({ currentCSSZoom: 1.12 } as unknown as EventTarget)).toBe(1.12);
  });
  it("trình duyệt chưa hỗ trợ, giá trị lạ, không có phần tử → 1", () => {
    expect(effectiveZoom(null)).toBe(1);
    expect(effectiveZoom({} as EventTarget)).toBe(1);
    expect(effectiveZoom({ currentCSSZoom: 0 } as unknown as EventTarget)).toBe(1);
    expect(effectiveZoom({ currentCSSZoom: "1.2" } as unknown as EventTarget)).toBe(1);
    expect(effectiveZoom({ currentCSSZoom: Number.NaN } as unknown as EventTarget)).toBe(1);
  });
});

describe("zoomedTranslate", () => {
  it("không kéo → không có transform", () => {
    expect(zoomedTranslate(null, 1.12)).toBeUndefined();
  });
  it("zoom 1 giữ nguyên, zoom lớn hơn thì chia lại", () => {
    expect(zoomedTranslate({ x: 10, y: -156 }, 1)).toBe("translate3d(10px, -156px, 0)");
    expect(zoomedTranslate({ x: 0, y: -156 }, 1.12)).toBe("translate3d(0px, -139px, 0)");
    expect(zoomedTranslate({ x: 124, y: 62 }, 1.24)).toBe("translate3d(100px, 50px, 0)");
  });
});
