// Nạp tài liệu vào Kho học liệu từ một file danh sách link (JSON).
// Cách chạy: npm run db:import-library -- src/db/import/example-library.json
// Chạy lại nhiều lần được: link đã có (chưa xoá) thì bỏ qua; thư mục chưa có thì tạo.
// Mọi link đều qua cùng phép kiểm như form Admin (lib/resource-source.ts); link sai thì báo và bỏ qua dòng đó.
import { readFileSync } from "node:fs";
import { and, eq, isNull, max } from "drizzle-orm";
import { z } from "zod";
import { checkResourceSource, RESOURCE_TYPES } from "../lib/resource-source";
import { db } from "./index";
import { resourceFolders, resources } from "./schema";

const importFile = z.object({
  items: z
    .array(
      z.object({
        folder: z.string().trim().min(1).max(80),
        title: z.string().trim().min(1).max(200),
        type: z.enum(RESOURCE_TYPES),
        url: z.string().trim().min(1).max(2000),
        note: z.string().trim().max(80).optional(),
      }),
    )
    .min(1),
});

async function main() {
  const path = process.argv[2];
  if (!path) throw new Error("Thiếu đường dẫn file danh sách. Ví dụ: npm run db:import-library -- src/db/import/example-library.json");
  const { items } = importFile.parse(JSON.parse(readFileSync(path, "utf8")));

  const result = await db.transaction(async (tx) => {
    const folders = new Map((await tx.select({ id: resourceFolders.id, name: resourceFolders.name }).from(resourceFolders)).map((f) => [f.name, f.id]));
    let [{ next }] = await tx.select({ next: max(resourceFolders.sort) }).from(resourceFolders);
    const counts = { added: 0, skipped: 0, invalid: 0, newFolders: 0 };

    for (const item of items) {
      const check = checkResourceSource(item.url, item.type);
      if (!check.ok) {
        console.warn(`Bỏ qua "${item.title}": ${check.message}`);
        counts.invalid++;
        continue;
      }
      const [existing] = await tx
        .select({ id: resources.id })
        .from(resources)
        .where(and(eq(resources.sourceUrl, item.url), isNull(resources.deletedAt)))
        .limit(1);
      if (existing) {
        counts.skipped++;
        continue;
      }

      let folderId = folders.get(item.folder);
      if (!folderId) {
        next = (next ?? -1) + 1;
        const [created] = await tx.insert(resourceFolders).values({ name: item.folder, sort: next }).returning({ id: resourceFolders.id });
        folderId = created.id;
        folders.set(item.folder, folderId);
        counts.newFolders++;
      }

      await tx.insert(resources).values({ title: item.title, type: check.type, sourceUrl: item.url, folderId, note: item.note ?? "" });
      counts.added++;
    }
    return counts;
  });

  console.log(
    `Kho học liệu — thêm ${result.added} tài liệu, ${result.newFolders} thư mục mới; bỏ qua ${result.skipped} link đã có, ${result.invalid} link không hợp lệ.`,
  );
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error("Nạp kho học liệu không xong:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
