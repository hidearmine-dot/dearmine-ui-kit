import Link from "next/link";
import { Suspense } from "react";
import { HomeScreen } from "@/components/home/home-screen";
import { HomeTimerTile } from "@/components/home/home-timer-tile";
import { ResumeTile } from "@/components/home/resume-tile";
import { TodayTasksTile } from "@/components/home/today-tasks-tile";
import { Icon } from "@/components/ui/icon";
import { TileSkeleton, WeekSkeleton } from "@/components/ui/skeletons";
import { QUOTES } from "@/data/quotes";
import { requireUser, type CurrentUser } from "@/lib/auth";
import { vnDay } from "@/lib/dates";
import { helloText } from "@/lib/home-widgets";
import { quoteOfDay } from "@/lib/stats-rules";
import { countFocusToday, getResumeTarget, getTodayTasks } from "@/server/queries/home";
import { getWeekRing } from "@/server/queries/stats";

async function WeekRing({ userId, now }: { userId: string; now: Date }) {
  const week = await getWeekRing(userId, now);
  return (
    <div className="week" aria-label="7 ngày gần nhất: ngày sáng màu là ngày bạn có học">
      {week.map((d) => (
        <span key={d.day} className={[d.hit ? "hit" : "", d.today ? "now" : ""].join(" ").trim() || undefined} title={d.hit ? "Có học" : "Chưa học"}>
          <i />
          {d.label}
        </span>
      ))}
    </div>
  );
}

async function TimerData({ userId, now }: { userId: string; now: Date }) {
  return <HomeTimerTile focusToday={await countFocusToday(userId, now)} />;
}

async function ResumeData({ user }: { user: CurrentUser }) {
  return <ResumeTile target={await getResumeTarget(user)} />;
}

async function TodayData({ user, now }: { user: CurrentUser; now: Date }) {
  return <TodayTasksTile tasks={await getTodayTasks(user, now)} />;
}

/**
 * Không gian (trang chủ): mặc định ngày, giờ, lời chào và vòng tuần; còn lại là tiện ích người dùng tự thêm (components/home/home-screen.tsx).
 * Máy chủ chưa biết người dùng bật tiện ích nào (lựa chọn nằm trong localStorage) nên vẽ sẵn nội dung mọi tiện ích,
 * mỗi khối có dữ liệu tải riêng trong <Suspense>; trình duyệt chỉ hiện cái đang bật.
 */
export default async function HomePage() {
  const user = await requireUser();
  const now = new Date();
  const name = user.name.trim() || user.email.split("@")[0];

  return (
    <HomeScreen
      name={name}
      initial={helloText(now)}
      week={
        <Suspense fallback={<WeekSkeleton />}>
          <WeekRing userId={user.id} now={now} />
        </Suspense>
      }
      slots={{
        timer: (
          <Suspense fallback={<TileSkeleton label="Đang tải đồng hồ" className="glass tile timer-tile sk-sheet sk-tile" />}>
            <TimerData userId={user.id} now={now} />
          </Suspense>
        ),
        resume: (
          <Suspense fallback={<TileSkeleton label="Đang tải bài học tiếp theo" className="glass tile resume sk-sheet sk-tile" />}>
            <ResumeData user={user} />
          </Suspense>
        ),
        today: (
          <Suspense fallback={<TileSkeleton label="Đang tải việc hôm nay" />}>
            <TodayData user={user} now={now} />
          </Suspense>
        ),
        jar: (
          <Link className="glass tile jar" href="/heal">
            <div className="eyebrow">Lời nhắn hôm nay</div>
            <p>“{quoteOfDay(QUOTES, vnDay(now))}”</p>
            <small>
              <Icon name="leaf" size={14} /> Ghé góc tịnh tâm
            </small>
          </Link>
        ),
      }}
    />
  );
}
