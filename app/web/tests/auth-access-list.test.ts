import { describe, expect, it } from "vitest";
import { accessListPatch } from "@/lib/auth-events";

const D = "00000000-0000-4000-8000-0000000000d1";
const E = "00000000-0000-4000-8000-0000000000d2";
const seen = new Date("2026-11-01T00:00:00Z");

describe("accessListPatch — áp quyền theo danh sách khi đăng nhập", () => {
  it("lần đầu: email ADMIN_EMAILS thành Admin, lấy phòng từ lời mời, sinh việc", () => {
    expect(accessListPatch({ role: "learner", departmentId: null, lastSeenAt: null }, { isAdmin: true, inviteDepartmentId: D })).toEqual({
      set: { role: "admin", departmentId: D },
      syncWork: true,
    });
  });

  it("lần đầu đã hỏng, lần sau (đã vào trang) vẫn nâng Admin còn thiếu", () => {
    expect(accessListPatch({ role: "learner", departmentId: null, lastSeenAt: seen }, { isAdmin: true, inviteDepartmentId: null })).toEqual({
      set: { role: "admin" },
      syncWork: false,
    });
  });

  it("đủ rồi thì không ghi gì", () => {
    expect(accessListPatch({ role: "admin", departmentId: D, lastSeenAt: seen }, { isAdmin: true, inviteDepartmentId: E })).toEqual({ set: {}, syncWork: false });
    expect(accessListPatch({ role: "learner", departmentId: null, lastSeenAt: seen }, { isAdmin: false, inviteDepartmentId: D })).toEqual({ set: {}, syncWork: false });
  });

  it("không bao giờ hạ vai Admin", () => {
    expect(accessListPatch({ role: "admin", departmentId: null, lastSeenAt: null }, { isAdmin: false, inviteDepartmentId: null }).set).toEqual({});
  });

  it("không đè phòng ban đã có bằng phòng của lời mời", () => {
    expect(accessListPatch({ role: "learner", departmentId: D, lastSeenAt: null }, { isAdmin: false, inviteDepartmentId: E })).toEqual({ set: {}, syncWork: true });
  });
});
