import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LessonNotes } from "@/components/learn/lesson-notes";
import { LessonOutline } from "@/components/learn/lesson-outline";
import { LessonStage } from "@/components/learn/lesson-stage";
import { LessonNotesSkeleton, LessonStageSkeleton } from "@/components/ui/skeletons";
import { requireUser } from "@/lib/auth";
import { embedForLesson } from "@/lib/lesson-source";
import { lessonIdSchema } from "@/lib/validation/learn";
import { getLessonBasics, getLessonContent, type LessonBasics } from "@/server/queries/learn";

export const metadata: Metadata = { title: "Phòng học — DEARMINE Academy" };

/** Cột giữa + cột phải: tải riêng nội dung bài (link, câu hỏi, ghi chú) sau khi mục lục đã hiện. */
async function RoomContent({ basics, userId }: { basics: LessonBasics; userId: string }) {
  const { course, lesson, prev, next } = basics;
  const content = await getLessonContent(lesson.id, lesson.type, userId);
  // Cơ sở dữ liệu chỉ lưu link gốc; link nhúng tính lại mỗi lần hiển thị. Bài video dùng file Drive → khung video tối.
  const embed = embedForLesson(content.sourceUrl, lesson.type);

  // key = id bài: sang bài khác thì các khối có trạng thái (quiz, ghi chú, khung nhúng) dựng lại từ đầu.
  return (
    <>
      <LessonStage
        key={`stage-${lesson.id}`}
        slug={course.slug}
        lesson={{ id: lesson.id, title: lesson.title, type: lesson.type, index: lesson.index }}
        embed={embed}
        quiz={content.quiz}
        completed={lesson.done}
        prevId={prev?.id ?? null}
        nextId={next?.id ?? null}
      />
      <LessonNotes key={`notes-${lesson.id}`} lessonId={lesson.id} initialBody={content.note} />
    </>
  );
}

/**
 * Phòng học (/learn/[slug]/[lessonId]): mục lục trái, nội dung giữa, ghi chú phải.
 * lessonId sai dạng, bài không thuộc khoá trong đường dẫn, khoá nháp (không phải Admin) → 404:
 * kiểm ngay ở đây (ngoài <Suspense>) để trang vẫn trả mã 404.
 */
export default async function LearnPage({ params }: PageProps<"/learn/[slug]/[lessonId]">) {
  const user = await requireUser();
  const { slug, lessonId } = await params;
  if (!lessonIdSchema.safeParse(lessonId).success) notFound();

  const basics = await getLessonBasics(slug, lessonId, user);
  if (!basics) notFound();

  return (
    <div className="room rise">
      <LessonOutline course={basics.course} currentId={basics.lesson.id} />
      <Suspense
        fallback={
          <>
            <LessonStageSkeleton />
            <LessonNotesSkeleton />
          </>
        }
      >
        <RoomContent basics={basics} userId={user.id} />
      </Suspense>
    </div>
  );
}
