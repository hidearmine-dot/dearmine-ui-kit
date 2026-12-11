"use client";

import { useState } from "react";
import { DRAWN_SCENES, findScene, isPhotoScene, type DrawnScene, type Scene } from "@/data/scenes";
import { sceneParticles, sceneSvg } from "@/lib/scene-art";
import { nextSceneLayers, settleSceneLayers } from "@/lib/scene-layers";
import { useSpaceStore } from "@/stores/space-store";
import { ScenePhoto } from "./scene-photo";

/** Tranh SVG vẽ bằng code (dùng cả ở ô chọn cảnh). */
export function DrawnArt({ scene }: { scene: DrawnScene }) {
  return <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: sceneSvg(scene) }} />;
}

/**
 * Cảnh nền toàn màn hình.
 * - Lần vẽ đầu (HTML máy chủ, trước khi đọc localStorage) dùng `initialSceneId` — cảnh đã lưu trên máy chủ, không có thì
 *   cảnh mặc định — nên ảnh có ngay trong HTML và tải sớm, không còn khung nền trống chờ JS.
 * - Đổi cảnh: ảnh mới tải xong mới hiện dần đè lên ảnh cũ, rồi mới bỏ ảnh cũ (lib/scene-layers.ts).
 * - Thiếu file ảnh thì vẽ tranh "Vườn đêm"; tranh vẽ có hạt chuyển động; góc phải dưới ghi tên tác giả ảnh.
 */
export function SceneLayer({ initialSceneId }: { initialSceneId?: string }) {
  const hydrated = useSpaceStore((s) => s.hydrated);
  const storedId = useSpaceStore((s) => s.sceneId);
  const [failed, setFailed] = useState<string[]>([]);

  const scene = findScene(hydrated ? storedId : initialSceneId);
  const shown: Scene = isPhotoScene(scene) && failed.includes(scene.id) ? DRAWN_SCENES[0] : scene;
  const photo = isPhotoScene(shown) ? shown : null;
  const drawn = isPhotoScene(shown) ? null : shown;

  // Chồng lớp, dưới lên trên; lớp cuối luôn là cảnh đang hiện (cập nhật ngay trong lần vẽ khi cảnh đổi).
  const [layers, setLayers] = useState<string[]>([shown.id]);
  if (layers[layers.length - 1] !== shown.id) setLayers(nextSceneLayers(layers, shown.id, Boolean(photo)));

  const onShown = (id: string) => setLayers((ls) => settleSceneLayers(ls, id));
  const onFail = (id: string) => setFailed((f) => (f.includes(id) ? f : [...f, id]));

  return (
    <>
      <div id="scene" className={photo ? "photo" : undefined} aria-hidden="true">
        <div id="scene-art">
          {layers.map((id) => {
            const s = findScene(id);
            return isPhotoScene(s) ? (
              <ScenePhoto key={id} scene={s} instant={!hydrated} priority={!hydrated} onShown={onShown} onFail={onFail} />
            ) : (
              <DrawnArt key={id} scene={s} />
            );
          })}
        </div>
        <div id="scene-fx">
          {drawn && sceneParticles(drawn).map((p, i) => <i key={`${drawn.id}-${i}`} className={p.kind} style={p.style} />)}
        </div>
        <div className="scene-shade" />
      </div>
      <div id="scene-credit">
        {photo && (
          <>
            Ảnh:{" "}
            <a href={`https://unsplash.com/@${photo.by}`} target="_blank" rel="noopener noreferrer">
              @{photo.by}
            </a>{" "}
            · Unsplash
          </>
        )}
      </div>
    </>
  );
}
