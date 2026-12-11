import Link from "next/link";
import { formatHours } from "@/lib/course-progress";
import { initialOf } from "@/lib/stats-rules";
import type { LeaderRow, Leaderboard as LeaderboardData } from "@/server/queries/leaderboard";

// Dòng xếp hạng không mang id người dùng (xem LeaderRow): "là tôi" đọc từ `isMe`, khoá React là `key` theo hạng.

const nameOf = (r: LeaderRow) => (r.isMe ? `${r.name} (bạn)` : r.name);

function Pod({ row, pos }: { row: LeaderRow | undefined; pos: 1 | 2 | 3 }) {
  if (!row) {
    return (
      <div className={`pod p${pos} pod-empty`}>
        <span className="avatar" aria-hidden="true">
          ·
        </span>
        <b>Còn trống</b>
        <small>Chờ người tiếp theo</small>
        <div className="step">{pos}</div>
      </div>
    );
  }
  return (
    <div className={`pod p${pos}`}>
      <span className="avatar" aria-hidden="true">
        {initialOf(row.name)}
      </span>
      <b>{nameOf(row)}</b>
      <small>{formatHours(row.minutes)} giờ</small>
      <div className="step" aria-label={`Hạng ${pos}`}>
        {pos}
      </div>
    </div>
  );
}

function RankRow({ row, label }: { row: LeaderRow; label?: string }) {
  return (
    <div className={row.isMe ? "drow on" : "drow"}>
      <small style={{ width: 18 }}>{row.rank ?? "–"}</small>
      <span className="avatar" style={{ width: 28, height: 28, fontSize: 11 }} aria-hidden="true">
        {initialOf(row.name)}
      </span>
      <b className="grow">{label ?? nameOf(row)}</b>
      <small className="hide-s">{row.department ?? ""}</small>
      <small>{row.coursesDone} khoá</small>
      <small style={{ color: "var(--amber)" }}>{formatHours(row.minutes)} giờ</small>
    </div>
  );
}

/** Bục top 3 (thứ tự 2 · 1 · 3 như mockup), hạng 4–10, và dòng "Bạn" khi tôi ngoài top 10. */
export function Leaderboard({ board }: { board: LeaderboardData }) {
  const { top, me } = board;
  if (top.length === 0) {
    return (
      <div className="rank-empty">
        <p className="mute">Tháng này chưa ai ghi giờ học. Học xong một bài là bạn mở màn bảng xếp hạng đấy.</p>
        <Link className="btn line sm" href="/courses">
          Chọn một khoá để học
        </Link>
      </div>
    );
  }
  return (
    <>
      <div className="podium">
        <Pod row={top[1]} pos={2} />
        <Pod row={top[0]} pos={1} />
        <Pod row={top[2]} pos={3} />
      </div>
      <div className="rows">
        {top.slice(3).map((r) => (
          <RankRow key={r.key} row={r} />
        ))}
        {me && (
          <>
            <div className="rank-gap" aria-hidden="true">
              ⋯
            </div>
            <RankRow row={me} label={me.rank ? "Bạn" : "Bạn — tháng này chưa có giờ học"} />
          </>
        )}
      </div>
    </>
  );
}
