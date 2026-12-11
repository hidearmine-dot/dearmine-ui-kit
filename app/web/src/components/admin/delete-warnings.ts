// Câu hỏi lại trước khi xoá bài / chương / khoá. Xoá bài là xoá hẳn tiến độ và ghi chú của bài đó (giờ học, chuỗi ngày, xếp hạng
// của người đã học tụt theo), nên hộp hỏi lại phải nói rõ bao nhiêu người mất gì. Hàm thuần, có test (tests/delete-warnings.test.ts).

const GONE_FOR_GOOD = "không lấy lại được";

/** `learnerCount` = số người đã học xong bài này. */
export function deleteLessonWarning(title: string, learnerCount: number): string {
  const head = `Xoá bài “${title}”?`;
  if (learnerCount > 0) {
    return `${head}\n\n${learnerCount} người đã học xong bài này. Giờ học và ghi chú của họ ở bài này sẽ mất, ${GONE_FOR_GOOD} — số giờ học, chuỗi ngày và xếp hạng của họ có thể tụt theo.`;
  }
  return `${head}\n\nChưa ai học xong bài này. Ghi chú học viên đã viết ở bài này (nếu có) cũng mất, ${GONE_FOR_GOOD}.`;
}

/** `lessonCount` = số bài trong chương; `learnerCount` = số người đã học xong ít nhất một bài của chương. */
export function deleteChapterWarning(title: string, lessonCount: number, learnerCount: number): string {
  if (lessonCount === 0) return `Xoá chương “${title}”? Chương này chưa có bài nào.`;
  const head = `Xoá chương “${title}” cùng ${lessonCount} bài trong đó?`;
  if (learnerCount > 0) {
    return `${head}\n\n${learnerCount} người đã học bài trong chương này. Giờ học và ghi chú của họ ở các bài đó sẽ mất, ${GONE_FOR_GOOD} — số giờ học, chuỗi ngày và xếp hạng của họ có thể tụt theo.`;
  }
  return `${head}\n\nChưa ai học xong bài nào trong chương. Ghi chú học viên đã viết ở các bài này (nếu có) cũng mất, ${GONE_FOR_GOOD}.`;
}

/** Xoá khoá là xoá mềm: bài và tiến độ còn trong cơ sở dữ liệu, nhưng việc đã giao và thông báo của khoá bị gỡ hẳn. */
export function deleteCourseWarning(title: string, published: boolean): string {
  const seen = published ? " Học viên sẽ không thấy khoá này nữa." : "";
  return `Xoá khoá “${title}”?${seen}\n\nViệc đã giao và thông báo của khoá này trên bảng của mọi người cũng được gỡ. Đường dẫn của khoá sẽ để trống cho khoá khác dùng.`;
}
