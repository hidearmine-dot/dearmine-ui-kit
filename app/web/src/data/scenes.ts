// Cảnh nền, chép từ mockup/js/scenes.js.
// Ảnh thật (Unsplash, đã tải về public/media/images/scenes): <id>.jpg (2400px), <id>-1200.jpg (1200px, cho màn hẹp)
// và <id>-thumb.jpg (400px). Thêm ảnh: bỏ file vào thư mục, chạy `node scripts/make-scene-sizes.mjs` để sinh bản 1200px,
// rồi thêm 1 dòng vào PHOTO_SCENES — `by` là tài khoản tác giả trên Unsplash.

export type PhotoScene = {
  id: string;
  name: string;
  mood: "lofi" | "jazz" | "relax";
  by: string;
};

export type DrawnScene = {
  id: string;
  name: string;
  mood: "draw";
  sky: [string, string, string];
  /** [cx, cy, r, màu] mặt trời / mặt trăng; null = không có */
  orb: [number, number, number, string] | null;
  hills: string[];
  fx: "fireflies" | "rain" | "mist" | "none";
  stars?: boolean;
  lamps?: boolean;
  sea?: boolean;
};

export type Scene = PhotoScene | DrawnScene;

export const PHOTO_SCENES: PhotoScene[] = [
  { id: "desk-lamp", name: "Bàn học đèn vàng", mood: "lofi", by: "makitrenko" },
  { id: "blue-desk", name: "Góc bàn đêm xanh", mood: "lofi", by: "paman0744" },
  { id: "rain-glass", name: "Mưa trên kính", mood: "lofi", by: "cg" },
  { id: "tokyo", name: "Phố đêm Tokyo", mood: "lofi", by: "mattdreamsneon" },
  { id: "sax", name: "Tiếng saxophone", mood: "jazz", by: "jensth" },
  { id: "trumpet", name: "Đêm nhạc trumpet", mood: "jazz", by: "chrisbair" },
  { id: "vinyl", name: "Đĩa than", mood: "jazz", by: "chriscreations__" },
  { id: "cafe", name: "Quán cà phê góc phố", mood: "jazz", by: "ayumikubo" },
  { id: "forest", name: "Rừng sương", mood: "relax", by: "sebastian_unrau" },
  { id: "lake", name: "Hồ sớm mai", mood: "relax", by: "neilthomas" },
  { id: "ocean", name: "Biển hoàng hôn", mood: "relax", by: "sgabriel" },
  { id: "cloud-forest", name: "Núi rừng trong mây", mood: "relax", by: "pinewatt" },
];

/** 4 tranh vẽ bằng code — dùng khi người dùng chọn, hoặc dự phòng khi thiếu file ảnh. */
export const DRAWN_SCENES: DrawnScene[] = [
  { id: "garden", name: "Vườn đêm", mood: "draw", sky: ["#081226", "#17335a", "#3f6f7e"], orb: [1180, 190, 80, "#ffe9b8"],
    hills: ["#1e4a60", "#163c49", "#0f2d33", "#081c20"], fx: "fireflies", stars: true, lamps: true },
  { id: "rain", name: "Chiều mưa", mood: "draw", sky: ["#1f2533", "#3d4a5e", "#76828f"], orb: null,
    hills: ["#46566a", "#344252", "#242e3b", "#141a23"], fx: "rain" },
  { id: "sea", name: "Biển hoàng hôn", mood: "draw", sky: ["#251a47", "#a84a6b", "#f7b46c"], orb: [800, 500, 105, "#ffe0a6"],
    hills: ["#5b3462", "#3b2349"], fx: "none", sea: true, stars: true },
  { id: "dawn", name: "Núi sớm mai", mood: "draw", sky: ["#e9b7a0", "#e2a39a", "#a9bdb3"], orb: [430, 250, 58, "#fff4da"],
    hills: ["#93b2a9", "#6f978d", "#4c796f", "#2f5a51", "#193a34"], fx: "mist" },
];

export const SCENES: Scene[] = [...PHOTO_SCENES, ...DRAWN_SCENES];

export const DEFAULT_SCENE_ID = "desk-lamp";

export const isPhotoScene = (s: Scene): s is PhotoScene => s.mood !== "draw";

export function findScene(id: string | null | undefined): Scene {
  return SCENES.find((s) => s.id === id) ?? SCENES[0];
}

/** Đường dẫn ảnh: bề rộng < 1000 dùng ảnh nhỏ. */
export const photoUrl = (s: PhotoScene, width: number) =>
  `/media/images/scenes/${s.id}${width < 1000 ? "-thumb" : ""}.jpg`;

/** srcset ảnh nền toàn màn hình: màn hẹp lấy bản 1200px, màn lớn lấy bản 2400px (đi kèm `sizes="100vw"`). */
export const photoSrcSet = (s: PhotoScene) => {
  const base = `/media/images/scenes/${s.id}`;
  return `${base}-1200.jpg 1200w, ${base}.jpg 2400w`;
};
