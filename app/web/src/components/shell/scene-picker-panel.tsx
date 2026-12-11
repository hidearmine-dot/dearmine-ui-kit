"use client";

import { Fragment } from "react";
import { MOODS } from "@/data/music";
import { isPhotoScene, photoUrl, SCENES } from "@/data/scenes";
import { useSpaceStore } from "@/stores/space-store";
import { FloatingPanel } from "./floating-panel";
import { DrawnArt } from "./scene-layer";

const GROUPS = [...MOODS.map((m) => ({ id: m.id as string, name: m.name })), { id: "draw", name: "Tranh vẽ" }];

/** Bảng Cảnh nền: ảnh chia theo tâm trạng + nhóm tranh vẽ. */
export function ScenePickerPanel() {
  const sceneId = useSpaceStore((s) => s.sceneId);
  const setScene = useSpaceStore((s) => s.setScene);

  return (
    <FloatingPanel name="scene" pos="left" title="Cảnh nền">
      {GROUPS.map((g) => (
        <Fragment key={g.id}>
          <div className="eyebrow">{g.name}</div>
          <div className="scene-grid">
            {SCENES.filter((s) => s.mood === g.id).map((s) => (
              <button
                key={s.id}
                className={`scene-opt${s.id === sceneId ? " on" : ""}`}
                onClick={() => setScene(s.id)}
                aria-pressed={s.id === sceneId}
              >
                {isPhotoScene(s) ? (
                  // Ảnh nhỏ 400px có sẵn — không qua bộ tối ưu ảnh.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img loading="lazy" alt="" src={photoUrl(s, 400)} />
                ) : (
                  <DrawnArt scene={s} />
                )}
                <span>{s.name}</span>
              </button>
            ))}
          </div>
        </Fragment>
      ))}
      <small>Ảnh từ Unsplash, có ghi tên tác giả ở góc màn hình.</small>
    </FloatingPanel>
  );
}
