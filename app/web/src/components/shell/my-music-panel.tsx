"use client";

import { useState, type FormEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { parseYoutube, youtubeEmbedSrc } from "@/lib/embed-url";
import { pauseMusic } from "@/lib/music-controller";
import { useSpaceStore } from "@/stores/space-store";
import { toast } from "@/stores/toast-store";
import { FloatingPanel } from "./floating-panel";

const shortUrl = (u: string) => u.replace(/^https?:\/\/(www\.|m\.)?/, "");

/**
 * Bảng "Nhạc của tôi": dán link YouTube (video hoặc playlist) để nghe riêng, lưu 8 link gần nhất.
 * Hai nguồn nhạc loại trừ nhau: phát YouTube thì dừng nhạc nền (ở đây); phát nhạc nền thì tắt YouTube (music-controller).
 * Thu nhỏ thì khung phát vẫn sống nên nhạc không tắt; đóng bảng là tắt.
 */
export function MyMusicPanel() {
  const [url, setUrl] = useState("");
  const links = useSpaceStore((s) => s.youtubeLinks);
  const playing = useSpaceStore((s) => s.youtubePlaying);
  const mini = useSpaceStore((s) => s.youtubeMini);
  const playYoutube = useSpaceStore((s) => s.playYoutube);
  const removeLink = useSpaceStore((s) => s.removeYoutubeLink);
  const toggleMini = useSpaceStore((s) => s.toggleYoutubeMini);

  const ref = playing ? parseYoutube(playing) : null;

  const play = (link: string) => {
    if (!parseYoutube(link)) return toast("Link này không phải link YouTube. Thử dán lại nhé.");
    pauseMusic();
    playYoutube(link);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const v = url.trim();
    if (!v) return;
    play(v);
    setUrl("");
  };

  return (
    <FloatingPanel
      name="mymusic"
      pos="left2"
      title="Nhạc của tôi"
      mini={mini}
      extra={
        <button className="ghost-ic x2" onClick={toggleMini} aria-label={mini ? "Mở rộng" : "Thu nhỏ"} title={mini ? "Mở rộng" : "Thu nhỏ, nhạc vẫn phát"}>
          <Icon name={mini ? "plus" : "minus"} size={16} />
        </button>
      }
    >
      <div className="ybody">
        <form className="field" onSubmit={onSubmit}>
          <Icon name="link" size={16} />
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Dán link YouTube…" autoComplete="off" aria-label="Link YouTube" />
          <button className="btn sm">Phát</button>
        </form>
        <div id="yt-frame">
          {ref && (
            <iframe
              key={playing}
              src={youtubeEmbedSrc(ref)}
              title="Trình phát YouTube"
              // Như khung bài học (lesson-embed.tsx): khoá bớt quyền của trang nhúng, chỉ gửi gốc trang làm referrer (YouTube cần để phát).
              sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
              allowFullScreen
            />
          )}
        </div>
        <div className="eyebrow">Đã lưu</div>
        <div id="yt-list">
          {links.length === 0 && <small>Chưa có link nào. Dán một link YouTube ở trên để bắt đầu.</small>}
          {links.map((u) => (
            <div key={u} className={`yrow${u === playing ? " on" : ""}`}>
              <button className="grow" onClick={() => play(u)}>
                <Icon name="video" size={15} />
                <span>{shortUrl(u)}</span>
              </button>
              <button className="ghost-ic" onClick={() => removeLink(u)} aria-label="Xoá link" title="Xoá link">
                <Icon name="close" size={13} />
              </button>
            </div>
          ))}
        </div>
        <small>Nhận link video hoặc playlist. Thu nhỏ bảng thì nhạc vẫn phát; đóng bảng là tắt nhạc.</small>
      </div>
    </FloatingPanel>
  );
}
