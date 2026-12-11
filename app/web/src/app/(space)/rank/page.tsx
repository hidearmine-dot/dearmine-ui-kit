import { Suspense } from "react";
import { Leaderboard } from "@/components/rank/leaderboard";
import { MyStats } from "@/components/rank/my-stats";
import { LeaderboardSkeleton, MyStatsSkeleton } from "@/components/ui/skeletons";
import { requireUser } from "@/lib/auth";
import { monthOf, vnDay } from "@/lib/dates";
import { getMonthlyLeaderboard } from "@/server/queries/leaderboard";
import { getMyStats } from "@/server/queries/stats";

type Board = ReturnType<typeof getMonthlyLeaderboard>;

async function LeaderboardData({ board }: { board: Board }) {
  return <Leaderboard board={await board} />;
}

async function MyStatsData({ board, stats }: { board: Board; stats: ReturnType<typeof getMyStats> }) {
  const [b, s] = await Promise.all([board, stats]);
  return <MyStats stats={s} myRank={b.myRank} />;
}

/**
 * Xếp hạng + báo cáo: bảng xếp hạng tháng (giờ VN) của cả công ty bên trái, số liệu của tôi bên phải.
 * Hai khối tải riêng trong <Suspense>; truy vấn khởi động ngay ở đây rồi truyền promise xuống, không chạy hai lần.
 */
export default async function RankPage() {
  const user = await requireUser();
  const now = new Date();
  const board = getMonthlyLeaderboard(user, now);
  const stats = getMyStats(user.id, now);
  // Lỗi của một promise không được thành "unhandled rejection" trước khi khối đọc nó chạy tới
  board.catch(() => undefined);
  stats.catch(() => undefined);

  return (
    <section className="glass sheet rankv rise">
      <div>
        <div className="sheet-head">
          <div>
            <div className="eyebrow">Tháng {monthOf(vnDay(now))} · cả công ty</div>
            <h2>Bảng xếp hạng</h2>
          </div>
        </div>
        <Suspense fallback={<LeaderboardSkeleton />}>
          <LeaderboardData board={board} />
        </Suspense>
      </div>
      <Suspense fallback={<MyStatsSkeleton />}>
        <MyStatsData board={board} stats={stats} />
      </Suspense>
    </section>
  );
}
