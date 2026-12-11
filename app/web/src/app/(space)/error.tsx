"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Icon } from "@/components/ui/icon";
import { StatusSheet } from "@/components/ui/status-sheet";

/** Lỗi khi dựng một trang trong lớp không gian: chỉ thay phần #view, dock / cảnh / nhạc vẫn chạy. Không hiện mã lỗi. */
export default function SpaceError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error("Trang trong không gian bị lỗi", error);
  }, [error]);

  return (
    <StatusSheet
      eyebrow="Có chút trục trặc"
      title={
        <>
          Phần này <em>chưa tải được</em>
        </>
      }
      actions={
        <>
          <button className="btn" onClick={() => retry()}>
            <Icon name="reset" size={14} /> Thử lại
          </button>
          <Link className="btn line" href="/">
            Về Không gian
          </Link>
        </>
      }
    >
      Mình chưa lấy được dữ liệu cho trang này. Bạn bấm “Thử lại” nhé — nếu vẫn chưa được, đợi một lát rồi quay lại.
    </StatusSheet>
  );
}
