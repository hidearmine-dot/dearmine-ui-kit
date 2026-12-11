import { describe, expect, it } from "vitest";
import { checkResourceSource, embedForResource, resourceColorClass, shortDate } from "@/lib/resource-source";

const SLIDES = "https://docs.google.com/presentation/d/1EAYk18WDjIG-zp_0vLm3CsfQh_i8eXc67Jo2O9C6Vuc/edit";
const DOC = "https://docs.google.com/document/d/195j9eDD3ccgjQRttHhJPymLJUCOUjs-jmwTrekvdjFE/edit";
const SHEET = "https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit";
const YT = "https://www.youtube.com/watch?v=aqz-KE-bpKQ";
const FILE = "https://drive.google.com/file/d/1a2B3c4D5e6F7g8H9i0J_kLmN/view";

describe("checkResourceSource", () => {
  it.each([
    [SLIDES, "slides"],
    [DOC, "doc"],
    [SHEET, "sheet"],
    [YT, "video"],
  ] as const)("link %s tự nhận loại", (url, type) => {
    const r = checkResourceSource(url, null);
    expect(r.ok && r.type).toBe(type);
  });

  it("file Drive chưa chọn loại → bắt chọn", () => {
    const r = checkResourceSource(FILE, null);
    expect(r).toMatchObject({ ok: false, reason: "pick-type" });
  });

  it.each(["pdf", "slides", "video"] as const)("file Drive chọn %s → nhận", (type) => {
    expect(checkResourceSource(FILE, type)).toMatchObject({ ok: true, type });
  });

  it("file Drive không được là doc hay sheet", () => {
    expect(checkResourceSource(FILE, "doc")).toMatchObject({ ok: false, reason: "type-mismatch" });
    expect(checkResourceSource(FILE, "sheet")).toMatchObject({ ok: false, reason: "type-mismatch" });
  });

  it("loại không khớp link", () => {
    expect(checkResourceSource(SLIDES, "pdf")).toMatchObject({ ok: false, reason: "type-mismatch" });
    expect(checkResourceSource(YT, "slides")).toMatchObject({ ok: false, reason: "type-mismatch" });
    expect(checkResourceSource(DOC, "video")).toMatchObject({ ok: false, reason: "type-mismatch" });
  });

  it.each(["", "   ", "https://example.com/a.pdf", "javascript:alert(1)", "https://drive.google.com/file/d/ab/view", "https://evil.com/docs.google.com/document/d/195j9eDD3ccgjQRttHhJPymLJUCOUjs-jmwTrekvdjFE"])(
    "link sai %j → báo lỗi, không lưu",
    (url) => {
      expect(checkResourceSource(url, "pdf")).toMatchObject({ ok: false, reason: "invalid-link", embed: null });
      expect(checkResourceSource(url, null)).toMatchObject({ ok: false, reason: "invalid-link" });
    },
  );
});

describe("embedForResource", () => {
  it("file Drive loại video dùng khung video", () => {
    expect(embedForResource(FILE, "video")?.kind).toBe("video");
    expect(embedForResource(FILE, "pdf")?.kind).toBe("file");
  });
  it("link sai → null", () => {
    expect(embedForResource("https://example.com", "pdf")).toBeNull();
  });
});

describe("hiển thị", () => {
  it("slide dùng màu t-pptx của mockup", () => {
    expect(resourceColorClass("slides")).toBe("t-pptx");
    expect(resourceColorClass("pdf")).toBe("t-pdf");
  });
  it("ngày dd/mm", () => {
    expect(shortDate("2026-11-05")).toBe("05/11");
  });
});
