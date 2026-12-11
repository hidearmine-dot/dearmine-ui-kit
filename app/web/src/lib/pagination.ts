// Phân trang cho các danh sách có thể dài (docs/project-overview-pdr.md "Yêu cầu chung": 50 dòng mỗi trang). Hàm thuần, có test.

export const PAGE_SIZE = 50;

/** Số trang trên thanh địa chỉ (?page=3): chữ lạ, số âm, số lẻ → trang 1. */
export function parsePage(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !/^\d{1,6}$/.test(value)) return 1;
  return Math.max(1, Number(value));
}

export type PageWindow = { page: number; pages: number; offset: number; total: number };

/** Trang hợp lệ gần nhất (vượt quá thì về trang cuối) và vị trí bắt đầu đọc. */
export function pageWindow(total: number, page: number, size: number = PAGE_SIZE): PageWindow {
  const pages = Math.max(1, Math.ceil(Math.max(0, total) / size));
  const current = Math.min(Math.max(1, Math.trunc(page) || 1), pages);
  return { page: current, pages, offset: (current - 1) * size, total: Math.max(0, total) };
}
