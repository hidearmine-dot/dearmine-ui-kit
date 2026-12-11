"use client";

import { createFolder, deleteFolder, renameFolder, reorderFolders } from "@/server/actions/admin-library";
import type { LibraryFolder } from "@/server/queries/library";
import { NameListManager, type NameListActions, type NameListText } from "./name-list-manager";

const actions: NameListActions = { create: createFolder, rename: renameFolder, reorder: reorderFolders, remove: deleteFolder };

const text: NameListText = {
  eyebrow: "Thư mục",
  heading: "Thư mục học liệu",
  hint: "Kéo ô bên trái để đổi thứ tự hiện ở Kho học liệu.",
  noun: "thư mục",
  unit: "tài liệu",
  empty: "Chưa có thư mục nào. Thêm một thư mục bên dưới nhé.",
  addLabel: "Thêm thư mục",
};

/** Thư mục của Kho học liệu: thêm, đổi tên tại chỗ, kéo sắp xếp, xoá khi không còn tài liệu nào trong đó. */
export function FolderManager({ folders }: { folders: LibraryFolder[] }) {
  return <NameListManager items={folders} actions={actions} text={text} />;
}
