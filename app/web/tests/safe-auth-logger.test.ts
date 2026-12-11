import { afterEach, describe, expect, it, vi } from "vitest";
import { safeAuthLogger } from "@/lib/safe-error";

// Lỗi adapter của Auth.js có dạng: { type: "AdapterError", cause: { err: <lỗi gốc> } }; lỗi gốc của Drizzle chứa câu SQL + tham số.
function adapterError() {
  const dbError = Object.assign(new Error('Failed query: insert into "sessions" params: tok_SECRET123,nguoi@congty.vn'), { code: "23505" });
  const err = new Error("Read more at https://errors.authjs.dev#adaptererror", { cause: { err: dbError, args: ["nguoi@congty.vn"] } });
  return Object.assign(err, { type: "AdapterError" });
}

afterEach(() => vi.restoreAllMocks());

describe("safeAuthLogger", () => {
  it("chỉ in loại lỗi và tên / mã lỗi gốc — không in mã phiên, email", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    safeAuthLogger.error(adapterError());
    const printed = JSON.stringify(spy.mock.calls);
    expect(spy).toHaveBeenCalledWith("[auth][error] AdapterError", { name: "Error", code: "23505" });
    expect(printed).not.toContain("SECRET123");
    expect(printed).not.toContain("nguoi@congty.vn");
  });

  it("lỗi không bọc lỗi gốc vẫn in được loại", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    safeAuthLogger.error(Object.assign(new Error("x"), { type: "OAuthCallbackError" }));
    expect(spy).toHaveBeenCalledWith("[auth][error] OAuthCallbackError", { name: "Error" });
  });

  it("cảnh báo chỉ in mã cảnh báo", () => {
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    safeAuthLogger.warn("debug-enabled");
    expect(spy).toHaveBeenCalledWith("[auth][warn] debug-enabled");
  });
});
