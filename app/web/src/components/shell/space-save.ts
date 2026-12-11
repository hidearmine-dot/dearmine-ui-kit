"use client";

import { findMood } from "@/data/music";
import { findScene } from "@/data/scenes";
import { silenceAllAmbient } from "@/lib/ambient-audio";
import { CLEAN_SYNC, metaAfterSave, toSyncedNote, type ServerNote, type SpaceSettings, type SyncPart } from "@/lib/space-sync";
import { saveStickyNotes, saveUserSettings } from "@/server/actions/space";
import { SPACE_DEFAULTS, useSpaceStore } from "@/stores/space-store";
import { toast } from "@/stores/toast-store";

// Gửi "không gian" (cài đặt, ghi chú dán) lên máy chủ: hẹn giờ, chống gửi chồng, và dừng hẳn khi đăng xuất.
// Hook gắn vào giao diện ở use-space-sync.ts; quy tắc so bản ở lib/space-sync.ts.

export const PARTS: SyncPart[] = ["settings", "notes"];
const SAVE_DELAY_MS = 1000;

type PartData = { settings: SpaceSettings | null; notes: ServerNote[] };

/** Ghi bản máy chủ của một phần vào store mà không đánh dấu "chưa lưu". */
export function applyServer<P extends SyncPart>(part: P, data: PartData[P], serverAt: number) {
  useSpaceStore.setState((s) => {
    const sync = { ...s.sync, [part]: { ...CLEAN_SYNC, serverAt } };
    if (part === "notes") return { sync, stickyNotes: (data as ServerNote[]).map((n) => ({ ...n })) };
    const v = data as SpaceSettings | null;
    if (!v) return { sync };
    const musicMood = findMood(v.musicMood).id;
    return {
      sync,
      sceneId: findScene(v.sceneId).id,
      musicMood,
      trackIndex: musicMood === s.musicMood ? s.trackIndex : 0,
      volume: v.volume,
      youtubeLinks: v.youtubeLinks,
    };
  });
}

/**
 * - "active": đồng bộ bình thường.
 * - "signing-out": đang gửi nốt trước khi đăng xuất — không hẹn lượt mới, không áp bản máy chủ, không báo gì.
 * - "stopped": đã xoá dữ liệu (hoặc tab khác đã đăng xuất) — bỏ qua mọi kết quả về sau, không ghi store nữa.
 */
type Phase = "active" | "signing-out" | "stopped";
let phase: Phase = "active";

const timers: Partial<Record<SyncPart, ReturnType<typeof setTimeout>>> = {};
const inflight: Partial<Record<SyncPart, Promise<void>>> = {};
/** Đang trong chuỗi lưu lỗi: chỉ báo một lần cho tới khi lưu lại được. */
const failing: Record<SyncPart, boolean> = { settings: false, notes: false };

/** SpaceShell vừa gắn (đã đăng nhập): bật lại đồng bộ. */
export function startSyncing() {
  phase = "active";
}

/** Dừng hẳn: huỷ lượt đã hẹn, bỏ qua kết quả của lượt đang gửi. */
export function stopSyncing() {
  phase = "stopped";
  PARTS.forEach((part) => clearTimeout(timers[part]));
}

