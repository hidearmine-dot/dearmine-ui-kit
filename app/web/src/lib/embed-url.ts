// Biến link người dùng dán thành link nhúng an toàn — bảng "Xử lý link" trong docs/system-architecture.md.
// Phần YouTube chuyển nguyên từ mockup/js/my-music.js (bảng "Nhạc của tôi" dùng parseYoutube + youtubeEmbedSrc).
// Cơ sở dữ liệu chỉ lưu link gốc; link nhúng tính lại mỗi lần hiển thị bằng toEmbed().

export type YoutubeRef = { v: string | null; list: string | null };

/** `file` = file trên Drive: không biết là PDF, PowerPoint hay video → Admin tự chọn loại bài. */
export type EmbedKind = "video" | "slides" | "doc" | "sheet" | "file";
export type Embed = { kind: EmbedKind; embedUrl: string; openUrl: string };

const YOUTUBE_HOSTS = new Set(["youtube.com", "youtu.be", "youtube-nocookie.com"]);
const NOCOOKIE = "https://www.youtube-nocookie.com/embed/";
const isId = (s: string | null | undefined): s is string => /^[\w-]{6,128}$/.test(s ?? "");
/** resourcekey của file Drive chia sẻ trước 2021 (dạng `0-AbC_d…`): chỉ chữ, số, `_`, `-`. */
const isResourceKey = (s: string | null): s is string => /^[\w-]{1,128}$/.test(s ?? "");
/** Mốc giờ tối đa nhận (24 giờ) — quá thì bỏ qua, không dựng link lạ. */
const MAX_START_SECONDS = 86_400;

/** Chuẩn hoá: thêm https:// nếu thiếu, chỉ nhận http(s), bỏ www. / m. ở đầu tên máy. Sai → null. */
function parseUrl(raw: string): { host: string; seg: string[]; params: URLSearchParams } | null {
  const text = raw.trim();
  if (!text) return null;
  let u: URL;
  try {
    u = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (u.username || u.password || u.port) return null;
  return { host: u.hostname.toLowerCase().replace(/^(www|m)\./, ""), seg: u.pathname.split("/").filter(Boolean), params: u.searchParams };
}

/** Nhận: youtu.be/ID, watch?v=ID, /shorts/ID, /live/ID, /embed/ID, music.youtube.com, và ?list=… Sai → null. */
export function parseYoutube(raw: string): YoutubeRef | null {
  const p = parseUrl(raw);
  if (!p) return null;
  const host = p.host.replace(/^music\./, "");
  if (!YOUTUBE_HOSTS.has(host)) return null;
  const { seg, params } = p;
  const v = host === "youtu.be" ? seg[0] : params.get("v") || (["shorts", "live", "embed"].includes(seg[0]) ? seg[1] : null);
  const list = params.get("list");
  if (!isId(v) && !isId(list)) return null;
  return { v: isId(v) ? v : null, list: isId(list) ? list : null };
}

/** Link trình phát nhúng chính thức (không cookie), tự phát — cho "Nhạc của tôi". */
export function youtubeEmbedSrc(ref: YoutubeRef): string {
  const q = new URLSearchParams({ autoplay: "1", rel: "0" });
  if (ref.list) q.set("list", ref.list);
  return `${NOCOOKIE}${ref.v ?? "videoseries"}?${q}`;
}

/** Mốc giờ YouTube `t=90`, `t=30s`, `t=1h2m3s`, `start=45` → số giây (1 … 24 giờ). Sai khuôn → null. */
export function youtubeStartSeconds(params: URLSearchParams): number | null {
  const raw = params.get("t") ?? params.get("start");
  const m = raw ? /^(?:(\d{1,3})h)?(?:(\d{1,5})m)?(?:(\d{1,6})s?)?$/.exec(raw) : null;
  if (!m) return null;
  const seconds = Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
  return seconds > 0 && seconds <= MAX_START_SECONDS ? seconds : null;
}

function youtubeEmbed(ref: YoutubeRef, start: number | null): Embed {
  if (ref.list && !ref.v) return { kind: "video", embedUrl: `${NOCOOKIE}videoseries?list=${ref.list}`, openUrl: `https://www.youtube.com/playlist?list=${ref.list}` };
  const embed = ref.list ? `${NOCOOKIE}${ref.v}?list=${ref.list}` : `${NOCOOKIE}${ref.v}?rel=0`;
  const open = `https://www.youtube.com/watch?v=${ref.v}${ref.list ? `&list=${ref.list}` : ""}`;
  if (!start) return { kind: "video", embedUrl: embed, openUrl: open };
  return { kind: "video", embedUrl: `${embed}&start=${start}`, openUrl: `${open}&t=${start}s` };
}

// Map, không phải object thường: tra "constructor" / "__proto__" / "toString" trên object sẽ ra thuộc tính có sẵn của Object.
const DOCS = new Map<string, { kind: EmbedKind; embed: string }>([
  ["presentation", { kind: "slides", embed: "embed?start=false&loop=false" }],
  ["document", { kind: "doc", embed: "preview" }],
  ["spreadsheets", { kind: "sheet", embed: "preview" }],
]);

/** Bỏ cặp `u/<số>` (Google thêm khi đăng nhập nhiều tài khoản): /document/u/0/d/ID, /u/1/document/d/ID, /file/u/0/d/ID. */
function dropAccountIndex(seg: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < seg.length; i++) {
    if (seg[i] === "u" && /^\d{1,2}$/.test(seg[i + 1] ?? "")) i++;
    else out.push(seg[i]);
  }
  return out;
}

/** Link dán vào → { kind, embedUrl, openUrl }. Chỉ nhận YouTube, docs.google.com, drive.google.com; còn lại null. */
export function toEmbed(rawUrl: string): Embed | null {
  const p = parseUrl(rawUrl);
  if (!p) return null;
  const { host, params } = p;

  if (host === "docs.google.com") {
    const seg = dropAccountIndex(p.seg);
    const doc = DOCS.get(seg[0]);
    if (!doc || seg[1] !== "d" || !isId(seg[2])) return null;
    const base = `https://docs.google.com/${seg[0]}/d/${seg[2]}`;
    return { kind: doc.kind, embedUrl: `${base}/${doc.embed}`, openUrl: `${base}/edit` };
  }

  if (host === "drive.google.com") {
    const seg = dropAccountIndex(p.seg);
    const id = seg[0] === "file" && seg[1] === "d" ? seg[2] : seg[0] === "open" && seg.length === 1 ? params.get("id") : null;
    if (!isId(id)) return null;
    const base = `https://drive.google.com/file/d/${id}`;
    const key = params.get("resourcekey");
    const q = isResourceKey(key) ? `?resourcekey=${key}` : "";
    return { kind: "file", embedUrl: `${base}/preview${q}`, openUrl: `${base}/view${q}` };
  }

  const ref = parseYoutube(rawUrl);
  return ref ? youtubeEmbed(ref, ref.v ? youtubeStartSeconds(params) : null) : null;
}
