"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { remindLearners } from "@/server/actions/admin-assignments";
import type { ProgressCourseOption } from "@/server/queries/admin-progress";
import { toast } from "@/stores/toast-store";
import { useAdminAction } from "./use-admin-action";

/** Ô chọn khoá ở /admin/progress: đổi khoá là đổi địa chỉ (?course=…), trang máy chủ đọc lại bảng. */
export function ProgressCoursePicker({ courses, courseId }: { courses: ProgressCourseOption[]; courseId: string }) {
  const router = useRouter();
  return (
    <div className="field">
      <Icon name="book" size={16} />
      <select value={courseId} aria-label="Chọn khoá để xem tiến độ" onChange={(e) => router.push(`/admin/progress?course=${e.target.value}`)}>
        {courses.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title}
            {c.status === "draft" ? " (bản nháp)" : ""}
            {c.assignmentCount === 0 ? " — chưa giao" : ""}
          </option>
        ))}
      </select>
    </div>
  );
}

type RemindProps = {
  courseId: string;
  /** số người được giao còn dưới 100% */
  behind: number;
  /** "Đã nhắc lúc …" do máy chủ viết sẵn; null nếu chưa nhắc lần nào */
  lastNote: string | null;
};

/**
 * "Nhắc người chưa học" (nút của mockup). Máy chủ chặn nếu khoá vừa được nhắc trong 24 giờ;
 * lời giải thích hiện ngay dưới nút (thông báo nổi tự ẩn nhanh, câu dài đọc không kịp).
 */
export function RemindButton({ courseId, behind, lastNote }: RemindProps) {
  const { pending, run } = useAdminAction();
  const [error, setError] = useState<string | null>(null);

  const onRemind = () => {
    setError(null);
    run(() => remindLearners({ courseId }), { onFail: setError, onOk: (r) => toast(`Đã gửi lời nhắc nhẹ nhàng cho ${r.reminded} người.`) });
  };

  return (
    <div>
      <button type="button" className="btn line sm" disabled={pending || behind === 0} onClick={onRemind}>
        <Icon name="bell" size={14} /> Nhắc người chưa học
      </button>
      <small className="form-hint">
        {behind === 0 ? "Chưa có ai cần nhắc." : `${behind} người chưa học xong sẽ nhận một thông báo.`} Mỗi khoá nhắc tối đa một lần trong 24 giờ.
      </small>
      {lastNote && <small className="form-hint">{lastNote}</small>}
      {error && (
        <small className="form-hint bad" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
