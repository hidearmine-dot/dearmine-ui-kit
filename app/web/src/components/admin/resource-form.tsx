"use client";

import { useState, type FormEvent } from "react";
import { LessonEmbed } from "@/components/learn/lesson-embed";
import { Icon } from "@/components/ui/icon";
import {
  checkResourceSource,
  embedForResource,
  RESOURCE_TYPES_FOR_KIND,
  RESOURCE_TYPE_NAME,
  type ResourceType,
} from "@/lib/resource-source";
import { MAX_NAME_LENGTH, MAX_URL_LENGTH } from "@/lib/validation/admin-courses";
import { MAX_NOTE_LENGTH } from "@/lib/validation/library";
import { saveResource } from "@/server/actions/admin-library";
import type { AdminResource, LibraryFolder } from "@/server/queries/library";
import { useAdminAction } from "./use-admin-action";

const KIND_NAME = { video: "video YouTube", slides: "Google Slides", doc: "Google Docs", sheet: "Google Sheets", file: "file trên Google Drive" } as const;

type Props = {
  /** null = tài liệu mới */
  resource: AdminResource | null;
  folders: LibraryFolder[];
  onClose: () => void;
};

/**
 * Form tài liệu: dán link → toEmbed ngay trong trình duyệt → tự điền loại + xem trước; file Drive phải tự chọn loại.
 * Link sai thì báo lỗi và không gửi lên máy chủ (máy chủ vẫn kiểm lại).
 */
export function ResourceForm({ resource, folders, onClose }: Props) {
  const { pending, run } = useAdminAction();
  const [title, setTitle] = useState(resource?.title ?? "");
  const [url, setUrl] = useState(resource?.sourceUrl ?? "");
  const [picked, setPicked] = useState<ResourceType | null>(resource?.type ?? null);
  const [note, setNote] = useState(resource?.note ?? "");
  const [folderId, setFolderId] = useState(resource?.folderId ?? "");
  const [touched, setTouched] = useState(Boolean(resource));

  // Loại đã chọn chỉ có nghĩa với file Drive; link khác tự biết loại.
  const raw = checkResourceSource(url, null);
  const embed = raw.embed;
  const allowed = embed ? RESOURCE_TYPES_FOR_KIND[embed.kind] : [];
  const type: ResourceType | null = embed && allowed.length > 1 ? (picked && allowed.includes(picked) ? picked : null) : (allowed[0] ?? null);
  const check = checkResourceSource(url, type);
  const showError = touched && url.trim() !== "" && !check.ok;
  const preview = type ? embedForResource(url, type) : embed;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!check.ok) return;
    const payload = { id: resource?.id ?? null, title, type: check.type, sourceUrl: url, folderId: folderId || null, note };
    run(() => saveResource(payload), { success: resource ? "Đã lưu tài liệu." : "Đã thêm tài liệu vào kho.", onOk: onClose });
  };

  const formId = `resource-form-${resource?.id ?? "new"}`;
  return (
    <form id={formId} className="soft lesson-form" onSubmit={onSubmit} aria-busy={pending}>
      <div className="row between">
        <b>{resource ? `Sửa tài liệu: ${resource.title}` : "Tài liệu mới từ link"}</b>
        <button type="button" className="ghost-ic" aria-label="Đóng form tài liệu" title="Đóng" onClick={onClose}>
          <Icon name="close" size={14} />
        </button>
      </div>

      <label className="lb" htmlFor={`${formId}-url`}>
        Link tài liệu
      </label>
      <div className="field">
        <Icon name="link" size={16} />
        <input
          id={`${formId}-url`}
          value={url}
          maxLength={MAX_URL_LENGTH}
          placeholder="Dán link YouTube, Google Drive, Docs, Sheets hoặc Slides"
          aria-invalid={showError || undefined}
          aria-describedby={`${formId}-hint`}
          onChange={(e) => setUrl(e.target.value)}
          onBlur={() => setTouched(true)}
        />
      </div>
      <small id={`${formId}-hint`} className={`form-hint${showError ? " bad" : ""}`} role={showError ? "alert" : undefined}>
        {showError && !check.ok
          ? check.message
          : embed && type
            ? `Nhận ra ${KIND_NAME[embed.kind]} → loại tài liệu: ${RESOURCE_TYPE_NAME[type]}.`
            : embed
              ? "Đây là file trên Google Drive. Chọn giúp mình loại tài liệu bên dưới."
              : "Mình tự nhận loại tài liệu từ link."}
      </small>
      {embed && allowed.length > 1 && (
        <div className="chips" role="radiogroup" aria-label="Loại tài liệu" style={{ margin: "10px 0 0" }}>
          {allowed.map((t) => (
            <button key={t} type="button" role="radio" aria-checked={type === t} className={`chip${type === t ? " on" : ""}`} onClick={() => setPicked(t)}>
              <Icon name={t} size={13} /> {RESOURCE_TYPE_NAME[t]}
            </button>
          ))}
        </div>
      )}

      <label className="lb" htmlFor={`${formId}-title`}>
        Tên tài liệu
      </label>
      <div className="field">
        <input id={`${formId}-title`} value={title} maxLength={MAX_NAME_LENGTH} required placeholder="Tên tài liệu" onChange={(e) => setTitle(e.target.value)} />
      </div>

      <div className="two">
        <div>
          <label className="lb" htmlFor={`${formId}-folder`}>
            Thư mục
          </label>
          <div className="field">
            <select id={`${formId}-folder`} value={folderId} onChange={(e) => setFolderId(e.target.value)}>
              <option value="">Chưa xếp thư mục</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="lb" htmlFor={`${formId}-note`}>
            Dòng phụ
          </label>
          <div className="field">
            <input id={`${formId}-note`} value={note} maxLength={MAX_NOTE_LENGTH} placeholder="Ví dụ: 18 phút, 12 trang" onChange={(e) => setNote(e.target.value)} />
          </div>
        </div>
      </div>

      {preview && (
        <div className="admin-preview">
          <label className="lb">Xem trước</label>
          <LessonEmbed key={preview.embedUrl} embed={preview} title={`Xem trước: ${title || "tài liệu mới"}`} />
        </div>
      )}

      <div className="row" style={{ marginTop: 14 }}>
        <button type="submit" className="btn sm" disabled={pending || !title.trim() || !check.ok}>
          <Icon name="check" size={14} /> {pending ? "Đang lưu…" : resource ? "Lưu tài liệu" : "Thêm tài liệu"}
        </button>
        <button type="button" className="btn line sm" onClick={onClose}>
          Huỷ
        </button>
      </div>
    </form>
  );
}
