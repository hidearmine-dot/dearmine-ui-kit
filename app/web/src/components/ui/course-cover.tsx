import type { CSSProperties } from "react";

/** Ảnh bìa khoá học: màu sinh từ `hue` + chữ cái đầu nghiêng cỡ lớn (như `cover()` của mockup). */
export function CourseCover({ title, hue, tag }: { title: string; hue: number; tag?: string | null }) {
  return (
    <div className="cover" style={{ "--h": hue } as CSSProperties} data-l={title.trim().charAt(0)} aria-hidden={tag ? undefined : true}>
      {tag && <span className="tag">{tag}</span>}
    </div>
  );
}

/** Nhãn trên bìa: "Bắt buộc" (được giao cho tôi) ưu tiên hơn "Mới" (xuất bản trong 14 ngày). */
export function courseTag(c: { required: boolean; isNew: boolean }): string | null {
  if (c.required) return "Bắt buộc";
  if (c.isNew) return "Mới";
  return null;
}
