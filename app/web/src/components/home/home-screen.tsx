"use client";

import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { HOME_WIDGETS, normalizeHomeWidgets, type HelloText, type HomeWidgetId } from "@/lib/home-widgets";
import { useSpaceStore } from "@/stores/space-store";
import { HomeHello } from "./home-hello";
import { WidgetPicker } from "./widget-picker";

const INFO = Object.fromEntries(HOME_WIDGETS.map((w) => [w.id, w])) as Record<HomeWidgetId, (typeof HOME_WIDGETS)[number]>;

/**
 * Nút gỡ sắp biến mất cùng tiện ích: chuyển focus trước sang nút gỡ của tiện ích kế tiếp (theo thứ tự trên trang),
 * hết thì tiện ích trước đó, không còn cái nào thì nút "+" — để Tab tiếp không rơi xuống thanh nhạc.
 * Bấm chuột thì focus mới cũng không hiện viền (trình duyệt giữ trạng thái :focus-visible của nút vừa bấm).
 */
function focusAfterRemove(button: HTMLButtonElement) {
  const home = button.closest(".home");
  if (!home) return;
  const all = Array.from(home.querySelectorAll<HTMLButtonElement>(".widget-x"));
  const at = all.indexOf(button);
  const next = all[at + 1] ?? all[at - 1] ?? home.querySelector<HTMLButtonElement>(".widget-picker > button");
  next?.focus();
}

/** Một tiện ích đang bật + nút gỡ (x) hiện khi di chuột hoặc Tab tới; máy cảm ứng thì luôn hiện mờ. */
function WidgetFrame({ id, children }: { id: HomeWidgetId; children: ReactNode }) {
  const toggle = useSpaceStore((s) => s.toggleHomeWidget);
  const { label } = INFO[id];
  const remove = (button: HTMLButtonElement) => {
    if (document.activeElement === button) focusAfterRemove(button);
    toggle(id);
  };
  return (
    <div className="widget" data-widget={id}>
      {children}
      <button className="ghost-ic widget-x" onClick={(e) => remove(e.currentTarget)} aria-label={`Gỡ tiện ích ${label}`} title={`Gỡ ${label}`}>
        <Icon name="close" size={14} />
      </button>
    </div>
  );
}

/**
 * Trang chủ kiểu "thêm tiện ích": ngày, giờ, lời chào và vòng tuần (`week`, luôn hiện) ở góc trên trái — thoáng, thấy cảnh nền;
 * bật / gỡ tiện ích chỉ thêm / bớt ô, cụm chữ đứng yên.
 * Nội dung từng tiện ích do máy chủ vẽ sẵn (`slots`, mỗi cái tải riêng trong <Suspense>); ở đây chỉ chọn hiện cái nào
 * theo lựa chọn đã lưu trong store "không gian". Trước khi đọc xong localStorage thì ẩn cả khối để bố cục không nhảy.
 */
export function HomeScreen({ name, initial, week, slots }: { name: string; initial: HelloText; week: ReactNode; slots: Record<HomeWidgetId, ReactNode> }) {
  const hydrated = useSpaceStore((s) => s.hydrated);
  const saved = useSpaceStore((s) => s.homeWidgets);
  const tiles = hydrated ? normalizeHomeWidgets(saved) : [];

  return (
    <div className="home rise" data-wait={hydrated ? undefined : ""}>
      <header className="hello">
        <HomeHello name={name} initial={initial} />
        {week}
        <WidgetPicker active={tiles} />
      </header>
      {tiles.map((id) => (
        <WidgetFrame key={id} id={id}>
          {slots[id]}
        </WidgetFrame>
      ))}
    </div>
  );
}
