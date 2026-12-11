import { describe, expect, it } from "vitest";
import { toEmbed } from "@/lib/embed-url";

// Mọi dòng trong bảng "Xử lý link" (docs/system-architecture.md) + các ca sai.
const YT = "https://www.youtube-nocookie.com/embed/";
const SLIDES = "1EAYk18WDjIG-zp_0vLm3CsfQh_i8eXc67Jo2O9C6Vuc";
const DOC = "195j9eDD3ccgjQRttHhJPymLJUCOUjs-jmwTrekvdjFE";
const SHEET = "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms";
const FILE = "1a2B3c4D5e6F7g8H9i0J_kLmN";

describe("toEmbed — YouTube", () => {
  it.each([
    ["https://www.youtube.com/watch?v=aqz-KE-bpKQ", "aqz-KE-bpKQ"],
    ["youtube.com/watch?v=aqz-KE-bpKQ&feature=share", "aqz-KE-bpKQ"],
    ["https://m.youtube.com/watch?v=aqz-KE-bpKQ", "aqz-KE-bpKQ"],
    ["https://youtu.be/aqz-KE-bpKQ?si=abc", "aqz-KE-bpKQ"],
    ["https://www.youtube.com/shorts/aqz-KE-bpKQ", "aqz-KE-bpKQ"],
    ["https://www.youtube.com/live/aqz-KE-bpKQ", "aqz-KE-bpKQ"],
    ["https://music.youtube.com/watch?v=aqz-KE-bpKQ", "aqz-KE-bpKQ"],
  ])("video lẻ %s", (raw, id) => {
    expect(toEmbed(raw)).toEqual({ kind: "video", embedUrl: `${YT}${id}?rel=0`, openUrl: `https://www.youtube.com/watch?v=${id}` });
  });

  it("danh sách phát", () => {
    expect(toEmbed("https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG")).toEqual({
      kind: "video",
      embedUrl: `${YT}videoseries?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG`,
      openUrl: "https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG",
    });
  });

  it("video trong danh sách phát (&list=)", () => {
    expect(toEmbed("https://www.youtube.com/watch?v=aqz-KE-bpKQ&list=PL1234567")?.embedUrl).toBe(`${YT}aqz-KE-bpKQ?list=PL1234567`);
  });
});

describe("toEmbed — Google", () => {
  it("Slides", () => {
    expect(toEmbed(`https://docs.google.com/presentation/d/${SLIDES}/edit#slide=id.p`)).toEqual({
      kind: "slides",
      embedUrl: `https://docs.google.com/presentation/d/${SLIDES}/embed?start=false&loop=false`,
      openUrl: `https://docs.google.com/presentation/d/${SLIDES}/edit`,
    });
  });

  it("Docs", () => {
    expect(toEmbed(`docs.google.com/document/d/${DOC}/edit?usp=sharing`)).toEqual({
      kind: "doc",
      embedUrl: `https://docs.google.com/document/d/${DOC}/preview`,
      openUrl: `https://docs.google.com/document/d/${DOC}/edit`,
    });
  });

  it("Sheets", () => {
    expect(toEmbed(`https://docs.google.com/spreadsheets/d/${SHEET}/edit#gid=0`)).toEqual({
      kind: "sheet",
      embedUrl: `https://docs.google.com/spreadsheets/d/${SHEET}/preview`,
      openUrl: `https://docs.google.com/spreadsheets/d/${SHEET}/edit`,
    });
  });

  it.each([`https://drive.google.com/file/d/${FILE}/view?usp=sharing`, `https://drive.google.com/open?id=${FILE}`, `http://www.drive.google.com/file/d/${FILE}`])(
    "file Drive %s",
    (raw) => {
      expect(toEmbed(raw)).toEqual({
        kind: "file",
        embedUrl: `https://drive.google.com/file/d/${FILE}/preview`,
        openUrl: `https://drive.google.com/file/d/${FILE}/view`,
      });
    },
  );
});

describe("toEmbed — từ chối", () => {
  it.each([
    ["chuỗi rỗng", ""],
    ["chỉ có khoảng trắng", "   "],
    ["không phải link", "xin chào"],
    ["javascript:", "javascript:alert(1)"],
    ["javascript: viết hoa", "JavaScript:alert(document.cookie)"],
    ["data:", "data:text/html,<script>alert(1)</script>"],
    ["máy chủ lạ", "https://vimeo.com/123456789"],
    ["máy chủ giả mạo", "https://docs.google.com.evil.com/document/d/195j9eDD3ccgjQRttHhJPymLJUCOUjs/edit"],
    ["miền con lạ", "https://evil.docs.google.com/document/d/195j9eDD3ccgjQRttHhJPymLJUCOUjs/edit"],
    ["YouTube giả mạo", "https://youtube.com.evil.com/watch?v=aqz-KE-bpKQ"],
    ["ID có ký tự lạ", "https://docs.google.com/document/d/abc<script>def/edit"],
    ["ID có dấu chấm", "https://drive.google.com/file/d/abc.def.ghi/view"],
    ["ID quá ngắn", "https://docs.google.com/document/d/abc/edit"],
    ["ID quá dài", `https://docs.google.com/document/d/${"a".repeat(129)}/edit`],
    ["video ID lạ", "https://www.youtube.com/watch?v=<script>"],
    ["Docs không có ID", "https://docs.google.com/document/u/0/"],
    ["Docs đã xuất bản (/d/e/…)", "https://docs.google.com/presentation/d/e/2PACX-1vR/pub"],
    ["loại Docs lạ", `https://docs.google.com/forms/d/${DOC}/edit`],
    ["thư mục Drive", `https://drive.google.com/drive/folders/${FILE}`],
    ["giao thức ftp", `ftp://drive.google.com/file/d/${FILE}/view`],
    ["có tên đăng nhập", `https://user:pass@docs.google.com/document/d/${DOC}/edit`],
    ["có cổng lạ", `https://docs.google.com:8443/document/d/${DOC}/edit`],
    ["trang chủ YouTube", "https://www.youtube.com/"],
  ])("%s", (_name, raw) => {
    expect(toEmbed(raw)).toBeNull();
  });
});
