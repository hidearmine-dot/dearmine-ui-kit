"use server";

import { and, count, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { courseAssignments, departments, lessons, notifications, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { latestReminder, nextRemindAt, reminderNotification } from "@/lib/assignment-rules";
import { progressPercent } from "@/lib/course-progress";
import { vnDateTime, vnDay } from "@/lib/dates";
import { safeErrorInfo } from "@/lib/safe-error";
import { assignCourseInput, remindInput, type AssignCourseInput } from "@/lib/validation/assignments";
import { listAssignees } from "@/server/queries/admin-progress";
import { LEARNABLE_LESSON } from "@/server/queries/learnable";
import { COURSE_GONE, fail, lockCourse, SAVE_FAILED, type Fail, type Tx } from "./admin-helpers";
import { createAssignedWork, refreshAssignedDueDates } from "./assignment-helpers";

// Action GHI cho giao khoá và nhắc học. Khuôn: requireAdmin → Zod → kiểm bản ghi → ghi trong MỘT giao dịch → revalidate → { ok }.
// Mỗi giao dịch khoá dòng khoá trước (lockCourse ở admin-helpers.ts): hai lần giao / nhắc / sửa cấu trúc cùng một khoá chạy lần lượt.

const DRAFT = fail("Khoá này đang là bản nháp nên học viên chưa mở được. Đăng khoá rồi làm lại nhé.");

/** Người nhận (đang hoạt động) của một phạm vi; null khi phòng ban / người được chọn không còn hợp lệ. */
async function findRecipients(tx: Tx, input: AssignCourseInput): Promise<string[] | Fail> {
  const active = eq(users.status, "active");
  if (input.scope === "all") return (await tx.select({ id: users.id }).from(users).where(active)).map((u) => u.id);
  if (input.scope === "department") {
    const [dept] = await tx.select({ id: departments.id }).from(departments).where(eq(departments.id, input.departmentId)).limit(1);
    if (!dept) return fail("Phòng ban này vừa bị xoá. Tải lại trang rồi chọn lại nhé.");
    return (await tx.select({ id: users.id }).from(users).where(and(active, eq(users.departmentId, dept.id)))).map((u) => u.id);
  }
  const [person] = await tx.select({ id: users.id, status: users.status }).from(users).where(eq(users.id, input.userId)).limit(1);
  if (!person) return fail("Không tìm thấy người này. Tải lại trang rồi chọn lại nhé.");
  if (person.status !== "active") return fail("Tài khoản này đang bị khoá nên chưa giao khoá được.");
  return [person.id];
}

export type AssignCourseResult = { ok: true; created: number; total: number; repeated: boolean } | Fail;

/**
 * Giao một khoá cho cả công ty / một phòng ban / một người, hạn tuỳ chọn. Trong một giao dịch: tìm hoặc tạo lần giao,
 * rồi tạo việc + thông báo cho từng người thuộc phạm vi chưa có việc của khoá này.
 * Giao lại cùng khoá cùng phạm vi: dùng lại lần giao cũ (cập nhật hạn), chỉ người còn thiếu mới nhận việc.
 * Một người thuộc nhiều lần giao của cùng khoá vẫn chỉ có một việc, mang hạn gần nhất.
 */
export async function assignCourse(raw: unknown): Promise<AssignCourseResult> {
  const admin = await requireAdmin();
  const parsed = assignCourseInput.safeParse(raw);
  if (!parsed.success) return fail("Chọn người nhận, và hạn nếu có, rồi giao lại nhé.");
  const input = parsed.data;
  if (input.dueDate && input.dueDate < vnDay()) return fail("Hạn phải là hôm nay hoặc một ngày sắp tới.");

  try {
    const result = await db.transaction(async (tx): Promise<(AssignCourseResult & { slug?: string }) | Fail> => {
      const course = await lockCourse(tx, input.courseId);
      if (!course) return COURSE_GONE;
      if (course.status !== "published") return DRAFT;
      const recipients = await findRecipients(tx, input);
      if (!Array.isArray(recipients)) return recipients;

      const a = courseAssignments;
      const target = input.scope === "department" ? eq(a.departmentId, input.departmentId) : input.scope === "user" ? eq(a.userId, input.userId) : undefined;
      const [existing] = await tx
        .select({ id: a.id, dueDate: a.dueDate })
        .from(a)
        .where(and(eq(a.courseId, course.id), eq(a.scope, input.scope), target))
        .limit(1);

      let assignmentId = existing?.id;
      if (!existing) {
        const [row] = await tx
          .insert(a)
          .values({
            courseId: course.id,
            scope: input.scope,
            departmentId: input.scope === "department" ? input.departmentId : null,
            userId: input.scope === "user" ? input.userId : null,
            dueDate: input.dueDate,
            assignedBy: admin.id,
          })
          .returning({ id: a.id });
        assignmentId = row.id;
      } else if (existing.dueDate !== input.dueDate) {
        await tx.update(a).set({ dueDate: input.dueDate }).where(eq(a.id, existing.id));
      }

      const created = await createAssignedWork(tx, { assignmentId: assignmentId!, courseId: course.id, title: course.title, slug: course.slug, dueDate: input.dueDate }, recipients);
      // Hạn trên việc (kể cả việc sinh từ một lần giao khác của khoá này) = hạn gần nhất đang áp dụng cho từng người.
      await refreshAssignedDueDates(tx, course.id);
      return { ok: true, created, total: recipients.length, repeated: Boolean(existing), slug: course.slug };
    });
    if (!result.ok) return result;

    revalidatePath(`/admin/courses/${input.courseId}`);
    revalidatePath("/admin/progress");
    revalidatePath("/courses");
    revalidatePath("/board");
    return { ok: true, created: result.created, total: result.total, repeated: result.repeated };
  } catch (error) {
    console.error("assignCourse: lỗi giao khoá", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}

/**
 * "Nhắc người chưa học": gửi một thông báo cho từng người được giao mà tiến độ < 100%.
 * Tối đa một lần mỗi 24 giờ cho mỗi khoá — kiểm và ghi mốc trong cùng giao dịch đã khoá dòng khoá.
 */
export async function remindLearners(raw: unknown): Promise<{ ok: true; reminded: number } | Fail> {
  await requireAdmin();
  const input = remindInput.safeParse(raw);
  if (!input.success) return COURSE_GONE;
  const now = new Date();

  try {
    const result = await db.transaction(async (tx): Promise<{ ok: true; reminded: number } | Fail> => {
      const course = await lockCourse(tx, input.data.courseId);
      if (!course) return COURSE_GONE;
      if (course.status !== "published") return DRAFT;

      const a = courseAssignments;
      const assignments = await tx.select({ lastRemindedAt: a.lastRemindedAt }).from(a).where(eq(a.courseId, course.id));
      if (assignments.length === 0) return fail("Khoá này chưa giao cho ai nên chưa có ai để nhắc.");
      const last = latestReminder(assignments.map((x) => x.lastRemindedAt));
      const wait = nextRemindAt(last, now);
      if (last && wait) {
        return fail(`Khoá này vừa được nhắc lúc ${vnDateTime(last)}. Mỗi khoá chỉ nhắc một lần trong 24 giờ để không làm phiền mọi người — bạn nhắc lại sau ${vnDateTime(wait)} nhé.`);
      }

      const [[{ lessonCount }], people] = await Promise.all([
        // Đếm như học viên thấy (bỏ bài tập chưa có câu hỏi) — khớp listAssignees().done và bảng tiến độ.
        tx.select({ lessonCount: count() }).from(lessons).where(and(eq(lessons.courseId, course.id), LEARNABLE_LESSON)),
        listAssignees(course.id, tx),
      ]);
      const behind = people.map((p) => ({ ...p, percent: progressPercent(p.done, lessonCount) })).filter((p) => p.percent < 100);
      if (behind.length === 0) return fail("Mọi người được giao đã học xong khoá này rồi. Không cần nhắc nữa.");

      await tx.insert(notifications).values(behind.map((p) => ({ userId: p.userId, ...reminderNotification(course, p.percent, p.dueDate) })));
      await tx.update(a).set({ lastRemindedAt: now }).where(eq(a.courseId, course.id));
      return { ok: true, reminded: behind.length };
    });
    if (result.ok) revalidatePath("/admin/progress");
    return result;
  } catch (error) {
    console.error("remindLearners: lỗi gửi lời nhắc", safeErrorInfo(error));
    return SAVE_FAILED;
  }
}
