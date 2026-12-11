import { z } from "zod";
import { MAX_NAME_LENGTH } from "./admin-courses";

// Dữ liệu trình duyệt gửi lên các action của màn /admin/users (người dùng, lời mời, phòng ban).

/** Giới hạn độ dài địa chỉ email theo chuẩn. */
export const MAX_EMAIL_LENGTH = 254;

const id = z.uuid();
const name = z.string().trim().min(1).max(MAX_NAME_LENGTH);

/** Email mời luôn lưu chữ thường, bỏ khoảng trắng hai đầu — khớp cách lib/auth.ts chuẩn hoá email Google. */
export const inviteInput = z.object({
  email: z.string().trim().toLowerCase().max(MAX_EMAIL_LENGTH).pipe(z.email()),
  departmentId: id.nullable(),
});

export const idInput = z.object({ id });
export const setRoleInput = z.object({ userId: id, role: z.enum(["admin", "learner"]) });
export const setStatusInput = z.object({ userId: id, status: z.enum(["active", "blocked"]) });
export const setDepartmentInput = z.object({ userId: id, departmentId: id.nullable() });

export const departmentNameInput = z.object({ name });
export const renameDepartmentInput = z.object({ id, name });
export const departmentOrderInput = z.object({ ids: z.array(id).min(1).max(200) });
