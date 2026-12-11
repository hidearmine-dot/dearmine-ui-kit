import type { Metadata } from "next";
import { Suspense } from "react";
import { BreathTile } from "@/components/heal/breath-tile";
import { HealingJournal } from "@/components/heal/healing-journal";
import { MessageJar } from "@/components/heal/message-jar";
import { TileSkeleton } from "@/components/ui/skeletons";
import { getMyHealingToday } from "@/server/queries/healing";

export const metadata: Metadata = { title: "Góc tịnh tâm — DEARMINE Academy" };

async function BreathData() {
  const today = await getMyHealingToday();
  return <BreathTile key={today.ownerId} ownerId={today.ownerId} day={today.day} initialTodayRounds={today.breathRounds} />;
}

async function JournalData() {
  const today = await getMyHealingToday();
  return <HealingJournal key={`${today.ownerId}:${today.day}`} initial={today} />;
}

// Góc tịnh tâm: thở 4-7-8, hũ lời nhắn, cảm xúc, ba điều biết ơn (như mockup). Ô thở và sổ ghi tải riêng trong <Suspense>.
// Dữ liệu riêng tư: hai hàm đọc tự lấy người của phiên, không nhận user id từ ngoài.
export default function HealPage() {
  return (
    <div className="heal rise">
      <Suspense fallback={<TileSkeleton label="Đang tải bài thở" className="glass tile breath sk-sheet" rows={5} />}>
        <BreathData />
      </Suspense>
      <MessageJar />
      <Suspense
        fallback={
          <>
            <TileSkeleton label="Đang tải sổ cảm xúc" rows={3} />
            <TileSkeleton label="Đang tải ba điều biết ơn" rows={3} />
          </>
        }
      >
        <JournalData />
      </Suspense>
    </div>
  );
}
