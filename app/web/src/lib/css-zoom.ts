// `#view > *` được phóng to trên màn rộng (zoom 1.12 từ 1500px, 1.24 từ 1800px — shell.css).
// dnd-kit đo và tính độ dịch chuyển bằng px màn hình, nhưng `transform` của phần tử nằm TRONG vùng zoom lại bị nhân thêm hệ số đó:
// không chia lại thì thẻ đang kéo và các thẻ dạt ra đi lố 12–24%.

/** Hệ số zoom thực (đã nhân mọi phần tử cha) của nơi bắt đầu kéo; trình duyệt chưa hỗ trợ `currentCSSZoom` → 1. */
export function effectiveZoom(target: EventTarget | null): number {
  const zoom = (target as { currentCSSZoom?: unknown } | null)?.currentCSSZoom;
  return typeof zoom === "number" && zoom > 0 ? zoom : 1;
}

/** Độ dịch chuyển dnd-kit đưa (px màn hình) → `transform` đặt trong vùng zoom. */
export function zoomedTranslate(transform: { x: number; y: number } | null, zoom: number): string | undefined {
  if (!transform) return undefined;
  return `translate3d(${Math.round(transform.x / zoom)}px, ${Math.round(transform.y / zoom)}px, 0)`;
}
