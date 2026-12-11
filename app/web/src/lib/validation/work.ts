import { z } from "zod";
import { TASK_COLUMNS } from "@/lib/task-board";
import { MAX_NAME_LENGTH } from "./admin-courses";

// Dữ liệu trình duyệt gửi lên các action của Bảng việc và chuông thông báo.

const id = z.uuid();
const title = z.string().trim().min(1).max(MAX_NAME_LENGTH);

export const taskIdInput = z.object({ taskId: id });
export const renameTaskInput = z.object({ taskId: id, title });
/** `index` = vị trí trong cột đích, không kể chính việc đang kéo. */
export const moveTaskInput = z.object({ taskId: id, col: z.enum(TASK_COLUMNS), index: z.int().min(0).max(10_000) });
export const resourceTaskInput = z.object({ resourceId: id });
export const notificationIdInput = z.object({ id });
