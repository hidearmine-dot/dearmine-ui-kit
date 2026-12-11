import { and, eq, sum } from "drizzle-orm";
import { db } from "@/db";
import { healingLogs } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { vnDay } from "@/lib/dates";

// Hàm ĐỌC dữ liệu tịnh tâm. RIÊNG TƯ TUYỆT ĐỐI: hàm không nhận user id từ ngoài vào mà tự lấy người của phiên,
// nên không có cách nào gọi nhầm sang dữ liệu người khác — kể cả Admin. Không dùng bảng này trong báo cáo hay xếp hạng.

/** `ownerId` = người của phiên lúc dựng trang; trình duyệt gửi kèm khi lưu để action phát hiện tab cũ đã đổi tài khoản. */
export type HealingToday = { ownerId: string; day: string; mood: number | null; gratitude: string[]; breathRounds: number };

/** Bản ghi hôm nay (giờ Việt Nam) của tôi. Chưa có → form trống. */
export async function getMyHealingToday(): Promise<HealingToday> {
  const user = await requireUser();
  const day = vnDay();
  const [row] = await db
    .select({ mood: healingLogs.mood, gratitude: healingLogs.gratitude, breathRounds: healingLogs.breathRounds })
    .from(healingLogs)
    .where(and(eq(healingLogs.userId, user.id), eq(healingLogs.day, day)))
    .limit(1);
  return { ownerId: user.id, day, mood: row?.mood ?? null, gratitude: row?.gratitude ?? [], breathRounds: row?.breathRounds ?? 0 };
}

/** Tổng số vòng thở của tôi qua mọi ngày — chỉ cho huy hiệu "Tĩnh tâm" (ô thở hiện số của lần này và hôm nay). */
export async function getMyBreathRoundsTotal(): Promise<number> {
  const user = await requireUser();
  const [row] = await db
    .select({ total: sum(healingLogs.breathRounds).mapWith(Number) })
    .from(healingLogs)
    .where(eq(healingLogs.userId, user.id));
  return row?.total ?? 0;
}
