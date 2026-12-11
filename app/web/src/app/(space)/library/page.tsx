import type { Metadata } from "next";
import { Suspense } from "react";
import { LibraryBrowser } from "@/components/library/library-browser";
import { LibrarySkeleton } from "@/components/ui/skeletons";
import { requireUser, type CurrentUser } from "@/lib/auth";
import { parsePage } from "@/lib/pagination";
import { parseLibraryFilter, type LibraryFilter } from "@/lib/validation/library";
import { listFolders, listResources } from "@/server/queries/library";

export const metadata: Metadata = { title: "Kho học liệu — DEARMINE Academy" };

async function LibraryData({ user, filter, page }: { user: CurrentUser; filter: LibraryFilter; page: number }) {
  const [folders, data] = await Promise.all([listFolders(), listResources(user, filter, page)]);
  return <LibraryBrowser folders={folders} data={data} filter={filter} isAdmin={user.role === "admin"} />;
}

/**
 * Kho học liệu (/library): tài liệu lẻ không thuộc khoá nào; ghim là của riêng từng người.
 * Lọc thư mục / loại và chuyển trang (50 dòng mỗi trang) bằng thanh địa chỉ: ?folder=…&type=…&page=…
 * Danh sách tải trong <Suspense>.
 */
export default async function LibraryPage({ searchParams }: PageProps<"/library">) {
  const user = await requireUser();
  const sp = await searchParams;
  const filter = parseLibraryFilter(sp);
  const page = parsePage(sp.page);
  // Không đặt key theo bộ lọc: đổi lọc / trang thì giữ danh sách cũ tới khi trang mới sẵn sàng, không nháy khung tải.
  return (
    <Suspense fallback={<LibrarySkeleton />}>
      <LibraryData user={user} filter={filter} page={page} />
    </Suspense>
  );
}
