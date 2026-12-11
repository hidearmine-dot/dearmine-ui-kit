import { describe, expect, it } from "vitest";
import { fullDay, shortDay, timeAgo, vnDateTime } from "@/lib/dates";
import { pageWindow, parsePage } from "@/lib/pagination";
import { LAST_SEEN_INTERVAL_MS, shouldTouchLastSeen, userChangeBlocker } from "@/lib/user-admin-rules";
import { inviteInput, setRoleInput, setStatusInput } from "@/lib/validation/users";

const me = "admin-1";
const admin = (id: string, status: "active" | "blocked" = "active") => ({ id, role: "admin" as const, status });
const learner = (id: string, status: "active" | "blocked" = "active") => ({ id, role: "learner" as const, status });

describe("userChangeBlocker", () => {
  it("Admin không tự hạ vai — kể cả khi còn Admin khác", () => {
    expect(userChangeBlocker({ actorId: me, target: admin(me), next: { role: "learner" }, otherActiveAdmins: 3 })).toMatch(/tự hạ vai/);
    expect(userChangeBlocker({ actorId: me, target: admin(me), next: { role: "learner" }, otherActiveAdmins: 0 })).toMatch(/tự hạ vai/);
  });
  it("Admin không tự khoá chính mình", () => {
    expect(userChangeBlocker({ actorId: me, target: admin(me), next: { status: "blocked" }, otherActiveAdmins: 3 })).toMatch(/tự khoá/);
  });
  it("không hạ vai / khoá Admin đang hoạt động cuối cùng", () => {
    expect(userChangeBlocker({ actorId: me, target: admin("admin-2"), next: { role: "learner" }, otherActiveAdmins: 0 })).toMatch(/Admin cuối cùng/);
    expect(userChangeBlocker({ actorId: me, target: admin("admin-2"), next: { status: "blocked" }, otherActiveAdmins: 0 })).toMatch(/Admin cuối cùng/);
  });
  it("còn Admin khác thì hạ vai / khoá Admin kia được", () => {
    expect(userChangeBlocker({ actorId: me, target: admin("admin-2"), next: { role: "learner" }, otherActiveAdmins: 1 })).toBeNull();
    expect(userChangeBlocker({ actorId: me, target: admin("admin-2"), next: { status: "blocked" }, otherActiveAdmins: 1 })).toBeNull();
  });
  it("Admin đang bị khoá không tính là Admin cuối cùng", () => {
    expect(userChangeBlocker({ actorId: me, target: admin("admin-2", "blocked"), next: { role: "learner" }, otherActiveAdmins: 0 })).toBeNull();
  });
  it("việc thường ngày: nâng vai, khoá và mở khoá học viên, giữ nguyên vai của mình", () => {
    expect(userChangeBlocker({ actorId: me, target: learner("u"), next: { role: "admin" }, otherActiveAdmins: 1 })).toBeNull();
    expect(userChangeBlocker({ actorId: me, target: learner("u"), next: { status: "blocked" }, otherActiveAdmins: 1 })).toBeNull();
    expect(userChangeBlocker({ actorId: me, target: learner("u", "blocked"), next: { status: "active" }, otherActiveAdmins: 1 })).toBeNull();
    expect(userChangeBlocker({ actorId: me, target: admin(me), next: { role: "admin" }, otherActiveAdmins: 0 })).toBeNull();
    expect(userChangeBlocker({ actorId: me, target: admin(me), next: { status: "active" }, otherActiveAdmins: 0 })).toBeNull();
  });
});

describe("shouldTouchLastSeen", () => {
  const now = new Date("2026-11-23T03:00:00Z");
  it("chưa có lần nào hoặc giá trị hỏng → ghi", () => {
    expect(shouldTouchLastSeen(null, now)).toBe(true);
    expect(shouldTouchLastSeen(new Date("không phải ngày"), now)).toBe(true);
  });
  it("trong 10 phút → không ghi lại; đủ 10 phút → ghi", () => {
    expect(shouldTouchLastSeen(new Date(now.getTime() - 1000), now)).toBe(false);
    expect(shouldTouchLastSeen(new Date(now.getTime() - LAST_SEEN_INTERVAL_MS + 1), now)).toBe(false);
    expect(shouldTouchLastSeen(new Date(now.getTime() - LAST_SEEN_INTERVAL_MS), now)).toBe(true);
  });
  it("đồng hồ lệch về tương lai → không ghi dồn dập", () => {
    expect(shouldTouchLastSeen(new Date(now.getTime() + 60_000), now)).toBe(false);
  });
});

