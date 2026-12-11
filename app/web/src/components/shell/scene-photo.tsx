"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { photoSrcSet, photoUrl, type PhotoScene } from "@/data/scenes";

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Một lớp ảnh cảnh nền (SceneLayer xếp chồng các lớp).
 * - `instant`: ảnh có sẵn trong HTML máy chủ (lần mở trang) → hiện ngay, không chờ. Lớp thêm sau khi đổi cảnh thì
 *   trong suốt (`.wait`) đến khi tải xong, rồi mới chạy hiệu ứng hiện dần đè lên lớp cũ.
 * - srcset 1200w / 2400w; thiếu file 1200px (chưa chạy scripts/make-scene-sizes.mjs) thì tải lại bằng bản 2400px,
 *   thiếu luôn bản đó mới báo `onFail` (SceneLayer chuyển sang tranh vẽ).
 */
export function ScenePhoto({
  scene,
  instant,
  priority,
  onShown,
  onFail,
}: {
  scene: PhotoScene;
  instant: boolean;
  /** ảnh của lần vẽ đầu (HTML máy chủ): tải trước mọi thứ khác */
  priority: boolean;
  /** đã hiện hẳn (hết hiệu ứng hiện dần) — SceneLayer bỏ các lớp bên dưới */
  onShown: (id: string) => void;
  onFail: (id: string) => void;
}) {
  // Chỉ đọc một lần lúc lớp được tạo: lớp có sẵn từ máy chủ giữ nguyên là "hiện ngay" sau khi trang chạy JS.
  const [ready, setReady] = useState(instant);
  const [fullOnly, setFullOnly] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  const handleLoad = () => {
    setReady(true);
    // Giảm chuyển động: không có hiệu ứng (không có animationend) → coi như hiện xong ngay.
    if (prefersReducedMotion()) onShown(scene.id);
  };
  const handleError = () => (fullOnly ? onFail(scene.id) : setFullOnly(true));

  // Ảnh trong HTML máy chủ có thể lỗi trước khi React gắn sự kiện: kiểm lại một lần sau khi gắn.
  const checkEarlyError = useEffectEvent(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) handleError();
  });
  useEffect(() => checkEarlyError(), []);

  return (
    // Ảnh tĩnh đã đúng cỡ trong public/media — không qua bộ tối ưu ảnh của Next.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      alt=""
      className={ready ? undefined : "wait"}
      src={photoUrl(scene, 2400)}
      srcSet={fullOnly ? undefined : photoSrcSet(scene)}
      sizes={fullOnly ? undefined : "100vw"}
      decoding="async"
      fetchPriority={priority ? "high" : undefined}
      onLoad={ready ? undefined : handleLoad}
      onError={handleError}
      onAnimationEnd={(e) => e.animationName === "fadein" && onShown(scene.id)}
    />
  );
}
