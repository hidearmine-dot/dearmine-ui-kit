import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import type { PageWindow } from "@/lib/pagination";

/**
 * Chuyển trang cho danh sách dài (50 dòng mỗi trang). `hrefs` là link của trang trước / sau (null khi không có).
 * Chỉ có một trang thì không hiện gì.
 */
export function Pager({ at, hrefs, unit }: { at: PageWindow; hrefs: { prev: string | null; next: string | null }; unit: string }) {
  if (at.pages <= 1) return null;
  return (
    <nav className="pager list-pager" aria-label="Chuyển trang">
      {hrefs.prev ? (
        <Link className="chip" href={hrefs.prev}>
          <Icon name="left" size={13} /> Trang trước
        </Link>
      ) : (
        <span />
      )}
      <small>
        Trang {at.page}/{at.pages} · {at.total} {unit}
      </small>
      {hrefs.next ? (
        <Link className="chip" href={hrefs.next}>
          Trang sau <Icon name="right" size={13} />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
