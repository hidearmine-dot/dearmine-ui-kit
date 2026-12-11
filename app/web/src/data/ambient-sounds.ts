// Tiếng nền sinh bằng WebAudio, chép từ mockup/js/data.js (A.sounds).
// filter: [kiểu lọc, tần số]; không có filter = chưa có tiếng (hiện mờ, không kéo được).

export type AmbientSound = {
  id: string;
  name: string;
  filter?: [BiquadFilterType, number];
  /** tần số dao động âm lượng (Hz), tạo cảm giác sóng / gió */
  lfo?: number;
};

export const AMBIENT_SOUNDS: AmbientSound[] = [
  { id: "rain", name: "Mưa rơi", filter: ["highpass", 1400] },
  { id: "wave", name: "Sóng biển", filter: ["lowpass", 500], lfo: 0.12 },
  { id: "wind", name: "Gió", filter: ["bandpass", 320], lfo: 0.07 },
  { id: "stream", name: "Suối chảy", filter: ["bandpass", 2200] },
  { id: "fire", name: "Lửa trại" },
  { id: "bird", name: "Chim hót" },
  { id: "cafe", name: "Quán cà phê" },
  { id: "keys", name: "Bàn phím" },
];
