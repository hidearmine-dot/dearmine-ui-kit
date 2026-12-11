import { Icon } from "@/components/ui/icon";
import { formatHours } from "@/lib/course-progress";
import { barHeights } from "@/lib/stats-rules";
import type { MyStats as MyStatsData } from "@/server/queries/stats";

/** Cột phải màn Xếp hạng: giờ học 7 ngày (biểu đồ cột), 3 số, huy hiệu — như `rankv aside` của mockup. */
export function MyStats({ stats, myRank }: { stats: MyStatsData; myRank: number | null }) {
  const { week, todayMinutes, monthMinutes, coursesDone, streak, avgQuizScore, badges } = stats;
  const weekMinutes = week.reduce((sum, d) => sum + d.minutes, 0);
  const heights = barHeights(week.map((d) => d.minutes));
  const chartLabel = `Giờ học 7 ngày gần nhất: ${week.map((d) => `${d.label} ${formatHours(d.minutes)} giờ`).join(", ")}`;

  return (
    <aside>
      <div className="soft stat">
        <div className="eyebrow">7 ngày gần nhất của bạn</div>
        <h2>
          {formatHours(weekMinutes)} giờ {myRank !== null && <small>· hạng {myRank} tháng này</small>}
        </h2>
        <div className="chartb" role="img" aria-label={chartLabel}>
          {week.map((d, i) => (
            <div key={d.day}>
              <i style={{ height: `${heights[i]}%` }} title={`${formatHours(d.minutes)} giờ`} />
              <small>{d.label}</small>
            </div>
          ))}
        </div>
        <small className="stat-line">
          Hôm nay {formatHours(todayMinutes)} giờ · Tháng này {formatHours(monthMinutes)} giờ
        </small>
      </div>
      <div className="soft stat">
        <div className="row between">
          <div>
            <b style={{ fontSize: 22 }}>{coursesDone}</b>
            <br />
            <small>khoá đã xong</small>
          </div>
          <div>
            <b style={{ fontSize: 22 }}>{streak}</b>
            <br />
            <small>ngày liên tiếp</small>
          </div>
          <div>
            <b style={{ fontSize: 22 }}>{avgQuizScore === null ? "—" : `${avgQuizScore}%`}</b>
            <br />
            <small>điểm bài tập</small>
          </div>
        </div>
      </div>
      <div className="soft stat">
        <div className="eyebrow">Huy hiệu</div>
        <div className="badges">
          {badges.map((b) => (
            <span key={b.name} className={b.earned ? "on" : undefined} title={`${b.hint}${b.earned ? " — đã đạt" : ""}`}>
              <Icon name={b.earned ? "trophy" : "quiz"} size={18} />
              <small>{b.name}</small>
            </span>
          ))}
        </div>
      </div>
    </aside>
  );
}
