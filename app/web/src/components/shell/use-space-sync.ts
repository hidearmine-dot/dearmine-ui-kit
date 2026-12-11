"use client";

import { useEffect, useRef } from "react";
import { decideSync, isSameOwner, type ServerSpace, type SyncPart } from "@/lib/space-sync";
import { SPACE_DEFAULTS, useSpaceStore } from "@/stores/space-store";
import { toast } from "@/stores/toast-store";
import { applyServer, PARTS, runSave, scheduleSave, startSyncing, stopSyncing } from "./space-save";

// Đồng bộ "không gian" (cảnh, nhạc, âm lượng, link YouTube, ghi chú dán) giữa localStorage và máy chủ.
// localStorage vẫn là nguồn hiển thị tức thì; máy chủ giúp mở trên máy khác vẫn thấy. Quy tắc: lib/space-sync.ts.
// Gửi lên / đăng xuất: space-save.ts.

export { flushAndClearSpace } from "./space-save";

/** Máy chủ thắng trong khi máy này còn thay đổi chưa gửi: báo cho người dùng biết (cùng câu với khi lưu gặp xung đột). */
const SERVER_WON: Record<SyncPart, string> = {
  settings: "Cài đặt vừa đổi ở máy khác. Mình đã lấy bản mới nhất.",
  notes: "Ghi chú vừa được sửa ở máy khác. Mình đã lấy bản mới nhất.",
};

/** Lần mở đầu: so từng phần với bản máy chủ theo bản gốc. Trả về các phần cần đẩy lên. */
function reconcile(server: ServerSpace): SyncPart[] {
  if (!isSameOwner(useSpaceStore.getState().ownerId, server.userId)) {
    // Trình duyệt này trước đó dùng tài khoản khác: bỏ dữ liệu đó, không đẩy sang tài khoản này.
    useSpaceStore.setState({ ...SPACE_DEFAULTS, youtubePlaying: null, youtubeMini: false });
  }
  useSpaceStore.setState({ ownerId: server.userId });
  const at = { settings: server.settingsAt, notes: server.notesAt };
  return PARTS.filter((part) => {
    const meta = useSpaceStore.getState().sync[part];
    const decision = decideSync(meta, at[part]);
    if (decision === "apply-server") {
      applyServer(part, part === "settings" ? server.settings : server.notes, at[part]);
      if (meta.dirty) toast(SERVER_WON[part]);
    }
    return decision === "push-local";
  });
}

/** Gắn một lần trong SpaceShell. `server` là bản nạp lúc mở app (app/(space)/layout.tsx); chỉ dùng bản đầu tiên. */
export function useSpaceSync(server: ServerSpace) {
  const hydrated = useSpaceStore((s) => s.hydrated);
  const firstServer = useRef(server);

  useEffect(() => {
    if (!hydrated) return;
    startSyncing();
    reconcile(firstServer.current).forEach((part) => void runSave(part));

    const unsubscribe = useSpaceStore.subscribe((s, prev) => {
      for (const part of PARTS) if (s.sync[part].dirty && s.sync[part].changedAt !== prev.sync[part].changedAt) scheduleSave(part);
    });
    // Rời tab / đóng tab khi còn thay đổi chưa gửi → gửi ngay
    const flush = () => PARTS.forEach((part) => void runSave(part));
    const onVisibility = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);

    return () => {
      unsubscribe();
      stopSyncing();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
    };
  }, [hydrated]);
}
