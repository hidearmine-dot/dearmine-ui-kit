"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";
import type { Embed } from "@/lib/embed-url";

/** Quá thời gian này mà khung nhúng chưa tải xong thì coi như không xem được, hiện hướng dẫn. */
const LOAD_TIMEOUT_MS = 15_000;
const SHARE_HINT = "File này chưa được chia sẻ. Nhờ người đăng mở quyền “Bất kỳ ai có đường liên kết”.";

function OpenButton({ href }: { href: string }) {
  return (
    <a className="btn line sm" href={href} target="_blank" rel="noopener noreferrer">
      <Icon name="link" size={14} /> Mở trong tab mới
    </a>
  );
}

/**
 * Khung nhúng cho bài video / slide / tài liệu / bảng tính (link nhúng tính bằng toEmbed ở máy chủ).
 * Trình duyệt không cho biết trang Google bên trong có đòi quyền hay không, nên luôn có dòng hướng dẫn + "Mở trong tab mới";
 * khung không tải xong sau 15 giây (bị chặn, mạng lỗi) thì thay bằng hướng dẫn.
 */
export function LessonEmbed({ embed, title }: { embed: Embed | null; title: string }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!embed || loaded) return;
    const id = setTimeout(() => setFailed(true), LOAD_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [embed, loaded]);

  if (!embed) {
    return (
      <div className="canvas embed-msg" role="alert">
        <Icon name="link" size={30} />
        <h3>Bài này chưa có link xem được</h3>
        <p className="mute">Link của bài không phải Google Drive, Docs, Sheets, Slides hay YouTube. Nhờ người soạn khoá kiểm lại giúp nhé.</p>
      </div>
    );
  }

  return (
    <>
      <div className={`canvas embed ${embed.kind === "video" ? "dark" : "paper-bg"}`} aria-busy={!loaded}>
        {/* Phủ lên khung, không gỡ khung: mạng chậm mà tải xong muộn thì lớp phủ tự biến mất */}
        {failed && !loaded && (
          <div className="embed-msg" role="alert">
            <Icon name="doc" size={30} />
            <h3>Chưa mở được nội dung trong khung</h3>
            <p className="mute">{SHARE_HINT}</p>
            <OpenButton href={embed.openUrl} />
          </div>
        )}
        <iframe
          src={embed.embedUrl}
          title={title}
          sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          loading="lazy"
          allowFullScreen
          onLoad={() => setLoaded(true)}
        />
      </div>
      <div className="embed-help">
        <small title={SHARE_HINT}>Không thấy nội dung? Có thể file chưa được chia sẻ.</small>
        <OpenButton href={embed.openUrl} />
      </div>
    </>
  );
}
