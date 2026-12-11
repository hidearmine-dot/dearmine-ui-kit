import { z } from "zod";

/** Hết một phiên tập trung. Số phút và giờ kết thúc do máy chủ đặt, không lấy từ trình duyệt. */
export const logFocusSessionInput = z.object({ kind: z.literal("focus") });
