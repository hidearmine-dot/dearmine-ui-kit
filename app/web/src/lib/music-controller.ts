// Điều khiển thẻ <audio> duy nhất của thanh nhạc — cách chạy giữ như A.loadTrack / A.acts.play / A.acts.track của mockup.
// Thẻ <audio> do MusicPlayer tạo và đăng ký vào đây, để bảng Âm thanh (đổi tâm trạng) và "Nhạc của tôi" cùng điều khiển được.
import { findMood, trackSrc } from "@/data/music";
import { useSpaceStore } from "@/stores/space-store";
import { toast } from "@/stores/toast-store";

let audio: HTMLAudioElement | null = null;

export function registerAudio(el: HTMLAudioElement | null) {
  audio = el;
}

const PLAY_FAILED = "Chưa phát được nhạc — kiểm tra mạng rồi bấm phát lại nhé.";

function currentTrack() {
  const { musicMood, trackIndex } = useSpaceStore.getState();
  const mood = findMood(musicMood);
  const track = mood.tracks[trackIndex] ?? mood.tracks[0];
  return { mood, track };
}

function startPlayback(el: HTMLAudioElement) {
  // Hai nguồn nhạc loại trừ nhau: phát nhạc nền thì tắt YouTube
  useSpaceStore.getState().stopYoutube();
  el.play().catch((err: unknown) => {
    // Bị ngắt vì đổi bài ngay sau đó thì không phải lỗi
    if (err instanceof DOMException && err.name === "AbortError") return;
    toast(PLAY_FAILED);
  });
}

/** Nạp bài hiện tại theo store; autoplay = phát luôn. */
export function loadTrack(autoplay: boolean) {
  if (!audio) return;
  const { mood, track } = currentTrack();
  audio.src = trackSrc(mood.id, track);
  if (autoplay) startPlayback(audio);
}

/** Nút phát / dừng. */
export function togglePlay() {
  if (!audio) return;
  if (!audio.getAttribute("src")) return loadTrack(true);
  if (audio.paused) startPlayback(audio);
  else audio.pause();
}

function moveTrackIndex(delta: number) {
  const { mood } = currentTrack();
  const n = mood.tracks.length;
  const { trackIndex, setTrackIndex } = useSpaceStore.getState();
  setTrackIndex((trackIndex + delta + n) % n);
}

/** Bài trước (-1) / bài sau (+1). Đang phát thì phát tiếp bài mới; chưa nạp bài nào thì bấm là phát luôn. */
export function stepTrack(delta: number) {
  if (!audio) return;
  const autoplay = !audio.paused || !audio.getAttribute("src");
  moveTrackIndex(delta);
  loadTrack(autoplay);
}

/**
 * Hết bài: sang bài sau và LUÔN phát. Không dùng stepTrack vì lúc `ended` tới,
 * thẻ <audio> đã tự chuyển sang paused — stepTrack sẽ tưởng người dùng đang dừng nhạc.
 */
export function playNextOnEnded() {
  if (!audio) return;
  moveTrackIndex(1);
  loadTrack(true);
}

/** Đổi tâm trạng: đổi danh sách nhạc (về bài đầu) + chuyển sang một ảnh cùng nhóm; đang phát thì phát tiếp bài mới. */
export function changeMood(moodId: string, pickSceneId: (moodId: string) => string) {
  const wasPlaying = !!audio && !audio.paused;
  const store = useSpaceStore.getState();
  const mood = findMood(moodId);
  store.setMood(mood.id);
  store.setScene(pickSceneId(mood.id));
  if (audio && (wasPlaying || audio.getAttribute("src"))) loadTrack(wasPlaying);
}

/** Dừng nhạc nền (khi YouTube bắt đầu phát). */
export function pauseMusic() {
  audio?.pause();
}

export function setAudioVolume(v: number) {
  if (audio) audio.volume = v;
}
