import { describe, expect, it } from "vitest";
import {
  assignedNotification,
  assignedTaskTitle,
  assignmentApplies,
  earliestDue,
  isInternalLink,
  latestReminder,
  nextRemindAt,
  REMIND_COOLDOWN_MS,
  reminderNotification,
} from "@/lib/assignment-rules";
import { assignCourseInput } from "@/lib/validation/assignments";

const now = new Date("2026-11-23T03:00:00Z");
const uuid = "5f0c2d4e-8b1a-4c3d-9e2f-1a2b3c4d5e6f";

describe("nextRemindAt", () => {
  it("chưa nhắc lần nào → nhắc được ngay", () => {
    expect(nextRemindAt(null, now)).toBeNull();
  });
  it("vừa nhắc → phải chờ đủ 24 giờ", () => {
    const last = new Date(now.getTime() - 1000);
    expect(nextRemindAt(last, now)).toEqual(new Date(last.getTime() + REMIND_COOLDOWN_MS));
  });
  it("thiếu 1 giây vẫn chặn, đủ 24 giờ thì cho", () => {
    expect(nextRemindAt(new Date(now.getTime() - REMIND_COOLDOWN_MS + 1000), now)).not.toBeNull();
    expect(nextRemindAt(new Date(now.getTime() - REMIND_COOLDOWN_MS), now)).toBeNull();
    expect(nextRemindAt(new Date(now.getTime() - REMIND_COOLDOWN_MS - 1), now)).toBeNull();
  });
});

describe("earliestDue / latestReminder", () => {
  it("lấy hạn gần nhất, bỏ qua lần giao không có hạn", () => {
    expect(earliestDue(["2026-12-05", null, "2026-11-30"])).toBe("2026-11-30");
    expect(earliestDue([null, null])).toBeNull();
    expect(earliestDue([])).toBeNull();
  });
  it("lần nhắc gần nhất của khoá là lần mới nhất trong mọi lần giao", () => {
    const a = new Date("2026-11-20T00:00:00Z");
    const b = new Date("2026-11-22T00:00:00Z");
    expect(latestReminder([a, null, b])).toBe(b);
    expect(latestReminder([null])).toBeNull();
  });
});

describe("chữ của việc và thông báo", () => {
  const course = { title: "PPC Amazon từ số 0", slug: "ppc-amazon-tu-so-0" };
  it("việc tự sinh mang tên khoá", () => {
    expect(assignedTaskTitle(course.title)).toBe("Học khoá “PPC Amazon từ số 0”");
  });
  it("thông báo giao khoá: có hạn thì ghi hạn kiểu dd/mm/yyyy, link tới trang khoá", () => {
    const n = assignedNotification(course, "2026-11-26");
    expect(n.kind).toBe("assigned");
    expect(n.title).toContain("PPC Amazon từ số 0");
    expect(n.body).toContain("26/11/2026");
    expect(n.link).toBe("/courses/ppc-amazon-tu-so-0");
    expect(assignedNotification(course, null).body).not.toContain("Hạn");
  });
  it("thông báo nhắc: nói rõ đã học tới đâu", () => {
    expect(reminderNotification(course, 0, null).body).toContain("chưa bắt đầu");
    const n = reminderNotification(course, 40, "2026-12-01");
    expect(n.kind).toBe("reminder");
    expect(n.body).toContain("40%");
    expect(n.body).toContain("01/12/2026");
  });
});

describe("isInternalLink", () => {
  it("chỉ nhận đường dẫn trong app", () => {
    expect(isInternalLink("/courses/abc")).toBe(true);
    expect(isInternalLink("/board")).toBe(true);
  });
  it("từ chối link ra ngoài và link lạ", () => {
    for (const bad of ["//evil.example", "https://evil.example", "javascript:alert(1)", "courses/abc", "", "/\\evil.example", "/a b"]) {
      expect(isInternalLink(bad)).toBe(false);
    }
  });
});

describe("assignCourseInput", () => {
  it("mỗi phạm vi đúng một đích", () => {
    expect(assignCourseInput.safeParse({ courseId: uuid, scope: "all", dueDate: null }).success).toBe(true);
    expect(assignCourseInput.safeParse({ courseId: uuid, scope: "department", departmentId: uuid, dueDate: "2026-11-26" }).success).toBe(true);
    expect(assignCourseInput.safeParse({ courseId: uuid, scope: "user", userId: uuid, dueDate: null }).success).toBe(true);
  });
  it("thiếu đích, phạm vi lạ, id sai dạng → từ chối", () => {
    expect(assignCourseInput.safeParse({ courseId: uuid, scope: "department", dueDate: null }).success).toBe(false);
    expect(assignCourseInput.safeParse({ courseId: uuid, scope: "user", userId: "1 or 1=1", dueDate: null }).success).toBe(false);
    expect(assignCourseInput.safeParse({ courseId: uuid, scope: "everyone", dueDate: null }).success).toBe(false);
    expect(assignCourseInput.safeParse({ courseId: "x", scope: "all", dueDate: null }).success).toBe(false);
  });
  it("hạn phải là ngày có thật dạng YYYY-MM-DD", () => {
    for (const bad of ["26/11/2026", "2026-02-30", "2026-13-01", "", "today"]) {
      expect(assignCourseInput.safeParse({ courseId: uuid, scope: "all", dueDate: bad }).success).toBe(false);
    }
  });
  it("giao cả công ty không mang theo đích lạ", () => {
    const parsed = assignCourseInput.parse({ courseId: uuid, scope: "all", dueDate: null, userId: uuid, departmentId: uuid });
    expect(parsed).toEqual({ courseId: uuid, scope: "all", dueDate: null });
  });
});

describe("assignmentApplies", () => {
  const person = { id: "u1", departmentId: "d1" };
  it("giao cả công ty áp dụng cho mọi người", () => {
    expect(assignmentApplies({ scope: "all", departmentId: null, userId: null }, person)).toBe(true);
    expect(assignmentApplies({ scope: "all", departmentId: null, userId: null }, { id: "u2", departmentId: null })).toBe(true);
  });
  it("giao phòng ban chỉ áp dụng cho người đúng phòng; người chưa xếp phòng không dính", () => {
    expect(assignmentApplies({ scope: "department", departmentId: "d1", userId: null }, person)).toBe(true);
    expect(assignmentApplies({ scope: "department", departmentId: "d2", userId: null }, person)).toBe(false);
    expect(assignmentApplies({ scope: "department", departmentId: "d1", userId: null }, { id: "u2", departmentId: null })).toBe(false);
    expect(assignmentApplies({ scope: "department", departmentId: null, userId: null }, { id: "u2", departmentId: null })).toBe(false);
  });
  it("giao riêng chỉ áp dụng cho đúng người", () => {
    expect(assignmentApplies({ scope: "user", departmentId: null, userId: "u1" }, person)).toBe(true);
    expect(assignmentApplies({ scope: "user", departmentId: null, userId: "u9" }, person)).toBe(false);
  });
});
