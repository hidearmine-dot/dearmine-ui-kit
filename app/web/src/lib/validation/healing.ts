import { z } from "zod";
import { GRATITUDE_COUNT, MAX_GRATITUDE_LENGTH } from "@/data/healing";

// Dữ liệu trình duyệt gửi lên các action của Góc tịnh tâm (riêng tư — chỉ chính chủ ghi và đọc).

const dayString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Ghi đè bản của hôm nay: cảm xúc (0–4, rỗng = chưa chọn) + đúng 3 ô biết ơn (ô trống là chuỗi rỗng). */
/**
 * `ownerId`: người mà trang /heal đang mở được dựng cho. Action chỉ SO với người của phiên (tab cũ sau khi đổi tài khoản
 * → từ chối, trình duyệt tải lại), không dùng để lọc hay ghi.
 */
const ownerId = z.uuid();

export const saveHealingLogInput = z.object({
  ownerId,
  /** Ngày của form đang mở (máy chủ đưa xuống). Khác hôm nay → đã qua nửa đêm, không ghi chồng sang ngày mới. */
  day: dayString,
  mood: z.int().min(0).max(4).nullable(),
  gratitude: z.array(z.string().max(MAX_GRATITUDE_LENGTH)).length(GRATITUDE_COUNT),
});
export type SaveHealingLogInput = z.infer<typeof saveHealingLogInput>;

/** Số vòng thở vừa xong (gửi dồn khi lần gửi trước lỗi). Một vòng 19 giây nên không bao giờ nhiều. */
export const addBreathRoundsInput = z.object({
  ownerId,
  rounds: z.int().min(1).max(10),
});
