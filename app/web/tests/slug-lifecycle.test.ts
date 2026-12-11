import { describe, expect, it } from "vitest";
import { deletedSlug, isAutoSlug, MAX_SLUG_LENGTH, slugify, uniqueSlug } from "@/lib/slug";

const ID = "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";

describe("deletedSlug — khoá xoá mềm nhả đường dẫn", () => {
  it("thêm đuôi -da-xoa-<6 ký tự đầu của id>", () => {
    expect(deletedSlug("khoa-hoc-moi", ID)).toBe("khoa-hoc-moi-da-xoa-1a2b3c");
  });

  it("khoá tạo sau dùng lại được đường dẫn cũ", () => {
    const taken = new Set([deletedSlug("khoa-hoc-moi", ID)]);
    expect(uniqueSlug("khoa-hoc-moi", taken)).toBe("khoa-hoc-moi");
  });

  it("slug dài vẫn không quá 80 ký tự, không có hai gạch ngang liền nhau", () => {
    const long = `${"a".repeat(MAX_SLUG_LENGTH - 1)}-`;
    const gone = deletedSlug(long, ID);
    expect(gone.length).toBeLessThanOrEqual(MAX_SLUG_LENGTH);
    expect(gone.endsWith("-da-xoa-1a2b3c")).toBe(true);
    expect(gone).not.toContain("--");
  });

  it("hai khoá khác id cùng slug gốc ra hai đường dẫn khác nhau", () => {
    expect(deletedSlug("ppc", ID)).not.toBe(deletedSlug("ppc", "ffffffff-5e6f-4a7b-8c9d-0e1f2a3b4c5d"));
  });
});

describe("isAutoSlug — đường dẫn còn đi theo tên không", () => {
  it("đúng bản không dấu của tên → có", () => {
    expect(isAutoSlug("khoa-hoc-moi", "Khoá học mới")).toBe(true);
    expect(isAutoSlug(slugify("PPC Amazon — từ số 0!"), "PPC Amazon — từ số 0!")).toBe(true);
  });

  it("bản có -2, -3… do trùng khoá khác → vẫn có (khoá vừa tạo ra 'khoa-hoc-moi-2')", () => {
    expect(isAutoSlug("khoa-hoc-moi-2", "Khoá học mới")).toBe(true);
    expect(isAutoSlug("khoa-hoc-moi-17", "Khoá học mới")).toBe(true);
  });

  it("Admin tự đặt → không", () => {
    expect(isAutoSlug("ppc-co-ban", "Khoá học mới")).toBe(false);
    expect(isAutoSlug("khoa-hoc-moi-ban-2", "Khoá học mới")).toBe(false);
    expect(isAutoSlug("khoa-hoc-moi-1", "Khoá học mới")).toBe(false);
    expect(isAutoSlug("khoa-hoc-moi-da-xoa-1a2b3c", "Khoá học mới")).toBe(false);
  });

  it("tên dài: bản bị cắt để chèn số vẫn nhận ra", () => {
    const title = "a".repeat(120);
    const taken = new Set([slugify(title)]);
    expect(isAutoSlug(uniqueSlug(slugify(title), taken), title)).toBe(true);
  });

  it("tên kết thúc bằng số không bị nhầm", () => {
    expect(isAutoSlug("khoa-2", "Khoá 2")).toBe(true);
    expect(isAutoSlug("khoa-2", "Khoá")).toBe(true);
    expect(isAutoSlug("khoa-3", "Khoá 2")).toBe(false);
  });
});
