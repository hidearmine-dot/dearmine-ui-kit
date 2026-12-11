"use client";

import { useEffect } from "react";
import { useSpaceStore } from "@/stores/space-store";
import { SceneLayer } from "./scene-layer";

/** Cảnh nền cho màn đăng nhập (không có dock, nhạc, bảng nổi): hiện đúng cảnh người dùng đã chọn lần trước trên máy này. */
export function LoginScene() {
  useEffect(() => {
    void Promise.resolve(useSpaceStore.persist.rehydrate()).then(() => useSpaceStore.setState({ hydrated: true }));
  }, []);
  return <SceneLayer />;
}
