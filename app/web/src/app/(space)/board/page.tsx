import type { Metadata } from "next";
import { Suspense } from "react";
import { TaskBoard } from "@/components/board/task-board";
import { BoardSkeleton } from "@/components/ui/skeletons";
import { requireUser, type CurrentUser } from "@/lib/auth";
import { vnDay } from "@/lib/dates";
import { listMyTasks } from "@/server/queries/work";

export const metadata: Metadata = { title: "Bảng việc — DEARMINE Academy" };

async function BoardData({ user }: { user: CurrentUser }) {
  return <TaskBoard tasks={await listMyTasks(user)} today={vnDay()} />;
}

/** Bảng việc (/board): việc của riêng tôi — tự thêm, thêm từ Kho học liệu, hoặc tự sinh khi được giao khoá. Việc tải trong <Suspense>. */
export default async function BoardPage() {
  const user = await requireUser();
  return (
    <Suspense fallback={<BoardSkeleton />}>
      <BoardData user={user} />
    </Suspense>
  );
}
