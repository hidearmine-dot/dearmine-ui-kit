import { describe, expect, it } from "vitest";
import { ICON_PATHS } from "@/components/ui/icon-paths";

describe("ICON_PATHS", () => {
  it("giữ đủ 40 icon (38 + pdf, pptx) của mockup, không icon nào rỗng", () => {
    const names = Object.keys(ICON_PATHS);
    expect(names).toHaveLength(40);
    for (const name of names) {
      expect(ICON_PATHS[name as keyof typeof ICON_PATHS].length).toBeGreaterThan(0);
    }
  });

  it("pdf dùng chung nét với doc, pptx với slides", () => {
    expect(ICON_PATHS.pdf).toBe(ICON_PATHS.doc);
    expect(ICON_PATHS.pptx).toBe(ICON_PATHS.slides);
  });
});
