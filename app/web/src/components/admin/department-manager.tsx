"use client";

import { createDepartment, deleteDepartment, renameDepartment, reorderDepartments } from "@/server/actions/admin-departments";
import type { AdminDepartment } from "@/server/queries/admin-users";
import { NameListManager, type NameListActions, type NameListText } from "./name-list-manager";

const actions: NameListActions = { create: createDepartment, rename: renameDepartment, reorder: reorderDepartments, remove: deleteDepartment };

const text: NameListText = {
  eyebrow: "Phòng ban",
  heading: "Phòng ban",
  hint: "Kéo ô bên trái để đổi thứ tự. Số bên phải gồm người thuộc phòng và lời mời chưa vào.",
  noun: "phòng ban",
  unit: "người",
  empty: "Chưa có phòng ban nào. Thêm một phòng ban bên dưới nhé.",
  addLabel: "Thêm phòng ban",
  icon: "user",
  deleteNote: "Các lần giao khoá cho riêng phòng này cũng bị xoá theo.",
};

/** Phòng ban: thêm, đổi tên tại chỗ, kéo sắp xếp, xoá khi không còn ai (dùng lại khuôn danh sách chủ đề / thư mục). */
export function DepartmentManager({ departments }: { departments: AdminDepartment[] }) {
  return <NameListManager items={departments} actions={actions} text={text} />;
}