/** Gửi một phần lên máy chủ kèm chủ dữ liệu + bản gốc. Lỗi → giữ "chưa lưu", lần đổi kế tiếp gửi lại. */
async function send(part: SyncPart): Promise<void> {
  const s = useSpaceStore.getState();
  if (!s.ownerId) return;
  const meta = s.sync[part];
  const guard = { ownerId: s.ownerId, baseAt: meta.serverAt };
  try {
    const res =
      part === "settings"
        ? await saveUserSettings({ ...guard, sceneId: s.sceneId, musicMood: s.musicMood, volume: s.volume, youtubeLinks: s.youtubeLinks })
        : await saveStickyNotes({ ...guard, notes: s.stickyNotes.map(toSyncedNote) });

    if (phase === "stopped") return;
    if (phase === "signing-out") {
      // Chỉ cần biết đã lưu được chưa (để khỏi gửi lại); xung đột / lỗi lúc này không áp, không báo.
      if (res.ok) useSpaceStore.setState((now) => ({ sync: { ...now.sync, [part]: metaAfterSave(now.sync[part], meta.changedAt, res) } }));
      return;
    }
    if (!res.ok && res.reason === "owner") {
      // Tab mở từ tài khoản trước, phiên đã là người khác: không gửi gì thêm, tải lại để nạp đúng người.
      toast(res.message);
      window.location.reload();
      return;
    }
    if (!res.ok && res.reason === "conflict") {
      applyServer(part, res.data, res.updatedAt);
      toast(res.message);
      failing[part] = false;
      return;
    }
    useSpaceStore.setState((now) => ({ sync: { ...now.sync, [part]: metaAfterSave(now.sync[part], meta.changedAt, res) } }));
    if (res.ok) failing[part] = false;
    else if (!failing[part]) {
      failing[part] = true;
      toast(res.message);
    }
  } catch {
    if (phase !== "active") return;
    // Mất mạng hoặc máy chủ không trả lời: không chặn giao diện, báo một lần, thử lại lần sau.
    if (!failing[part]) toast("Chưa lưu được lên máy chủ. Mình sẽ thử lại khi bạn sửa tiếp.");
    failing[part] = true;
  }
}

/** Gửi một phần, ghi nhận lượt đang gửi (để không gửi chồng hai lượt cùng bản gốc → xung đột giả). */
function save(part: SyncPart): Promise<void> {
  const p = send(part).finally(() => {
    if (inflight[part] === p) delete inflight[part];
  });
  inflight[part] = p;
  return p;
}

/** Gửi ngay nếu còn thay đổi chưa lưu; đang có lượt gửi thì hẹn lượt sau. */
export async function runSave(part: SyncPart): Promise<void> {
  clearTimeout(timers[part]);
  if (phase !== "active" || !useSpaceStore.getState().sync[part].dirty) return;
  if (inflight[part]) return scheduleSave(part);
  await save(part);
}

/** Hẹn gửi sau 1 giây không thao tác. */
export function scheduleSave(part: SyncPart, delay = SAVE_DELAY_MS) {
  if (phase !== "active") return;
  clearTimeout(timers[part]);
  timers[part] = setTimeout(() => void runSave(part), delay);
}

/** Chờ gửi nốt thay đổi chưa lưu tối đa chừng này khi đăng xuất; quá thì bỏ (mất tối đa ~1 giây thao tác cuối). */
const SIGN_OUT_FLUSH_MS = 2000;

/** Đợi lượt đang gửi (nếu có) rồi gửi nốt nếu vẫn còn thay đổi chưa lưu. */
async function flushPart(part: SyncPart) {
  await inflight[part];
  if (useSpaceStore.getState().sync[part].dirty) await save(part);
}

/**
 * Trước khi đăng xuất (chốt 23/11/2026): cố gửi nốt phần chưa lưu, rồi xoá dữ liệu không gian khỏi trình duyệt
 * (ghi chú dán, link YouTube, cảnh…) để máy dùng chung không còn gì của người vừa đăng xuất.
 * Bật cờ "đang đăng xuất" NGAY ĐẦU: huỷ lượt đã hẹn, kết quả về muộn không ghi lại store / localStorage, không báo xung đột giả.
 * Tiếng nền WebAudio không nằm trong store nên phải tắt riêng, nếu không sang /login mưa vẫn kêu.
 */
export async function flushAndClearSpace(): Promise<void> {
  phase = "signing-out";
  PARTS.forEach((part) => clearTimeout(timers[part]));
  silenceAllAmbient(); // tắt ngay, không đợi gửi nốt
  await Promise.race([Promise.all(PARTS.map(flushPart)), new Promise((r) => setTimeout(r, SIGN_OUT_FLUSH_MS))]);
  stopSyncing();
  useSpaceStore.setState({ ...SPACE_DEFAULTS, youtubePlaying: null, youtubeMini: false });
  useSpaceStore.persist.clearStorage();
}
