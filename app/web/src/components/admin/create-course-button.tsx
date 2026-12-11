"use client";

import { Icon } from "@/components/ui/icon";
import { createCourse } from "@/server/actions/admin-courses";
import { useAdminAction } from "./use-admin-action";

/** "Tạo khoá": tạo một khoá nháp (có sẵn Chương 1) rồi mở màn soạn. */
export function CreateCourseButton() {
  const { pending, run } = useAdminAction();
  return (
    <button type="button" className="btn sm" disabled={pending} onClick={() => run(createCourse)}>
      <Icon name="plus" size={14} /> {pending ? "Đang tạo…" : "Tạo khoá"}
    </button>
  );
}
