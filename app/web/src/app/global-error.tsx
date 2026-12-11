"use client";

import { useEffect } from "react";
import { LoginScene } from "@/components/shell/login-scene";
import { Icon } from "@/components/ui/icon";
import { StatusSheet } from "@/components/ui/status-sheet";
import { fontVariables } from "@/lib/fonts";
import "@/styles/base.css";
import "@/styles/shell.css";
import "@/styles/screens.css";
import "@/styles/fonts.css";

/**
 * Lỗi ở chính layout gốc: trang này thay cả layout nên tự dựng <html>, nạp CSS + font, và vẫn có cảnh nền.
 * Không hiện mã lỗi kỹ thuật cho người dùng.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error("Lỗi ở layout gốc", error);
  }, [error]);

  return (
    <html lang="vi" className={fontVariables}>
      <body>
        <title>Có chút trục trặc — DEARMINE Academy</title>
        <LoginScene />
        <main id="view" style={{ inset: 20 }}>
          <StatusSheet
            eyebrow="Có chút trục trặc"
            title={
              <>
                Academy <em>chưa mở được</em>
              </>
            }
            actions={
              <>
                <button className="btn" onClick={() => retry()}>
                  <Icon name="reset" size={14} /> Thử lại
                </button>
                {/* Thẻ <a> thường (không phải <Link>): tải lại hẳn trang để dựng lại layout gốc đang hỏng */}
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                <a className="btn line" href="/">
                  Về Không gian
                </a>
              </>
            }
          >
            Mình gặp lỗi khi mở Academy. Bạn bấm “Thử lại” nhé — nếu vẫn chưa được, đợi một lát rồi tải lại trang.
          </StatusSheet>
        </main>
      </body>
    </html>
  );
}
