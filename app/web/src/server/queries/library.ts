import { and, asc, count, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { resourceFolders, resourcePins, resources } from "@/db/schema";
import type { CurrentUser } from "@/lib/auth";
import { vnDay } from "@/lib/dates";
import type { Embed } from "@/lib/embed-url";
import { PAGE_SIZE, pageWindow, type PageWindow } from "@/lib/pagination";
import { embedForResource, shortDate, type ResourceType } from "@/lib/resource-source";
import type { LibraryFilter } from "@/lib/validation/library";

// Hàm ĐỌC cho Kho học liệu (/library) và màn quản lý (/admin/library). Trang gọi requireUser() / requireAdmin() rồi truyền vào đây.

export type LibraryFolder = { id: string; name: string; count: number };

export type LibraryResource = {
  id: string;
  title: string;
  type: ResourceType;
  folderId: string | null;
  folderName: string | null;
  note: string;
  /** "dd/mm" theo giờ Việt Nam */
  dateLabel: string;
  /** ghim của riêng tôi */
  pinned: boolean;
  /** link nhúng tính lại từ link gốc; null nếu link hỏng (không thể xảy ra với dữ liệu lưu qua form) */
  embed: Embed | null;
};

/** Thư mục theo thứ tự sắp xếp, kèm số tài liệu (chưa xoá) trong mỗi thư mục. */
export async function listFolders(): Promise<LibraryFolder[]> {
  // Nối bảng (không dùng truy vấn con): truy vấn một bảng thì Drizzle bỏ tên bảng trước cột.
  return db
    .select({ id: resourceFolders.id, name: resourceFolders.name, count: count(resources.id) })
    .from(resourceFolders)
    .leftJoin(resources, and(eq(resources.folderId, resourceFolders.id), isNull(resources.deletedAt)))
    .groupBy(resourceFolders.id)
    .orderBy(asc(resourceFolders.sort), asc(resourceFolders.name));
}

export type LibraryPage = {
  items: LibraryResource[];
  /** trang của danh sách ĐÃ lọc (50 dòng mỗi trang) */
  at: PageWindow;
  /** số tài liệu chưa xoá, không lọc — cho dòng "Tất cả" và câu khi kho trống */
  allCount: number;
};

/**
 * Một trang tài liệu chưa xoá theo bộ lọc thư mục / loại: đã ghim của tôi lên đầu (nên ghim nằm ở đầu trang 1),
 * rồi mới cập nhật trước; `id` làm khoá cuối để trang không lặp / sót dòng.
 */
export async function listResources(user: CurrentUser, filter: LibraryFilter, page: number): Promise<LibraryPage> {
  const live = isNull(resources.deletedAt);
  const where = and(
    live,
    filter.folderId ? eq(resources.folderId, filter.folderId) : undefined,
    filter.type ? eq(resources.type, filter.type) : undefined,
  );
  const [[{ n: total }], [{ n: allCount }]] = await Promise.all([
    db.select({ n: count() }).from(resources).where(where),
    db.select({ n: count() }).from(resources).where(live),
  ]);
  const at = pageWindow(total, page);

  const pinned = sql<boolean>`exists (select 1 from ${resourcePins} where ${resourcePins.resourceId} = ${resources.id} and ${resourcePins.userId} = ${user.id})`;
  const rows = await db
    .select({
      id: resources.id,
      title: resources.title,
      type: resources.type,
      sourceUrl: resources.sourceUrl,
      folderId: resources.folderId,
      folderName: resourceFolders.name,
      note: resources.note,
      updatedAt: resources.updatedAt,
      pinned,
    })
    .from(resources)
    .leftJoin(resourceFolders, eq(resourceFolders.id, resources.folderId))
    .where(where)
    .orderBy(desc(pinned), desc(resources.updatedAt), asc(resources.title), asc(resources.id))
    .limit(PAGE_SIZE)
    .offset(at.offset);

  const items = rows.map(({ sourceUrl, updatedAt, ...r }) => ({
    ...r,
    dateLabel: shortDate(vnDay(updatedAt)),
    embed: embedForResource(sourceUrl, r.type),
  }));
  return { items, at, allCount };
}

export type AdminResource = {
  id: string;
  title: string;
  type: ResourceType;
  sourceUrl: string;
  folderId: string | null;
  folderName: string | null;
  note: string;
  dateLabel: string;
};

/** Danh sách ở /admin/library: một trang tài liệu chưa xoá, mới cập nhật lên đầu. Có link gốc để sửa — chỉ gọi sau requireAdmin(). */
export async function listResourcesForAdmin(page: number): Promise<{ items: AdminResource[]; at: PageWindow }> {
  const [{ n: total }] = await db.select({ n: count() }).from(resources).where(isNull(resources.deletedAt));
  const at = pageWindow(total, page);
  const rows = await db
    .select({
      id: resources.id,
      title: resources.title,
      type: resources.type,
      sourceUrl: resources.sourceUrl,
      folderId: resources.folderId,
      folderName: resourceFolders.name,
      note: resources.note,
      updatedAt: resources.updatedAt,
    })
    .from(resources)
    .leftJoin(resourceFolders, eq(resourceFolders.id, resources.folderId))
    .where(isNull(resources.deletedAt))
    .orderBy(desc(resources.updatedAt), asc(resources.title), asc(resources.id))
    .limit(PAGE_SIZE)
    .offset(at.offset);
  return { items: rows.map(({ updatedAt, ...r }) => ({ ...r, dateLabel: shortDate(vnDay(updatedAt)) })), at };
}
