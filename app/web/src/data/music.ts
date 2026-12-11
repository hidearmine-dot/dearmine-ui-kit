// Nhạc nền theo tâm trạng, chép từ mockup/js/data.js (A.moods).
// File: public/media/audio/<tâm trạng>/<file>.mp3.
// Lo-fi: Pixabay (Pixabay Content License, không bắt buộc ghi tên).
// Jazz, Thư giãn: Kevin MacLeod, incompetech.com — CC BY 4.0, BẮT BUỘC ghi tên tác giả.

export type MoodId = "lofi" | "jazz" | "relax";

export type Track = { title: string; by: string; file: string };

export type Mood = { id: MoodId; name: string; hint: string; tracks: Track[] };

const t = (title: string, by: string, file: string): Track => ({ title, by, file });

export const MOODS: Mood[] = [
  { id: "lofi", name: "Lo-fi", hint: "Nhịp chậm, êm, để tập trung", tracks: [
    t("Lofi Sunny Cafe", "alex-morgan", "lofi-sunny-cafe"), t("Lofi Chill", "danyvin", "lofi-chill"),
    t("Lofi Midnight Club", "alex-morgan", "lofi-midnight-club"), t("Beautiful Lofi", "ZephiraMusic", "beautiful-lofi"),
    t("Lofi Coffee Shop", "alex-morgan", "lofi-coffee-shop"), t("Lofi Focus", "ZephiraMusic", "lofi-focus"),
  ] },
  { id: "jazz", name: "Jazz", hint: "Ấm, có nhịp, hợp việc nhẹ", tracks: [
    t("Lobby Time", "Kevin MacLeod", "lobby-time"), t("Bass Walker", "Kevin MacLeod", "bass-walker"),
    t("Airport Lounge", "Kevin MacLeod", "airport-lounge"), t("Night on the Docks", "Kevin MacLeod", "night-on-the-docks-sax"),
    t("Cool Vibes", "Kevin MacLeod", "cool-vibes"),
  ] },
  { id: "relax", name: "Thư giãn", hint: "Piano và nhạc nền để nghỉ, thở", tracks: [
    t("Meditation Impromptu", "Kevin MacLeod", "meditation-impromptu-01"), t("Dreamy Flashback", "Kevin MacLeod", "dreamy-flashback"),
    t("Wholesome", "Kevin MacLeod", "wholesome"), t("Clean Soul", "Kevin MacLeod", "clean-soul"),
    t("Ethereal Relaxation", "Kevin MacLeod", "ethereal-relaxation"),
  ] },
];

export const findMood = (id: string): Mood => MOODS.find((m) => m.id === id) ?? MOODS[0];

export const trackSrc = (mood: MoodId, track: Track) => `/media/audio/${mood}/${track.file}.mp3`;
