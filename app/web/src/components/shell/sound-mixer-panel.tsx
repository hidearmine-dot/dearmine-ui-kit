"use client";

import { AMBIENT_SOUNDS } from "@/data/ambient-sounds";
import { MOODS } from "@/data/music";
import { PHOTO_SCENES } from "@/data/scenes";
import { setAmbientLevel } from "@/lib/ambient-audio";
import { changeMood } from "@/lib/music-controller";
import { useSpaceStore } from "@/stores/space-store";
import { toast } from "@/stores/toast-store";
import { FloatingPanel } from "./floating-panel";

/** Một ảnh ngẫu nhiên cùng tâm trạng (như mockup). */
const randomSceneOf = (moodId: string) => {
  const pool = PHOTO_SCENES.filter((s) => s.mood === moodId);
  return pool[Math.floor(Math.random() * pool.length)].id;
};

/** Bảng Âm thanh: tâm trạng (đổi cả nhạc lẫn cảnh), âm lượng nhạc, 4 tiếng nền WebAudio. */
export function SoundMixerPanel() {
  const musicMood = useSpaceStore((s) => s.musicMood);
  const volume = useSpaceStore((s) => s.volume);
  const setVolume = useSpaceStore((s) => s.setVolume);
  const levels = useSpaceStore((s) => s.ambientLevels);
  const saveLevel = useSpaceStore((s) => s.setAmbientLevel);

  const onAmbient = (id: string, v: number) => {
    saveLevel(id, v);
    if (!setAmbientLevel(id, v)) toast("Trình duyệt này không phát được tiếng nền.");
  };

  return (
    <FloatingPanel name="mixer" pos="right" title="Âm thanh">
      <div className="eyebrow" style={{ marginBottom: 8 }}>
        Tâm trạng
      </div>
      <div className="moods">
        {MOODS.map((m) => (
          <button key={m.id} className={`chip${m.id === musicMood ? " on" : ""}`} title={m.hint} onClick={() => changeMood(m.id, randomSceneOf)}>
            {m.name}
          </button>
        ))}
      </div>
      <label className="vol">
        <span>Âm lượng nhạc</span>
        <input type="range" min="0" max="1" step="0.05" value={volume} onChange={(e) => setVolume(Number(e.target.value))} />
      </label>
      <div className="eyebrow" style={{ marginBottom: 4 }}>
        Tiếng nền
      </div>
      {AMBIENT_SOUNDS.map((s) => (
        <label key={s.id} className={`snd${s.filter ? "" : " off"}`}>
          <span>{s.name}</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={levels[s.id] ?? 0}
            disabled={!s.filter}
            onChange={(e) => onAmbient(s.id, Number(e.target.value))}
          />
        </label>
      ))}
      <small>Đổi tâm trạng sẽ đổi cả nhạc lẫn cảnh nền. Lo-fi: Pixabay. Jazz, Thư giãn: Kevin MacLeod (incompetech.com), CC BY 4.0.</small>
    </FloatingPanel>
  );
}
