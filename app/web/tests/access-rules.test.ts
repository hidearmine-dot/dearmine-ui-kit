import { describe, expect, it } from "vitest";
import { emailDomain, isAdminEmail, isEmailAllowed, normalizeEmail, parseList } from "@/lib/access-rules";

const rule = (email: string, over: Partial<{ allowedDomains: string[]; adminEmails: string[]; hasInvite: boolean }> = {}) =>
  isEmailAllowed({ email, allowedDomains: ["dearmine.com"], adminEmails: [], hasInvite: false, ...over });

describe("parseList", () => {
  it("tách theo dấu phẩy, bỏ khoảng trắng, đổi chữ thường, bỏ phần tử rỗng", () => {
    expect(parseList(" A@X.com, b@y.com ,, ")).toEqual(["a@x.com", "b@y.com"]);
  });
  it("biến chưa đặt hoặc rỗng → danh sách rỗng", () => {
    expect(parseList(undefined)).toEqual([]);
    expect(parseList("")).toEqual([]);
    expect(parseList("   ")).toEqual([]);
  });
});

describe("emailDomain", () => {
  it("lấy phần sau dấu @ cuối cùng", () => {
    expect(emailDomain("an@DearMine.com")).toBe("dearmine.com");
    expect(emailDomain('"a@dearmine.com"@evil.com')).toBe("evil.com");
  });
  it("email sai dạng → chuỗi rỗng", () => {
    expect(emailDomain("khong-co-a-cong")).toBe("");
    expect(emailDomain("@dearmine.com")).toBe("");
    expect(emailDomain("an@")).toBe("");
  });
});

describe("isEmailAllowed", () => {
  it("miền được phép → vào được, không phân biệt hoa thường", () => {
    expect(rule("an@dearmine.com")).toBe(true);
    expect(rule("  An@DEARMINE.com ")).toBe(true);
  });
  it("miền lạ, không lời mời → bị từ chối", () => {
    expect(rule("an@gmail.com")).toBe(false);
  });
  it("miền con và miền na ná KHÔNG được tính là miền được phép", () => {
    expect(rule("an@sub.dearmine.com")).toBe(false);
    expect(rule("an@dearmine.com.evil.com")).toBe(false);
    expect(rule("an@notdearmine.com")).toBe(false);
    expect(rule("dearmine.com@evil.com")).toBe(false);
  });
  it("có lời mời → vào được dù miền lạ", () => {
    expect(rule("an@gmail.com", { hasInvite: true })).toBe(true);
  });
  it("ALLOWED_EMAIL_DOMAINS để trống → chỉ người được mời (và Admin) vào được", () => {
    expect(rule("an@dearmine.com", { allowedDomains: [] })).toBe(false);
    expect(rule("an@dearmine.com", { allowedDomains: [], hasInvite: true })).toBe(true);
  });
  it("email trong ADMIN_EMAILS vào được khi chưa ai mời", () => {
    expect(rule("Sep@gmail.com", { allowedDomains: [], adminEmails: ["sep@gmail.com"] })).toBe(true);
    expect(rule("khac@gmail.com", { allowedDomains: [], adminEmails: ["sep@gmail.com"] })).toBe(false);
  });
  it("email sai dạng → luôn bị từ chối, kể cả khi có lời mời", () => {
    expect(rule("", { hasInvite: true })).toBe(false);
    expect(rule("khong-co-a-cong", { hasInvite: true })).toBe(false);
  });
});

describe("isAdminEmail", () => {
  it("khớp nguyên email, không phân biệt hoa thường", () => {
    expect(isAdminEmail("Sep@DearMine.com", ["sep@dearmine.com"])).toBe(true);
    expect(isAdminEmail("sep2@dearmine.com", ["sep@dearmine.com"])).toBe(false);
    expect(isAdminEmail("sep@dearmine.com", [])).toBe(false);
  });
});

describe("normalizeEmail", () => {
  it("bỏ khoảng trắng và đổi chữ thường", () => {
    expect(normalizeEmail("  An@DearMine.COM ")).toBe("an@dearmine.com");
  });
});
