import { describe, expect, it } from "vitest";
import { CLEAN_SYNC, decideSync, isBaseCurrent, isSameOwner, LEGACY_SYNC, metaAfterSave, notesVersion, toSyncedNote } from "@/lib/space-sync";

describe("chốt bản gốc khi lưu (isBaseCurrent, notesVersion)", () => {
  it("chỉ ghi khi trình duyệt dựa trên đúng bản hiện tại của máy chủ", () => {
    expect(isBaseCurrent(1000, 1000)).toBe(true);
    expect(isBaseCurrent(0, 0)).toBe(true);
    // Máy khác vừa thêm tờ mới → bản máy chủ đã đổi → không cho thay cả danh sách
    expect(isBaseCurrent(1000, 2000)).toBe(false);
    // Máy khác vừa xoá hết → không cho ghi đè bằng danh sách cũ
    expect(isBaseCurrent(1000, 0)).toBe(false);
    // Trình duyệt chưa từng thấy bản nào mà máy chủ đã có → không ghi đè
    expect(isBaseCurrent(0, 1000)).toBe(false);
  });
  it("phiên bản ghi chú = updated_at lớn nhất, không còn tờ nào = 0", () => {
    expect(notesVersion([])).toBe(0);
    expect(notesVersion([new Date(1000), new Date(3000), new Date(2000)])).toBe(3000);
  });
});

describe("metaAfterSave", () => {
  const meta = { dirty: true, changedAt: 500, serverAt: 100 };
  it("lưu được → hết chưa lưu, nhận mốc mới", () => {
    expect(metaAfterSave(meta, 500, { ok: true, updatedAt: 900 })).toEqual({ dirty: false, changedAt: 500, serverAt: 900 });
  });
  it("đổi thêm trong lúc đang gửi → vẫn chưa lưu, nhưng dựa trên mốc mới", () => {
    expect(metaAfterSave(meta, 400, { ok: true, updatedAt: 900 })).toEqual({ dirty: true, changedAt: 500, serverAt: 900 });
  });
  it("xung đột → lấy bản máy chủ, hết chưa lưu", () => {
    expect(metaAfterSave(meta, 500, { ok: false, reason: "conflict", updatedAt: 700, data: [], message: "" })).toEqual({ ...CLEAN_SYNC, serverAt: 700 });
  });
  it("lỗi khác → giữ nguyên để gửi lại", () => {
    expect(metaAfterSave(meta, 500, { ok: false, reason: "error", message: "" })).toEqual(meta);
  });
});

describe("decideSync — so theo bản gốc, không so giờ máy", () => {
  it("trình duyệt mới, máy chủ chưa có gì → không làm gì", () => {
    expect(decideSync(CLEAN_SYNC, 0)).toBe("none");
  });
  it("trình duyệt mới, máy chủ đã có bản → lấy bản máy chủ", () => {
    expect(decideSync(CLEAN_SYNC, 1_700_000_000_000)).toBe("apply-server");
  });
  it("không đổi gì từ lần đồng bộ trước, máy chủ vẫn y nguyên → không làm gì", () => {
    expect(decideSync({ dirty: false, changedAt: 5, serverAt: 1000 }, 1000)).toBe("none");
  });
  it("máy khác vừa lưu bản mới → lấy bản máy chủ", () => {
    expect(decideSync({ dirty: false, changedAt: 5, serverAt: 1000 }, 2000)).toBe("apply-server");
  });
  it("máy khác xoá hết ghi chú (máy chủ về 0) → lấy bản rỗng của máy chủ", () => {
    expect(decideSync({ dirty: false, changedAt: 5, serverAt: 1000 }, 0)).toBe("apply-server");
  });
  it("máy này có thay đổi chưa lưu, máy chủ vẫn đúng bản gốc → đẩy lên", () => {
    expect(decideSync({ dirty: true, changedAt: 3000, serverAt: 1000 }, 1000)).toBe("push-local");
  });
  it("đồng hồ máy này chạy chậm hơn máy chủ (changedAt < serverAt) nhưng bản gốc khớp → vẫn đẩy bản máy này", () => {
    expect(decideSync({ dirty: true, changedAt: 500, serverAt: 1000 }, 1000)).toBe("push-local");
  });
  it("máy khác đã lưu sau bản gốc → máy chủ thắng, dù đồng hồ máy này chạy nhanh (changedAt > serverAt)", () => {
    expect(decideSync({ dirty: true, changedAt: 9_999, serverAt: 1000 }, 2000)).toBe("apply-server");
    expect(decideSync({ dirty: true, changedAt: 1500, serverAt: 1000 }, 2000)).toBe("apply-server");
  });
  it("máy khác xoá hết (máy chủ về 0) trong khi máy này còn thay đổi chưa lưu → máy chủ thắng", () => {
    expect(decideSync({ dirty: true, changedAt: 3000, serverAt: 1000 }, 0)).toBe("apply-server");
  });
  it("dữ liệu từ trước khi có đồng bộ: máy chủ trống → đẩy lên; máy chủ đã có → máy chủ thắng", () => {
    expect(decideSync(LEGACY_SYNC, 0)).toBe("push-local");
    expect(decideSync(LEGACY_SYNC, 1_700_000_000_000)).toBe("apply-server");
  });
});

describe("isSameOwner", () => {
  it("chưa gắn với ai hoặc đúng người → dùng tiếp; người khác → bỏ", () => {
    expect(isSameOwner(null, "u1")).toBe(true);
    expect(isSameOwner("u1", "u1")).toBe(true);
    expect(isSameOwner("u2", "u1")).toBe(false);
  });
});

describe("toSyncedNote", () => {
  const base = { text: "a", x: 10, y: 20, w: 280, h: 250, color: "", open: true };
  it("làm tròn toạ độ, giữ chữ và trạng thái", () => {
    expect(toSyncedNote({ ...base, x: 10.6, y: 19.4 })).toEqual({ ...base, x: 11, y: 19 });
  });
  it("chặn cỡ quá nhỏ / số không hợp lệ, màu lạ về mặc định", () => {
    const n = toSyncedNote({ ...base, w: 3, h: Number.NaN, color: "red" });
    expect(n.w).toBe(40);
    expect(n.h).toBe(40);
    expect(n.color).toBe("");
  });
});
