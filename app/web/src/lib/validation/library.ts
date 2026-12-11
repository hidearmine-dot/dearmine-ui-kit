import { z } from "zod";
import { RESOURCE_TYPES, type ResourceType } from "@/lib/resource-source";
import { MAX_NAME_LENGTH, MAX_URL_LENGTH } from "./admin-courses";

// Dữ liệu trình duyệt gửi lên các action của Kho học liệu.

export const MAX_NOTE_LENGTH = 100;

const id = z.uuid();
const name = z.string().trim().min(1).max(MAX_NAME_LENGTH);

export const resourceIdInput = z.object({ resourceId: id });
export const idInput = z.object({ id });

export const resourceInput = z.object({
  /** rỗng = tài liệu mới */
  id: id.nullable(),
  title: name,
  type: z.enum(RESOURCE_TYPES),
  sourceUrl: z.string().trim().min(1).max(MAX_URL_LENGTH),
  folderId: id.nullable(),
  /** dòng phụ: "18 phút", "12 trang" */
  note: z.string().trim().max(MAX_NOTE_LENGTH),
});

/** Bộ lọc Kho học liệu trên thanh địa chỉ (?folder=…&type=…&page=…). Giá trị lạ → bỏ lọc đó (không báo lỗi). */
export type LibraryFilter = { folderId: string | null; type: ResourceType | null };

const firstParam = (raw: string | string[] | undefined) => (Array.isArray(raw) ? raw[0] : raw);

export function parseLibraryFilter(sp: Record<string, string | string[] | undefined>): LibraryFilter {
  const folder = id.safeParse(firstParam(sp.folder));
  const type = z.enum(RESOURCE_TYPES).safeParse(firstParam(sp.type));
  return { folderId: folder.success ? folder.data : null, type: type.success ? type.data : null };
}

/** Đường dẫn /library giữ bộ lọc; trang 1 không ghi `page`. */
export function libraryHref(filter: LibraryFilter, page = 1): string {
  const q = new URLSearchParams();
  if (filter.folderId) q.set("folder", filter.folderId);
  if (filter.type) q.set("type", filter.type);
  if (page > 1) q.set("page", String(page));
  const s = q.toString();
  return s ? `/library?${s}` : "/library";
}

export const folderNameInput = z.object({ name });
export const renameFolderInput = z.object({ id, name });
export const folderOrderInput = z.object({ ids: z.array(id).min(1).max(200) });
