"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { findMood } from "@/data/music";
import { playNextOnEnded, registerAudio, setAudioVolume, stepTrack, togglePlay } from "@/lib/music-controller";
import { useSpaceStore } from "@/stores/space-store";
import { toast } from "@/stores/toast-store";

/** Thanh nhạc dưới giữa: một thẻ <audio> duy nhất cho cả app, sống qua mọi lần đổi trang. */
export function MusicPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const seekRef = useRef<HTMLElement>(null);
  const [playing, setPlaying] = useState(false);
  const musicMood = useSpaceStore((s) => s.musicMood);
  const trackIndex = useSpaceStore((s) => s.trackIndex);
  const volume = useSpaceStore((s) => s.volume);

  const mood = findMood(musicMood);
  const track = mood.tracks[trackIndex] ?? mood.tracks[0];

  useEffect(() => {
    registerAudio(audioRef.current);
    return () => registerAudio(null);
  }, []);

  useEffect(() => setAudioVolume(volume), [volume]);

  const onTimeUpdate = () => {
    const au = audioRef.current, seek = seekRef.current;
    if (au && seek && au.duration) seek.style.width = `${(au.currentTime / au.duration) * 100}%`;
  };

  return (
    <div className={`player${playing ? " playing" : ""}`} id="player">
      <audio
        ref={audioRef}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={playNextOnEnded}
        onError={() => {
          if (audioRef.current?.getAttribute("src")) toast("Bài này không tải được. Thử bài khác nhé.");
        }}
        onTimeUpdate={onTimeUpdate}
        onEmptied={() => seekRef.current && (seekRef.current.style.width = "0%")}
      />
      <button className="round" onClick={togglePlay} aria-label={playing ? "Dừng nhạc" : "Phát nhạc"} title={playing ? "Dừng nhạc" : "Phát nhạc"}>
        <Icon name={playing ? "pause" : "play"} size={16} />
      </button>
      <button className="ghost-ic" onClick={() => stepTrack(-1)} aria-label="Bài trước" title="Bài trước">
        <Icon name="prev" size={16} />
      </button>
      <button className="ghost-ic" onClick={() => stepTrack(1)} aria-label="Bài sau" title="Bài sau">
        <Icon name="next" size={16} />
      </button>
      <div className="t">
        <b>{track.title}</b>
        <small>
          {mood.name} · {track.by}
        </small>
      </div>
      <div className="eq">
        <i />
        <i />
        <i />
      </div>
      <div className="bar line">
        <i ref={seekRef} style={{ width: "0%" }} />
      </div>
    </div>
  );
}
