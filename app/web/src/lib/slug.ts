// Đường dẫn khoá học (/courses/<slug>): chữ thường, không dấu, nối bằng gạch ngang; duy nhất trong bảng courses.

export const MAX_SLUG_LENGTH = 80;
const FALLBACK_SLUG = "khoa-hoc";

/** "Nghiên cứu Amazon 30K+" → "nghien-cuu-amazon-30k". Không còn chữ nào → "khoa-hoc". */
export function slugify(text: string): string {
  const slug = text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/g, "");
  return slug || FALLBACK_SLUG;
}

/** Nối đuôi vào slug mà vẫn không quá 80 ký tự, không để hai gạch ngang liền nhau ở chỗ nối. */
const withSuffix = (base: string, suffix: string) => `${base.slice(0, MAX_SLUG_LENGTH - suffix.length).replace(/-+$/g, "")}${suffix}`;

/** `base` đã có khoá khác dùng → thêm -2, -3… cho tới khi chưa ai dùng. */
export function uniqueSlug(base: string, taken: ReadonlySet<string>): string {
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) {
    const candidate = withSuffix(base, `-${n}`);
    if (!taken.has(candidate)) return candidate;
  }
}

/**
 * Đường dẫn của khoá đã xoá mềm: "ppc" → "ppc-da-xoa-1a2b3c" (6 ký tự đầu của id khoá).
 * Cột slug là duy nhất trên cả bảng, nên khoá đã xoá phải nhả đường dẫn cũ thì khoá sau mới dùng lại được.
 */
export function deletedSlug(slug: string, courseId: string): string {
  return withSuffix(slug, `-da-xoa-${courseId.replace(/-/g, "").slice(0, 6)}`);
}

/**
 * Đường dẫn này có phải do máy sinh từ tên không: đúng bản không dấu của tên, hoặc bản đó kèm -2, -3… (vì trùng khoá khác).
 * Form soạn khoá dùng để biết đường dẫn còn "đi theo tên" hay Admin đã tự đặt.
 */
export function isAutoSlug(slug: string, title: string): boolean {
  const base = slugify(title);
  if (slug === base) return true;
  const numbered = /-(\d+)$/.exec(slug);
  return numbered !== null && Number(numbered[1]) >= 2 && slug === withSuffix(base, numbered[0]);
}
