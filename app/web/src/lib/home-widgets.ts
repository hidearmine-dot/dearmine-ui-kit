import type { IconName } from "@/components/ui/icon-paths";
import { vnClock, vnHour, vnLongDay } from "./dates";
import { greeting } from "./stats-rules";

// Tiện ích trang chủ (người dùng tự thêm / gỡ). Mặc định trang chủ có ngày, giờ, lời chào và vòng tuần (luôn hiện, không gỡ được).
// Lựa chọn lưu trong store "không gian" (localStorage, theo tài khoản) — xem docs/design-guidelines.md.
// Hàm thuần, có test ở tests/home-widgets.test.ts.

export const HOME_WIDGET_IDS = ["timer", "resume", "today", "jar"] as const;
export type HomeWidgetId = (typeof HOME_WIDGET_IDS)[number];

export type HomeWidgetInfo = {
  id: HomeWidgetId;
  label: string;
  hint: string;
  icon: IconName;
};

/** Thứ tự trong bảng chọn = thứ tự hiện trên trang (giữ bố cục mockup khi bật đủ). */
export const HOME_WIDGETS: readonly HomeWidgetInfo[] = [
  { id: "timer", label: "Đồng hồ tập trung", hint: "25 phút tập trung, 5 phút nghỉ", icon: "clock" },
  { id: "resume", label: "Học tiếp", hint: "Bài đang dở của khoá gần nhất", icon: "book" },
  { id: "today", label: "Việc hôm nay", hint: "Việc tới hạn hôm nay hoặc đã quá hạn", icon: "board" },
  { id: "jar", label: "Lời nhắn hôm nay", hint: "Một câu nhẹ nhàng mỗi ngày", icon: "note" },
];

export const isHomeWidgetId = (v: unknown): v is HomeWidgetId => typeof v === "string" && (HOME_WIDGET_IDS as readonly string[]).includes(v);

/** Danh sách đã lưu (có thể cũ / hỏng) → chỉ giữ mã hợp lệ, không trùng, theo thứ tự chuẩn. Không phải mảng → mặc định (rỗng). */
export function normalizeHomeWidgets(value: unknown): HomeWidgetId[] {
  if (!Array.isArray(value)) return [];
  return HOME_WIDGET_IDS.filter((id) => value.includes(id));
}

/** Bật nếu đang tắt, tắt nếu đang bật. */
export function toggleHomeWidget(list: readonly HomeWidgetId[], id: HomeWidgetId): HomeWidgetId[] {
  const current = normalizeHomeWidgets(list);
  return current.includes(id) ? current.filter((w) => w !== id) : normalizeHomeWidgets([...current, id]);
}

export type HelloText = { day: string; greet: string; time: string };

/** Dòng ngày, lời chào và giờ ở đầu trang chủ, theo giờ Việt Nam. */
export function helloText(at: Date): HelloText {
  return { day: vnLongDay(at), greet: greeting(vnHour(at)), time: vnClock(at) };
}

/** Bao nhiêu mili giây nữa thì sang phút mới (đồng hồ trang chủ đổi đúng lúc đổi phút). */
export function msToNextMinute(nowMs: number): number {
  return 60_000 - (nowMs % 60_000);
}
