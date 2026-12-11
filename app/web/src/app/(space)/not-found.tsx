import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { StatusSheet } from "@/components/ui/status-sheet";

/** 404 trong lớp không gian (notFound() ở trang con, học viên vào /admin…): dock, cảnh, nhạc vẫn giữ nguyên. */
export default function SpaceNotFound() {
  return (
    <StatusSheet
      eyebrow="Lạc đường một chút"
      title={
        <>
          Trang này <em>không có ở đây</em>
        </>
      }
      actions={
        <>
          <Link className="btn" href="/">
            <Icon name="home" size={14} /> Về Không gian
          </Link>
          <Link className="btn line" href="/courses">
            Xem các khoá học
          </Link>
        </>
      }
    >
      Có thể đường dẫn đã cũ, hoặc khoá học đã được cất đi. Mình đưa bạn về chỗ quen nhé.
    </StatusSheet>
  );
}
