// Vẽ tranh SVG cho cảnh "Tranh vẽ" và hạt chuyển động — chuyển nguyên cách tính từ mockup/js/scenes.js.
// Chuỗi SVG chỉ ghép từ hằng số trong data/scenes.ts (không có chữ người dùng) nên nhúng thẳng được.
import type { DrawnScene } from "@/data/scenes";

/** Số giả ngẫu nhiên cố định theo i — để tranh và hạt giống nhau mỗi lần vẽ. */
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

const ridgeY = (x: number, seed: number, base: number, amp: number) =>
  base + amp * (Math.sin(x / 260 + seed) * 0.55 + Math.sin(x / 97 + seed * 2.3) * 0.25 + Math.sin(x / 41 + seed * 5.1) * 0.08);

function ridge(seed: number, base: number, amp: number, fill: string) {
  let d = `M0 900 L0 ${ridgeY(0, seed, base, amp).toFixed(1)}`;
  for (let x = 20; x <= 1600; x += 20) d += ` L${x} ${ridgeY(x, seed, base, amp).toFixed(1)}`;
  return `<path d="${d} L1600 900Z" fill="${fill}"/>`;
}

function trees(seed: number, base: number, amp: number, fill: string, n: number) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const x = rnd(seed * 10 + i) * 1600, h = 50 + rnd(seed + i * 3) * 80, y = ridgeY(x, seed, base, amp) + 8;
    s += `<ellipse cx="${x.toFixed(0)}" cy="${(y - h / 2).toFixed(0)}" rx="${(8 + h / 9).toFixed(0)}" ry="${(h / 2).toFixed(0)}" fill="${fill}"/>`;
  }
  return s;
}

function lamps(seed: number, base: number, amp: number) {
  let s = "";
  for (let i = 0; i < 7; i++) {
    const x = 90 + i * 240 + rnd(i + 3) * 80, y = ridgeY(x, seed, base, amp) - 70 - rnd(i) * 50;
    s += `<rect x="${x - 2}" y="${y}" width="4" height="200" fill="#05100f"/>
      <circle cx="${x}" cy="${y}" r="46" fill="url(#lampGlow)" class="pulse" style="animation-delay:${(i * 0.7).toFixed(1)}s"/>
      <circle cx="${x}" cy="${y}" r="9" fill="#ffd27a"/>`;
  }
  return s;
}

export function sceneSvg(sc: DrawnScene): string {
  const n = sc.hills.length, [c1, c2, c3] = sc.sky, u = sc.id;
  const top = sc.sea ? 520 : 430, step = sc.sea ? 22 : (860 - top) / n;
  let body = "";
  sc.hills.forEach((fill, i) => {
    const base = top + i * step, amp = sc.sea ? 26 : 50 + i * 8, seed = i * 1.7 + u.length;
    body += ridge(seed, base, amp, fill);
    if (!sc.sea && i >= n - 2) body += trees(seed, base, amp, fill, 10 + i * 4);
    if (sc.lamps && i === n - 1) body += lamps(seed, base, amp);
  });
  const orb = sc.orb
    ? `<circle cx="${sc.orb[0]}" cy="${sc.orb[1]}" r="${sc.orb[2] * 3.2}" fill="url(#glow-${u})"/>
      <circle cx="${sc.orb[0]}" cy="${sc.orb[1]}" r="${sc.orb[2]}" fill="${sc.orb[3]}"/>`
    : "";
  const sea = sc.sea
    ? `<rect y="566" width="1600" height="334" fill="url(#sea-${u})"/>
      <ellipse cx="800" cy="720" rx="150" ry="170" fill="url(#glow-${u})" opacity=".55"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${620 - i * 22 + rnd(i) * 60}" y="${590 + i * 36}" width="${200 + i * 46}" height="3" rx="2" fill="#ffe0a6" opacity="${0.5 - i * 0.045}" class="shimmer" style="animation-delay:${i * 0.4}s"/>`).join("")}`
    : "";
  const glow = sc.orb ? sc.orb[3] : "#fff";
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="sky-${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".55" stop-color="${c2}"/><stop offset="1" stop-color="${c3}"/></linearGradient>
      <radialGradient id="glow-${u}"><stop offset="0" stop-color="${glow}" stop-opacity=".55"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>
      <radialGradient id="lampGlow"><stop offset="0" stop-color="#ffcf70" stop-opacity=".75"/><stop offset="1" stop-color="#ffcf70" stop-opacity="0"/></radialGradient>
      <linearGradient id="sea-${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8607a"/><stop offset=".35" stop-color="#5b3766"/><stop offset="1" stop-color="#1a1330"/></linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#sky-${u})"/>${orb}${body}${sea}</svg>`;
}

export type Particle = { kind: "star" | "fly" | "drop" | "mist"; style: Record<string, string> };

/** Hạt chuyển động phủ trên tranh vẽ: sao, đom đóm, mưa, sương. */
export function sceneParticles(sc: DrawnScene): Particle[] {
  const out: Particle[] = [];
  if (sc.stars)
    for (let i = 0; i < 70; i++)
      out.push({ kind: "star", style: { left: `${(rnd(i) * 100).toFixed(1)}%`, top: `${(rnd(i + 99) * 48).toFixed(1)}%`, animationDelay: `${(rnd(i + 7) * 5).toFixed(1)}s` } });
  if (sc.fx === "fireflies")
    for (let i = 0; i < 20; i++)
      out.push({ kind: "fly", style: { left: `${(rnd(i + 31) * 100).toFixed(1)}%`, top: `${(52 + rnd(i + 5) * 44).toFixed(1)}%`,
        animationDelay: `${(rnd(i) * 8).toFixed(1)}s`, animationDuration: `${(7 + rnd(i + 2) * 8).toFixed(1)}s` } });
  if (sc.fx === "rain")
    for (let i = 0; i < 90; i++)
      out.push({ kind: "drop", style: { left: `${(rnd(i + 11) * 104).toFixed(1)}%`, animationDelay: `${(rnd(i) * 1.4).toFixed(2)}s`,
        animationDuration: `${(0.6 + rnd(i + 4) * 0.5).toFixed(2)}s` } });
  if (sc.fx === "mist")
    for (let i = 0; i < 3; i++) out.push({ kind: "mist", style: { top: `${46 + i * 13}%`, animationDuration: `${38 + i * 14}s` } });
  return out;
}
