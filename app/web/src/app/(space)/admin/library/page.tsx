import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminResourceList } from "@/components/admin/admin-resource-list";
import { FolderManager } from "@/components/admin/folder-manager";
import { Pager } from "@/components/ui/pager";
import { AdminColumnSkeleton } from "@/components/ui/skeletons";
import { requireAdmin } from "@/lib/auth";
import { parsePage } from "@/lib/pagination";
import { listFolders, listResourcesForAdmin } from "@/server/queries/library";

export const metadata: Metadata = { title: "Quản lý kho học liệu — DEARMINE Academy" };

const href = (p: number) => (p > 1 ? `/admin/library?page=${p}` : "/admin/library");

async function ResourcesColumn({ folders, page }: { folders: ReturnType<typeof listFolders>; page: number }) {
  const [{ items, at }, folderList] = await Promise.all([listResourcesForAdmin(page), folders]);
  return (
    <div>
      <AdminResourceList resources={items} folders={folderList} />
      <Pager at={at} unit="tài liệu" hrefs={{ prev: at.page > 1 ? href(at.page - 1) : null, next: at.page < at.pages ? href(at.page + 1) : null }} />
    </div>
  );
}

async function FoldersColumn({ folders }: { folders: ReturnType<typeof listFolders> }) {
  return (
    <aside>
      <FolderManager folders={await folders} />
    </aside>
  );
}

/**
 * /admin/library: danh sách tài liệu (trái, 50 dòng mỗi trang) + thư mục (phải), mỗi cột tải riêng trong <Suspense>.
 * Layout admin đã chặn học viên; gọi lại requireAdmin cho chắc.
 */
export default async function AdminLibraryPage({ searchParams }: PageProps<"/admin/library">) {
  await requireAdmin();
  const sp = await searchParams;
  const folders = listFolders(); // cả hai cột cần danh sách thư mục: truy vấn một lần
  folders.catch(() => undefined);
  return (
    <section className="glass sheet adminv rise">
      <Suspense fallback={<AdminColumnSkeleton label="Đang tải tài liệu" rows={5} />}>
        <ResourcesColumn folders={folders} page={parsePage(sp.page)} />
      </Suspense>
      <Suspense fallback={<AdminColumnSkeleton label="Đang tải thư mục" aside />}>
        <FoldersColumn folders={folders} />
      </Suspense>
    </section>
  );
}
