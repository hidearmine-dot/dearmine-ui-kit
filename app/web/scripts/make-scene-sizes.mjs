// Sinh bản ảnh cảnh nền rộng 1200px (<id>-1200.jpg) cạnh bản gốc 2400px (<id>.jpg), để điện thoại không phải tải ảnh lớn
// (SceneLayer dùng srcset: 1200w / 2400w). Ảnh nằm ngoài git nên chạy tay mỗi khi thêm / thay ảnh — xem docs/deployment-guide.md.
//
//   node scripts/make-scene-sizes.mjs                    # thư mục mặc định: public/media/images/scenes
//   node scripts/make-scene-sizes.mjs ../mockup/images/scenes
//   node scripts/make-scene-sizes.mjs <thư mục> --force  # làm lại cả file đã có
//
// Dùng `sharp` có sẵn trong node_modules (Next cài kèm để tối ưu ảnh) — không thêm thư viện.
import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const WIDTH = 1200;
const QUALITY = 78;

const args = process.argv.slice(2);
const force = args.includes("--force");
const dir = args.find((a) => !a.startsWith("--")) ?? "public/media/images/scenes";

/** Ảnh gốc: <id>.jpg, không tính ảnh nhỏ (-thumb) và bản đã sinh (-1200). */
const isOriginal = (name) => name.endsWith(".jpg") && !/-(thumb|\d+)\.jpg$/.test(name);

async function isFresh(source, target) {
  try {
    return (await stat(target)).mtimeMs >= (await stat(source)).mtimeMs;
  } catch {
    return false;
  }
}

const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;

async function main() {
  const names = (await readdir(dir)).filter(isOriginal).sort();
  if (!names.length) {
    console.error(`Không thấy ảnh <id>.jpg nào trong ${dir}.`);
    process.exit(1);
  }
  let made = 0;
  for (const name of names) {
    const source = join(dir, name);
    const target = join(dir, name.replace(/\.jpg$/, `-${WIDTH}.jpg`));
    if (!force && (await isFresh(source, target))) continue;
    const info = await sharp(source)
      .resize({ width: WIDTH, withoutEnlargement: true })
      .jpeg({ quality: QUALITY, progressive: true, mozjpeg: true })
      .toFile(target);
    made += 1;
    console.info(`${name} → ${WIDTH}px: ${kb((await stat(source)).size)} → ${kb(info.size)}`);
  }
  console.info(made ? `Xong: ${made} ảnh.` : "Mọi ảnh đã có bản 1200px (thêm --force để làm lại).");
}

main().catch((error) => {
  console.error("Không sinh được ảnh 1200px:", error);
  process.exit(1);
});
