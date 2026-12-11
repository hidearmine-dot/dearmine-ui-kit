import { z } from "zod";

// Dữ liệu trình duyệt gửi lên các action giao khoá và nhắc học (chỉ Admin).

const id = z.uuid();
/** "YYYY-MM-DD", phải là ngày có thật; rỗng = không đặt hạn. */
const dueDate = z.iso.date().nullable();

/** Giao cho cả công ty, một phòng ban, hoặc một người — mỗi phạm vi đúng một đích (khớp ràng buộc của bảng course_assignments). */
export const assignCourseInput = z.discriminatedUnion("scope", [
  z.object({ courseId: id, scope: z.literal("all"), dueDate }),
  z.object({ courseId: id, scope: z.literal("department"), departmentId: id, dueDate }),
  z.object({ courseId: id, scope: z.literal("user"), userId: id, dueDate }),
]);
export type AssignCourseInput = z.infer<typeof assignCourseInput>;

export const remindInput = z.object({ courseId: id });
