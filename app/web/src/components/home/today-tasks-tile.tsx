import Link from "next/link";
import type { TodayTask } from "@/server/queries/home";

/** Ô "Việc hôm nay": tối đa 3 việc chưa xong có hạn hôm nay hoặc đã quá hạn. Thêm / sửa việc ở Bảng việc. */
export function TodayTasksTile({ tasks }: { tasks: TodayTask[] }) {
  return (
    <section className="glass tile">
      <div className="row between">
        <h3>Việc hôm nay</h3>
        <Link className="chip" href="/board">
          Bảng việc
        </Link>
      </div>
      <ul className="todo">
        {tasks.map((t) => (
          <li key={t.id}>
            <i />
            <div>
              <b>{t.title}</b>
              <small className={t.overdue ? "late" : undefined}>{t.due}</small>
            </div>
          </li>
        ))}
        {tasks.length === 0 && (
          <li className="todo-empty">
            <small>Hôm nay không có việc nào tới hạn. Cứ thong thả học theo nhịp của bạn nhé.</small>
          </li>
        )}
        <li className="add">
          <i />
          <Link href="/board">
            <small>Thêm một việc nhỏ…</small>
          </Link>
        </li>
      </ul>
    </section>
  );
}
