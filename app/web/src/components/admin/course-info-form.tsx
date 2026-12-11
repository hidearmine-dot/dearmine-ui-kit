"use client";

import { useState, type CSSProperties, type FormEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { isAutoSlug, slugify } from "@/lib/slug";
import { MAX_DESCRIPTION_LENGTH, MAX_NAME_LENGTH } from "@/lib/validation/admin-courses";
import { saveCourseInfo } from "@/server/actions/admin-courses";
import type { AdminCategory, AdminCourse } from "@/server/queries/admin-courses";
import { toast } from "@/stores/toast-store";
import { useAdminAction } from "./use-admin-action";

type Info = Pick<AdminCourse, "title" | "description" | "categoryId" | "teacherName" | "coverHue" | "slug">;

/**
 * Thông tin khoá: tên, chủ đề, người hướng dẫn, mô tả, đường dẫn, màu bìa.
 * Khoá chưa từng đăng: đường dẫn tự đi theo tên (không dấu) cho tới khi Admin tự sửa; máy chủ chuẩn hoá lại và thêm -2, -3… nếu trùng.
 * Khoá đã đăng (kể cả đang gỡ về nháp): link đã tới tay học viên, nên đổi tên KHÔNG kéo đường dẫn đổi theo — chỉ đổi khi Admin sửa ô đường dẫn.
 */
export function CourseInfoForm({ course, categories }: { course: AdminCourse; categories: AdminCategory[] }) {
  const { pending, run } = useAdminAction();
  const saved: Info = { title: course.title, description: course.description, categoryId: course.categoryId, teacherName: course.teacherName, coverHue: course.coverHue, slug: course.slug };
  const [info, setInfo] = useState<Info>(saved);
  const everPublished = course.status === "published" || course.publishedAt !== null;
  // Đường dẫn đang "đi theo tên" nếu nó do máy sinh từ tên hiện tại (kể cả bản có -2, -3… vì trùng, ví dụ "khoa-hoc-moi-2" của khoá vừa tạo).
  const [slugFollowsTitle, setSlugFollowsTitle] = useState(!everPublished && isAutoSlug(course.slug, course.title));
  const dirty = (Object.keys(saved) as (keyof Info)[]).some((k) => saved[k] !== info[k]);

  const set = <K extends keyof Info>(key: K, value: Info[K]) => setInfo((prev) => ({ ...prev, [key]: value }));
  const onTitle = (title: string) => setInfo((prev) => ({ ...prev, title, slug: slugFollowsTitle ? slugify(title) : prev.slug }));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    run(() => saveCourseInfo({ id: course.id, ...info }), {
      onOk: (res) => {
        if (res.slug !== slugify(info.slug || info.title)) toast(`Đường dẫn đã có khoá khác dùng, mình đổi thành “${res.slug}”.`);
        else toast("Đã lưu thông tin khoá.");
      },
    });
  };

  return (
    <form onSubmit={onSubmit} aria-busy={pending}>
      <label className="lb" htmlFor="course-title">
        Tên khoá học
      </label>
      <div className="field">
        <input id="course-title" value={info.title} maxLength={MAX_NAME_LENGTH} required onChange={(e) => onTitle(e.target.value)} />
      </div>
      <div className="two">
        <div>
          <label className="lb" htmlFor="course-category">
            Chủ đề
          </label>
          <div className="field">
            <select id="course-category" value={info.categoryId ?? ""} onChange={(e) => set("categoryId", e.target.value || null)}>
              <option value="">Chưa có chủ đề</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="lb" htmlFor="course-teacher">
            Người hướng dẫn
          </label>
          <div className="field">
            <input id="course-teacher" value={info.teacherName} maxLength={MAX_NAME_LENGTH} onChange={(e) => set("teacherName", e.target.value)} />
          </div>
        </div>
      </div>
      <label className="lb" htmlFor="course-desc">
        Mô tả
      </label>
      <textarea
        id="course-desc"
        className="pad"
        rows={3}
        value={info.description}
        maxLength={MAX_DESCRIPTION_LENGTH}
        placeholder="Khoá này giúp bạn…"
        onChange={(e) => set("description", e.target.value)}
      />
      <div className="two">
        <div>
          <label className="lb" htmlFor="course-slug">
            Đường dẫn
          </label>
          <div className="field">
            <small aria-hidden="true">/courses/</small>
            <input
              id="course-slug"
              value={info.slug}
              maxLength={160}
              onChange={(e) => {
                setSlugFollowsTitle(false);
                set("slug", e.target.value);
              }}
              onBlur={() => info.slug.trim() && set("slug", slugify(info.slug))}
              aria-describedby={everPublished ? "course-slug-hint" : undefined}
            />
          </div>
          {everPublished && (
            <small id="course-slug-hint" className="form-hint">
              Đổi đường dẫn làm link cũ không mở được nữa.
            </small>
          )}
        </div>
        <div>
          <label className="lb" htmlFor="course-hue">
            Màu bìa
          </label>
          <div className="field">
            <span className="lic swatch" style={{ "--h": info.coverHue } as CSSProperties} aria-hidden="true" />
            <input id="course-hue" type="range" min={0} max={359} value={info.coverHue} onChange={(e) => set("coverHue", Number(e.target.value))} />
          </div>
        </div>
      </div>
      <div className="row" style={{ marginTop: 16 }}>
        <button type="submit" className="btn" disabled={pending || !dirty || !info.title.trim()}>
          <Icon name="check" size={14} /> {pending ? "Đang lưu…" : "Lưu thông tin khoá"}
        </button>
        {dirty && !pending && <small>Có thay đổi chưa lưu.</small>}
      </div>
    </form>
  );
}
