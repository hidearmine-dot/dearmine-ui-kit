import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_SCENE_ID } from "@/data/scenes";
import type { MoodId } from "@/data/music";
import { toggleHomeWidget, type HomeWidgetId } from "@/lib/home-widgets";
import { CLEAN_SYNC, LEGACY_SYNC, MAX_YOUTUBE_LINKS, type SyncMeta, type SyncPart } from "@/lib/space-sync";
import { createSpaceStorage } from "./space-storage";

export { MAX_STICKY_NOTES, MAX_YOUTUBE_LINKS } from "@/lib/space-sync";

/** Bảng nổi mở từ dock. "timer" là viên đồng hồ trên cùng. */
export type PanelName = "scene" | "mixer" | "mymusic" | "timer";

export type StickyNote = {
  id: string;
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** "" = kính tối mặc định */
  color: string;
  open: boolean;
};

export type PersistedSpace = {
  sceneId: string;
  musicMood: MoodId;
  trackIndex: number;
  volume: number;
  ambientLevels: Record<string, number>;
  openPanels: PanelName[];
  youtubeLinks: string[];
  stickyNotes: StickyNote[];
  /** tiện ích đang bật ở trang chủ (rỗng = chỉ ngày, lời chào, giờ). Chỉ lưu ở máy này, không đồng bộ lên máy chủ. */
  homeWidgets: HomeWidgetId[];
  /** người dùng sở hữu dữ liệu trong localStorage (null = chưa gắn với ai) — xem lib/space-sync.ts */
  ownerId: string | null;
  /** trạng thái đồng bộ lên máy chủ của từng phần */
  sync: Record<SyncPart, SyncMeta>;
};

type TransientState = {
  /** đã đọc xong localStorage — trước đó không vẽ phần phụ thuộc dữ liệu đã lưu */
  hydrated: boolean;
  /** link YouTube đang phát trong "Nhạc của tôi" (null = không phát) */
  youtubePlaying: string | null;
  /** bảng "Nhạc của tôi" đang thu nhỏ (chỉ còn tiêu đề, nhạc vẫn phát) */
  youtubeMini: boolean;
};

type Actions = {
  setScene: (id: string) => void;
  setMood: (mood: MoodId) => void;
  setTrackIndex: (i: number) => void;
  setVolume: (v: number) => void;
  setAmbientLevel: (id: string, v: number) => void;
  togglePanel: (name: PanelName) => void;
  closePanel: (name: PanelName) => void;
  playYoutube: (url: string) => void;
  stopYoutube: () => void;
  toggleYoutubeMini: () => void;
  removeYoutubeLink: (url: string) => void;
  setStickyNotes: (notes: StickyNote[]) => void;
  updateSticky: (id: string, patch: Partial<StickyNote>) => void;
  toggleHomeWidget: (id: HomeWidgetId) => void;
};

export type SpaceState = PersistedSpace & TransientState & Actions;

/** Giá trị mặc định của phần lưu được — dùng khi tạo store và khi bỏ dữ liệu của người dùng khác (use-space-sync.ts). */
export const SPACE_DEFAULTS: PersistedSpace = {
  sceneId: DEFAULT_SCENE_ID,
  musicMood: "lofi",
  trackIndex: 0,
  volume: 0.6,
  ambientLevels: {},
  openPanels: [],
  youtubeLinks: [],
  stickyNotes: [],
  homeWidgets: [],
  ownerId: null,
  sync: { settings: CLEAN_SYNC, notes: CLEAN_SYNC },
};

/** Khoá localStorage của store (tab khác đọc khoá này để biết người dùng đã đăng xuất — use-sign-out-elsewhere.ts). */
export const SPACE_STORAGE_KEY = "dm-space";

/** Nơi lưu: gom ghi 300ms, khoá được khi tab không còn là của người đang đăng nhập (space-storage.ts). */
export const spaceStorage = createSpaceStorage<Partial<PersistedSpace>>();

/** Người dùng vừa đổi phần này ở máy này: đánh dấu chưa lưu (use-space-sync.ts lưu sau 1 giây không thao tác). */
const touched = (s: SpaceState, part: SyncPart): Pick<PersistedSpace, "sync"> => ({
  sync: { ...s.sync, [part]: { ...s.sync[part], dirty: true, changedAt: Date.now() } },
});

