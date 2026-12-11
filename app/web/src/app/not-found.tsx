import type { Metadata } from "next";
import Link from "next/link";
import { LoginScene } from "@/components/shell/login-scene";
import { Icon } from "@/components/ui/icon";
import { StatusSheet } from "@/components/ui/status-sheet";

export const metadata: Metadata = { title: "Không tìm thấy trang — DEARMINE Academy" };

/**
 * 404 cho đường dẫn không khớp trang nào (nằm ngoài lớp không gian nên không có dock / nhạc),
 * vẫn có cảnh nền người dùng đã chọn — không bao giờ là trang trắng.
 */
export default function RootNotFound() {
  return (
    <>
      <LoginScene />
      <main id="view" style={{ inset: 20 }}>
        <StatusSheet
          eyebrow="Lạc đường một chút"
          title={
            <>
              Trang này <em>không có ở đây</em>
            </>
          }
          actions={
            <Link className="btn" href="/">
              <Icon name="home" size={14} /> Về Không gian
            </Link>
          }
        >
          Đường dẫn này không dẫn tới đâu cả. Mình đưa bạn về không gian của bạn nhé.
        </StatusSheet>
      </main>
    </>
  );
}
