import { describe, expect, it } from "vitest";
import { parseYoutube, toEmbed, youtubeEmbedSrc } from "@/lib/embed-url";
import { contentSecurityPolicy, FRAME_SOURCES, securityHeaders } from "../security-headers";

/** Tách chuỗi CSP thành bảng: tên chỉ thị → danh sách nguồn. */
function parse(csp: string): Map<string, string[]> {
  return new Map(
    csp.split(";").map((part) => {
      const [name, ...sources] = part.trim().split(/\s+/);
      return [name, sources] as const;
    }),
  );
}

describe("contentSecurityPolicy — bản chạy thật", () => {
  const csp = parse(contentSecurityPolicy(false));

  it("khung nhúng chỉ gồm đúng ba nguồn đã chốt", () => {
    expect(csp.get("frame-src")).toEqual(["https://www.youtube-nocookie.com", "https://docs.google.com", "https://drive.google.com"]);
  });

  it("không cho trang khác nhúng app, không cho plugin, không cho đổi base", () => {
    expect(csp.get("frame-ancestors")).toEqual(["'none'"]);
    expect(csp.get("object-src")).toEqual(["'none'"]);
    expect(csp.get("base-uri")).toEqual(["'self'"]);
  });

  it("không bật eval và không cho script từ nguồn ngoài", () => {
    expect(csp.get("script-src")).toEqual(["'self'", "'unsafe-inline'"]);
    expect(csp.get("default-src")).toEqual(["'self'"]);
    expect(csp.get("connect-src")).toEqual(["'self'"]);
  });

  it("ảnh: cùng nguồn, data: và ảnh đại diện Google; nhạc và font chỉ cùng nguồn", () => {
    expect(csp.get("img-src")).toEqual(["'self'", "data:", "https://*.googleusercontent.com"]);
    expect(csp.get("media-src")).toEqual(["'self'"]);
    expect(csp.get("font-src")).toEqual(["'self'"]);
  });

  it("form chỉ gửi về app hoặc sang trang đăng nhập Google", () => {
    expect(csp.get("form-action")).toEqual(["'self'", "https://accounts.google.com"]);
  });

  it("không có ký tự xuống dòng (header HTTP một dòng) và không nguồn nào là dấu * trần", () => {
    const raw = contentSecurityPolicy(false);
    expect(raw).not.toMatch(/[\r\n]/);
    for (const sources of csp.values()) expect(sources).not.toContain("*");
  });
});

describe("contentSecurityPolicy — lúc dev", () => {
  it("chỉ khác bản chạy thật ở 'unsafe-eval' của script-src", () => {
    const dev = parse(contentSecurityPolicy(true));
    const prod = parse(contentSecurityPolicy(false));
    expect(dev.get("script-src")).toEqual(["'self'", "'unsafe-inline'", "'unsafe-eval'"]);
    dev.delete("script-src");
    prod.delete("script-src");
    expect([...dev]).toEqual([...prod]);
  });
});

describe("CSP khớp với link nhúng app sinh ra", () => {
  const samples = [
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://youtu.be/dQw4w9WgXcQ",
    "https://docs.google.com/presentation/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789/edit",
    "https://docs.google.com/document/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789/edit",
    "https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789/edit",
    "https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789/view",
  ];

  it.each(samples)("%s → khung nhúng nằm trong frame-src", (url) => {
    const embed = toEmbed(url);
    expect(embed).not.toBeNull();
    expect(FRAME_SOURCES).toContain(new URL(embed?.embedUrl ?? "").origin);
  });

  it("trình phát của 'Nhạc của tôi' cũng nằm trong frame-src", () => {
    const ref = parseYoutube("https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=PL1234567890");
    expect(ref).not.toBeNull();
    expect(FRAME_SOURCES).toContain(new URL(youtubeEmbedSrc(ref ?? { v: null, list: null })).origin);
  });
});

describe("securityHeaders", () => {
  it("có đủ các header trong system-architecture.md", () => {
    const headers = new Map(securityHeaders(false).map((h) => [h.key, h.value]));
    expect(headers.get("Content-Security-Policy")).toBe(contentSecurityPolicy(false));
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("X-Frame-Options")).toBe("DENY");
  });
});
