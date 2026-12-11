import { describe, expect, it } from "vitest";
import { parseYoutube, youtubeEmbedSrc } from "@/lib/embed-url";

describe("parseYoutube", () => {
  it.each([
    ["https://www.youtube.com/watch?v=jfKfPfyJRdk", { v: "jfKfPfyJRdk", list: null }],
    ["youtu.be/jfKfPfyJRdk", { v: "jfKfPfyJRdk", list: null }],
    ["https://m.youtube.com/shorts/abcdef123", { v: "abcdef123", list: null }],
    ["https://www.youtube.com/live/abcdef123?si=x", { v: "abcdef123", list: null }],
    ["https://music.youtube.com/watch?v=abcdef123&list=PL123456", { v: "abcdef123", list: "PL123456" }],
    ["https://www.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG", { v: null, list: "PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG" }],
  ])("nhận %s", (raw, expected) => {
    expect(parseYoutube(raw)).toEqual(expected);
  });

  it.each(["", "không phải link", "https://vimeo.com/123456", "javascript:alert(1)", "https://youtube.com.evil.com/watch?v=abcdef123",
    "https://www.youtube.com/watch?v=<script>", "https://www.youtube.com/"])("từ chối %s", (raw) => {
    expect(parseYoutube(raw)).toBeNull();
  });

  it("sinh link nhúng không cookie, tự phát", () => {
    expect(youtubeEmbedSrc({ v: "abcdef123", list: null })).toBe("https://www.youtube-nocookie.com/embed/abcdef123?autoplay=1&rel=0");
    expect(youtubeEmbedSrc({ v: null, list: "PL123456" })).toBe("https://www.youtube-nocookie.com/embed/videoseries?autoplay=1&rel=0&list=PL123456");
  });
});
