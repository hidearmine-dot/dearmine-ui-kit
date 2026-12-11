// Thứ tự chương và bài của một khoá. `lessons.sort` là thứ tự trong CẢ khoá (chương 1 trước chương 2),
// nên mỗi lần thêm / xoá / kéo đổi chỗ đều đánh số lại cả khoá. Hàm thuần, có test.

export type ChapterPos = { id: string; sort: number };
export type LessonPos = { id: string; chapterId: string; sort: number };
/** Thứ tự mong muốn: các chương theo thứ tự, mỗi chương kèm id bài theo thứ tự. */
export type CourseOrder = { chapterId: string; lessonIds: string[] }[];

export type OrderUpdates = {
  chapters: { id: string; sort: number }[];
  lessons: { id: string; chapterId: string; sort: number }[];
};

/** Thứ tự hiện có: chương theo `sort`, bài theo (thứ tự chương, `sort` của bài). */
export function currentOrder(chapters: readonly ChapterPos[], lessons: readonly LessonPos[]): CourseOrder {
  const sortedChapters = [...chapters].sort((a, b) => a.sort - b.sort);
  return sortedChapters.map((ch) => ({
    chapterId: ch.id,
    lessonIds: lessons
      .filter((l) => l.chapterId === ch.id)
      .sort((a, b) => a.sort - b.sort)
      .map((l) => l.id),
  }));
}

/**
 * Đổi thứ tự mong muốn thành các dòng cần ghi (chỉ dòng đổi).
 * Thứ tự gửi lên phải có ĐÚNG mọi chương và mọi bài của khoá, mỗi thứ một lần — sai → null (không ghi gì).
 */
export function planCourseOrder(chapters: readonly ChapterPos[], lessons: readonly LessonPos[], order: CourseOrder): OrderUpdates | null {
  const chapterById = new Map(chapters.map((c) => [c.id, c]));
  const lessonById = new Map(lessons.map((l) => [l.id, l]));
  if (order.length !== chapters.length) return null;

  const seenChapters = new Set<string>();
  const seenLessons = new Set<string>();
  const updates: OrderUpdates = { chapters: [], lessons: [] };
  let lessonSort = 0;

  for (const [chapterSort, entry] of order.entries()) {
    const chapter = chapterById.get(entry.chapterId);
    if (!chapter || seenChapters.has(chapter.id)) return null;
    seenChapters.add(chapter.id);
    if (chapter.sort !== chapterSort) updates.chapters.push({ id: chapter.id, sort: chapterSort });

    for (const lessonId of entry.lessonIds) {
      const lesson = lessonById.get(lessonId);
      if (!lesson || seenLessons.has(lessonId)) return null;
      seenLessons.add(lessonId);
      if (lesson.sort !== lessonSort || lesson.chapterId !== chapter.id) {
        updates.lessons.push({ id: lessonId, chapterId: chapter.id, sort: lessonSort });
      }
      lessonSort++;
    }
  }
  if (seenLessons.size !== lessons.length) return null;
  return updates;
}

/** Đưa phần tử ở vị trí `from` sang vị trí `to` (như arrayMove của dnd-kit), trả mảng mới. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  if (from < 0 || from >= next.length || to < 0 || to >= next.length) return next;
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
