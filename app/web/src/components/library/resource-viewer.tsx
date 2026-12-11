"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { LessonEmbed } from "@/components/learn/lesson-embed";
import { Icon } from "@/components/ui/icon";
import { RESOURCE_TYPE_NAME } from "@/lib/resource-source";
import type { LibraryResource } from "@/server/queries/library";

/**
 * Bảng phủ xem tài liệu: khung nhúng lớn 16:9 phủ vùng nội dung (dock, nhạc, đồng hồ vẫn thấy và dùng được).
 * Vẽ ra ngoài #view (portal) vì #view có zoom / hiệu ứng làm lệch vị trí `fixed`.
 * Esc đóng bảng; nếu đang có bảng nổi mở thì Esc để bảng nổi đóng trước (như các bảng khác).
 */
export function ResourceViewer({ resource, onClose }: { resource: LibraryResource; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  // Giữ hàm đóng mới nhất mà không cho hiệu ứng chạy lại (chạy lại sẽ kéo focus về nút đóng mỗi lần trang vẽ lại).
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector("[data-float]")) return;
      e.stopPropagation();
      e.preventDefault();
      onCloseRef.current();
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      opener?.focus();
    };
  }, []);

  return createPortal(
    <section className="glass viewer" role="dialog" aria-modal="true" aria-label={`Xem tài liệu: ${resource.title}`}>
      <header className="row between">
        <div className="row" style={{ minWidth: 0 }}>
          <span className="tag">{RESOURCE_TYPE_NAME[resource.type]}</span>
          <b className="viewer-title">{resource.title}</b>
        </div>
        <button ref={closeRef} className="ghost-ic" onClick={onClose} aria-label="Đóng, quay lại kho" title="Đóng (Esc)">
          <Icon name="close" size={16} />
        </button>
      </header>
      <div className="viewer-body">
        {resource.embed ? (
          <LessonEmbed embed={resource.embed} title={resource.title} />
        ) : (
          <div className="canvas embed-msg" role="alert">
            <Icon name="link" size={30} />
            <h3>Tài liệu này chưa có link xem được</h3>
            <p className="mute">Nhờ người đăng tài liệu kiểm lại link giúp nhé.</p>
          </div>
        )}
      </div>
    </section>,
    document.body,
  );
}