describe("dữ liệu màn người dùng", () => {
  const uuid = "5f0c2d4e-8b1a-4c3d-9e2f-1a2b3c4d5e6f";
  it("email mời đổi sang chữ thường, bỏ khoảng trắng", () => {
    expect(inviteInput.parse({ email: "  Minh.Anh@DearMine.COM ", departmentId: null })).toEqual({ email: "minh.anh@dearmine.com", departmentId: null });
  });
  it("email sai dạng hoặc quá dài → từ chối", () => {
    const tooLong = "x".repeat(250) + "@b.com";
    for (const bad of ["", "abc", "a@", "@b.com", "a b@c.com", "a@b", tooLong]) {
      expect(inviteInput.safeParse({ email: bad, departmentId: null }).success).toBe(false);
    }
    expect(inviteInput.safeParse({ email: "a@b.com", departmentId: "khong-phai-uuid" }).success).toBe(false);
  });
  it("vai và trạng thái chỉ nhận đúng giá trị của hệ thống", () => {
    expect(setRoleInput.safeParse({ userId: uuid, role: "superadmin" }).success).toBe(false);
    expect(setStatusInput.safeParse({ userId: uuid, status: "deleted" }).success).toBe(false);
    expect(setRoleInput.safeParse({ userId: uuid, role: "admin" }).success).toBe(true);
  });
});

describe("phân trang", () => {
  it("đọc số trang trên thanh địa chỉ, giá trị lạ → trang 1", () => {
    expect(parsePage("3")).toBe(3);
    expect(parsePage(["2", "9"])).toBe(2);
    for (const bad of [undefined, "", "0", "-1", "1.5", "abc", "1e9", "99999999"]) expect(parsePage(bad)).toBe(1);
  });
  it("tính trang và vị trí đọc, vượt quá thì về trang cuối", () => {
    expect(pageWindow(0, 1)).toEqual({ page: 1, pages: 1, offset: 0, total: 0 });
    expect(pageWindow(50, 1)).toEqual({ page: 1, pages: 1, offset: 0, total: 50 });
    expect(pageWindow(51, 2)).toEqual({ page: 2, pages: 2, offset: 50, total: 51 });
    expect(pageWindow(120, 9)).toEqual({ page: 3, pages: 3, offset: 100, total: 120 });
  });
});

describe("chữ ngày giờ", () => {
  it("shortDay / fullDay", () => {
    expect(shortDay("2026-11-05")).toBe("05/11");
    expect(fullDay("2026-11-05")).toBe("05/11/2026");
  });
  it("vnDateTime theo giờ Việt Nam", () => {
    expect(vnDateTime(new Date("2026-11-23T17:05:00Z"))).toBe("00:05 24/11/2026");
    expect(vnDateTime(new Date("2026-11-23T02:30:00Z"))).toBe("09:30 23/11/2026");
  });
  it("timeAgo", () => {
    const now = new Date("2026-11-23T03:00:00Z");
    expect(timeAgo(new Date(now.getTime() - 20_000), now)).toBe("Vừa xong");
    expect(timeAgo(new Date(now.getTime() - 5 * 60_000), now)).toBe("5 phút trước");
    expect(timeAgo(new Date(now.getTime() - 3 * 3_600_000), now)).toBe("3 giờ trước");
    expect(timeAgo(new Date(now.getTime() - 30 * 3_600_000), now)).toBe("Hôm qua");
    expect(timeAgo(new Date("2026-11-10T03:00:00Z"), now)).toBe("10/11/2026");
    expect(timeAgo(new Date(now.getTime() + 60_000), now)).toBe("Vừa xong");
  });
});
