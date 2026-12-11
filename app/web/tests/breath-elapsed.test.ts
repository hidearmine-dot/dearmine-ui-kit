import { describe, expect, it } from "vitest";
import { formatElapsed } from "@/lib/format-elapsed";

describe("đồng hồ lần thở", () => {
  it("định dạng m:ss", () => {
    expect(formatElapsed(0)).toBe("0:00");
    expect(formatElapsed(9_999)).toBe("0:09");
    expect(formatElapsed(155_000)).toBe("2:35");
    expect(formatElapsed(3_600_000)).toBe("60:00");
  });

  it("không ra số âm", () => {
    expect(formatElapsed(-500)).toBe("0:00");
  });
});