export const useSpaceStore = create<SpaceState>()(
  persist(
    (set) => ({
      ...SPACE_DEFAULTS,
      hydrated: false,
      youtubePlaying: null,
      youtubeMini: false,

      setScene: (sceneId) => set((s) => ({ sceneId, ...touched(s, "settings") })),
      setMood: (musicMood) => set((s) => ({ musicMood, trackIndex: 0, ...touched(s, "settings") })),
      setTrackIndex: (trackIndex) => set({ trackIndex }),
      setVolume: (volume) => set((s) => ({ volume, ...touched(s, "settings") })),
      setAmbientLevel: (id, v) => set((s) => ({ ambientLevels: { ...s.ambientLevels, [id]: v } })),
      togglePanel: (name) =>
        set((s) => {
          const open = s.openPanels.includes(name);
          // "Nhạc của tôi" đang mở: bấm dock lần nữa thì thu nhỏ / mở rộng chứ không đóng (để nhạc không tắt)
          if (open && name === "mymusic") return { youtubeMini: !s.youtubeMini };
          if (open) return { openPanels: s.openPanels.filter((p) => p !== name) };
          return { openPanels: [...s.openPanels, name] };
        }),
      closePanel: (name) =>
        set((s) => ({
          openPanels: s.openPanels.filter((p) => p !== name),
          // Đóng bảng "Nhạc của tôi" là tắt nhạc YouTube (thu nhỏ thì vẫn phát)
          youtubePlaying: name === "mymusic" ? null : s.youtubePlaying,
          youtubeMini: name === "mymusic" ? false : s.youtubeMini,
        })),
      playYoutube: (url) =>
        set((s) => ({
          youtubePlaying: url,
          youtubeLinks: [url, ...s.youtubeLinks.filter((u) => u !== url)].slice(0, MAX_YOUTUBE_LINKS),
          ...touched(s, "settings"),
        })),
      stopYoutube: () => set({ youtubePlaying: null }),
      toggleYoutubeMini: () => set((s) => ({ youtubeMini: !s.youtubeMini })),
      removeYoutubeLink: (url) => set((s) => ({ youtubeLinks: s.youtubeLinks.filter((u) => u !== url), ...touched(s, "settings") })),
      setStickyNotes: (stickyNotes) => set((s) => ({ stickyNotes, ...touched(s, "notes") })),
      updateSticky: (id, patch) =>
        set((s) => {
          const note = s.stickyNotes.find((n) => n.id === id);
          // Không đổi gì (ví dụ đo lại cỡ lúc vừa mở tờ) → không đánh dấu chưa lưu
          if (!note || (Object.keys(patch) as (keyof StickyNote)[]).every((k) => note[k] === patch[k])) return s;
          return { stickyNotes: s.stickyNotes.map((n) => (n.id === id ? { ...n, ...patch } : n)), ...touched(s, "notes") };
        }),
      toggleHomeWidget: (id) => set((s) => ({ homeWidgets: toggleHomeWidget(s.homeWidgets, id) })),
    }),
    {
      name: SPACE_STORAGE_KEY,
      // Bản 2 (GĐ8): thêm ownerId + sync để đồng bộ lên máy chủ
      version: 2,
      storage: spaceStorage,
      // Đọc localStorage sau khi React gắn xong (xem SpaceShell) để HTML máy chủ và lần vẽ đầu khớp nhau
      skipHydration: true,
      migrate: (persisted, version) => {
        const old = (persisted ?? {}) as Partial<PersistedSpace>;
        // Dữ liệu bản 1 chưa từng đồng bộ: giữ lại, để lần mở đầu tiên so với bản máy chủ
        if (version < 2) return { ...old, ownerId: null, sync: { settings: LEGACY_SYNC, notes: LEGACY_SYNC } };
        return old;
      },
      partialize: (s): PersistedSpace => ({
        sceneId: s.sceneId,
        musicMood: s.musicMood,
        trackIndex: s.trackIndex,
        volume: s.volume,
        ambientLevels: s.ambientLevels,
        openPanels: s.openPanels,
        youtubeLinks: s.youtubeLinks,
        stickyNotes: s.stickyNotes,
        homeWidgets: s.homeWidgets,
        ownerId: s.ownerId,
        sync: s.sync,
      }),
    },
  ),
);
