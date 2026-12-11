import { SpaceShell } from "@/components/shell/space-shell";
import { requireUser } from "@/lib/auth";
import { getMySpace } from "@/server/queries/space";
import { getStreak } from "@/server/queries/stats";
import { countUnreadNotifications } from "@/server/queries/work";

// Lớp không gian dùng chung cho mọi trang trong nhóm (space): gắn một lần, giữ cảnh nền, nhạc, đồng hồ, bảng nổi khi đổi trang.
// Chỉ hiện sau khi đăng nhập. Layout không chạy lại khi đổi trang, nên proxy.ts kiểm phiên ở mỗi yêu cầu
// và từng trang / action vẫn tự gọi requireUser(). Số thông báo ở đây chỉ là số lúc tải trang; chuông tự hỏi lại khi đổi trang.
// Chuỗi ngày: các action làm đổi chuỗi (xong bài, nộp bài tập, xong phiên tập trung) gọi revalidatePath("/", "layout") để layout vẽ lại.
// Cài đặt + ghi chú dán đã lưu trên máy chủ: SpaceShell so với bản trong localStorage lúc mở app.
export default async function SpaceLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const [unread, streak, space] = await Promise.all([
    countUnreadNotifications(user.id),
    getStreak(user.id),
    getMySpace(user),
  ]);
  return (
    <SpaceShell user={{ name: user.name || user.email, role: user.role }} unread={unread} streak={streak} space={space}>
      {children}
    </SpaceShell>
  );
}
