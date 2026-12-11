"use client";

import { createCategory, deleteCategory, renameCategory, reorderCategories } from "@/server/actions/admin-categories";
import type { AdminCategory } from "@/server/queries/admin-courses";
import { NameListManager, type NameListActions, type NameListText } from "./name-list-manager";

const actions: NameListActions = { create: createCategory, rename: renameCategory, reorder: reorderCategories, remove: deleteCategory };

const text: NameListText = {
  eyebrow: "Chủ đề",
  heading: "Chủ đề khoá học",
  hint: "Kéo ô bên trái để đổi thứ tự hiện ở thư viện.",
  noun: "chủ đề",
  unit: "khoá",
  empty: "Chưa có chủ đề nào. Thêm một chủ đề bên dưới nhé.",
  addLabel: "Thêm chủ đề",
};

/** Chủ đề khoá học: thêm, đổi tên tại chỗ, kéo sắp xếp, xoá khi không còn khoá nào dùng. */
export function CategoryManager({ categories }: { categories: AdminCategory[] }) {
  return <NameListManager items={categories.map((c) => ({ id: c.id, name: c.name, count: c.courseCount }))} actions={actions} text={text} />;
}
