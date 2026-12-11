"use client";

import { useEffect } from "react";
import { silenceAllAmbient } from "@/lib/ambient-audio";
import { pauseMusic } from "@/lib/music-controller";
import { SPACE_DEFAULTS, SPACE_STORAGE_KEY, spaceStorage, useSpaceStore } from "@/stores/space-store";
import { stopSyncing } from "./space-save";

/** Chủ dữ liệu trong bản localStorage mới; đọc không được thì coi như không rõ (null). */
function ownerOf(raw: string): string | null {
  try {
    const owner = (JSON.parse(raw) as { state?: { ownerId?: unknown } }).state?.ownerId;
    return typeof owner === "string" ? owner : null;
  } catch {
    return null;
  }
}

/**
 * Đăng xuất ở tab khác (tab đó xoá khoá `dm-space`) hoặc tab khác đã là người khác (ownerId đổi):
 * tab này thôi ghi localStorage, xoá dữ liệu của người cũ khỏi bộ nhớ, tắt tiếng, rồi tải lại để máy chủ quyết
 * (hết phiên → trang đăng nhập; người mới → nạp đúng không gian của họ).
 */
export function useSignOutElsewhere() {
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.storageArea !== localStorage) return;
      // e.key === null: cả localStorage vừa bị xoá
      if (e.key !== null && e.key !== SPACE_STORAGE_KEY) return;
      const mine = useSpaceStore.getState().ownerId;
      if (!mine) return;
      if (e.key !== null && e.newValue !== null) {
        const owner = ownerOf(e.newValue);
        // Tab mới của chính mình (hoặc bản chưa gắn chủ) ghi đè: không phải đăng xuất
        if (owner === null || owner === mine) return;
      }
      spaceStorage.lock();
      stopSyncing();
      silenceAllAmbient();
      pauseMusic();
      useSpaceStore.setState({ ...SPACE_DEFAULTS, youtubePlaying: null, youtubeMini: false });
      window.location.reload();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
}
