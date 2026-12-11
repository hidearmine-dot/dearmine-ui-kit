import { describe, expect, it } from "vitest";
import { libraryHref, parseLibraryFilter } from "@/lib/validation/library";

const F = "00000000-0000-4000-8000-0000000000f1";

describe("bộ lọc Kho học liệu trên thanh địa chỉ", () => {
  it("đọc thư mục (uuid) và loại hợp lệ", () => {
    expect(parseLibraryFilter({ folder: F, type: "pdf" })).toEqual({ folderId: F, type: "pdf" });
    expect(parseLibraryFilter({ folder: [F, "x"], type: ["video"] })).toEqual({ folderId: F, type: "video" });
  });

  it("giá trị lạ → bỏ lọc đó", () => {
    expect(parseLibraryFilter({ folder: "'; drop table", type: "exe" })).toEqual({ folderId: null, type: null });
    expect(parseLibraryFilter({})).toEqual({ folderId: null, type: null });
  });

  it("link chuyển trang giữ bộ lọc; trang 1 không ghi page", () => {
    expect(libraryHref({ folderId: null, type: null })).toBe("/library");
    expect(libraryHref({ folderId: null, type: null }, 2)).toBe("/library?page=2");
    expect(libraryHref({ folderId: F, type: "slides" }, 3)).toBe(`/library?folder=${F}&type=slides&page=3`);
    expect(libraryHref({ folderId: F, type: null }, 1)).toBe(`/library?folder=${F}`);
  });
});
