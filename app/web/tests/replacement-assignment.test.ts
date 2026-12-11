import { describe, expect, it } from "vitest";
import { replacementAssignment, type AssignmentChoice } from "@/lib/assignment-rules";

// Xoá phòng ban: việc đang gắn lần giao của phòng đó chuyển sang lần giao nào (cùng khoá, còn áp dụng cho người đó).
const COURSE = "course-1";
const person = { id: "u1", departmentId: "dept-new" };
let seq = 0;
const a = (over: Partial<AssignmentChoice>): AssignmentChoice => ({
  id: `a${++seq}`,
  courseId: COURSE,
  scope: "all",
  departmentId: null,
  userId: null,
  dueDate: null,
  createdAt: new Date(2026, 0, seq),
  ...over,
});

describe("replacementAssignment", () => {
  it("không còn lần giao nào áp dụng → null (việc xoá theo lần giao cũ)", () => {
    expect(replacementAssignment([], COURSE, person)).toBeNull();
    const others = [a({ scope: "user", userId: "u2" }), a({ scope: "department", departmentId: "dept-khac" }), a({ courseId: "course-2" })];
    expect(replacementAssignment(others, COURSE, person)).toBeNull();
  });

  it("giao cả công ty / giao riêng / giao phòng ban hiện tại đều giữ được việc", () => {
    const all = a({ scope: "all" });
    const own = a({ scope: "user", userId: "u1" });
    const dept = a({ scope: "department", departmentId: "dept-new" });
    expect(replacementAssignment([all], COURSE, person)).toBe(all);
    expect(replacementAssignment([own], COURSE, person)).toBe(own);
    expect(replacementAssignment([dept], COURSE, person)).toBe(dept);
    // Người chưa xếp phòng không khớp lần giao phòng ban nào.
    expect(replacementAssignment([dept], COURSE, { id: "u1", departmentId: null })).toBeNull();
  });

  it("chỉ lấy lần giao của đúng khoá đó", () => {
    const other = a({ scope: "all", courseId: "course-2" });
    const mine = a({ scope: "user", userId: "u1" });
    expect(replacementAssignment([other, mine], COURSE, person)).toBe(mine);
  });

  it("nhiều lần giao: ưu tiên hạn gần nhất, không hạn xếp sau, rồi lần giao cũ nhất", () => {
    const noDue = a({ scope: "all" });
    const late = a({ scope: "user", userId: "u1", dueDate: "2026-12-31" });
    const soon = a({ scope: "department", departmentId: "dept-new", dueDate: "2026-12-01" });
    expect(replacementAssignment([noDue, late, soon], COURSE, person)).toBe(soon);
    expect(replacementAssignment([noDue, late], COURSE, person)).toBe(late);

    const older = a({ scope: "all", createdAt: new Date(2025, 0, 1) });
    const newer = a({ scope: "user", userId: "u1", createdAt: new Date(2025, 5, 1) });
    expect(replacementAssignment([newer, older], COURSE, person)).toBe(older);
  });

  it("không sửa mảng đưa vào", () => {
    const list = [a({ scope: "all" }), a({ scope: "user", userId: "u1", dueDate: "2026-12-01" })];
    const copy = [...list];
    replacementAssignment(list, COURSE, person);
    expect(list).toEqual(copy);
  });
});
