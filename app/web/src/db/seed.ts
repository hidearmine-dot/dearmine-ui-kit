// Nạp dữ liệu mẫu: 5 phòng ban, 6 chủ đề, 8 khoá (kèm chương, bài, câu hỏi quiz), 5 thư mục + 14 tài liệu.
// Chạy lại nhiều lần được: thứ gì đã có (theo name / slug / title) thì bỏ qua. Không tạo người dùng.
import { eq } from "drizzle-orm";
import { db } from "./index";
import { categories, chapters, courses, departments, lessons, quizQuestions, resourceFolders, resources } from "./schema";
import { CATEGORIES, COURSES, DEPARTMENTS, FOLDERS, QUIZ_QUESTIONS, RESOURCES, SAMPLE_URL, type SeedCourse, type SeedLessonType } from "./seed-data";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type NamedTable = typeof departments | typeof categories | typeof resourceFolders;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Thêm các tên còn thiếu vào một bảng (name, sort); trả về bảng tra tên → id và số dòng mới thêm. */
async function seedNames(tx: Tx, table: NamedTable, names: string[]) {
  const added = await tx
    .insert(table)
    .values(names.map((name, sort) => ({ name, sort })))
    .onConflictDoNothing({ target: table.name })
    .returning({ id: table.id });
  const rows = await tx.select({ id: table.id, name: table.name }).from(table);
  return { ids: new Map(rows.map((r) => [r.name, r.id])), added: added.length };
}

async function seedCourse(tx: Tx, c: SeedCourse, categoryId: string | undefined, now: Date): Promise<boolean> {
  const [existing] = await tx.select({ id: courses.id }).from(courses).where(eq(courses.slug, c.slug)).limit(1);
  if (existing) return false;

  const [course] = await tx
    .insert(courses)
    .values({
      slug: c.slug,
      title: c.title,
      description: c.desc,
      categoryId: categoryId ?? null,
      teacherName: c.teacher,
      coverHue: c.hue,
      status: "published",
      publishedAt: c.isNew ? now : new Date(now.getTime() - 30 * DAY_MS),
    })
    .returning({ id: courses.id });

  let lessonSort = 0; // thứ tự bài tính trong cả khoá
  for (const [chapterSort, [chapterTitle, lessonSpecs]] of c.chapters.entries()) {
    const [chapter] = await tx.insert(chapters).values({ courseId: course.id, title: chapterTitle, sort: chapterSort }).returning({ id: chapters.id });
    for (const spec of lessonSpecs) {
      const [type, title, minutes] = spec.split("|") as [SeedLessonType, string, string];
      const [lesson] = await tx
        .insert(lessons)
        .values({ courseId: course.id, chapterId: chapter.id, title, type, sourceUrl: type === "quiz" ? null : SAMPLE_URL[type], minutes: Number(minutes), sort: lessonSort++ })
        .returning({ id: lessons.id });
      if (type === "quiz") {
        await tx.insert(quizQuestions).values(QUIZ_QUESTIONS.map((q, sort) => ({ lessonId: lesson.id, ...q, sort })));
      }
    }
  }
  return true;
}

async function seedResources(tx: Tx, folderIds: Map<string, string>): Promise<number> {
  const existing = new Set((await tx.select({ title: resources.title }).from(resources)).map((r) => r.title));
  const missing = RESOURCES.filter(([title]) => !existing.has(title));
  if (!missing.length) return 0;
  await tx.insert(resources).values(
    missing.map(([title, type, folder, note]) => ({
      title,
      type,
      // Chưa có file PDF mẫu công khai trên Drive → tài liệu loại pdf tạm trỏ tới file Google Docs mẫu
      sourceUrl: type === "pdf" ? SAMPLE_URL.doc : SAMPLE_URL[type],
      folderId: folderIds.get(folder) ?? null,
      note,
    })),
  );
  return missing.length;
}

async function main() {
  const now = new Date();
  const result = await db.transaction(async (tx) => {
    const depts = await seedNames(tx, departments, DEPARTMENTS);
    const cats = await seedNames(tx, categories, CATEGORIES);
    const folders = await seedNames(tx, resourceFolders, FOLDERS);
    let newCourses = 0;
    for (const c of COURSES) if (await seedCourse(tx, c, cats.ids.get(c.cat), now)) newCourses++;
    const newResources = await seedResources(tx, folders.ids);
    return { depts: depts.added, cats: cats.added, folders: folders.added, newCourses, newResources };
  });
  console.info(
    `Đã nạp dữ liệu mẫu — mới thêm: ${result.depts} phòng ban, ${result.cats} chủ đề, ${result.newCourses} khoá học, ${result.folders} thư mục, ${result.newResources} tài liệu. (Thứ đã có thì bỏ qua.)`,
  );
}

main()
  .catch((error) => {
    console.error("Nạp dữ liệu mẫu lỗi:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => db.$client.end());
