"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOutAction } from "@/server/actions/auth";
import { flushAndClearSpace } from "./use-space-sync";

/** Đăng xuất: gửi nốt + xoá dữ liệu không gian trong trình duyệt, rồi mới đăng xuất ở máy chủ. */
async function signOutAndClear() {
  await flushAndClearSpace();
  await signOutAction();
}

export type ShellUser = { name: string; role: "admin" | "learner" };

const ROLE_LABEL: Record<ShellUser["role"], string> = { admin: "Admin", learner: "Học viên" };

/**
 * Avatar trên phải + bảng nhỏ: tên, vai, "Quản trị" (chỉ Admin thấy), "Đăng xuất".
 * Ẩn link Quản trị chỉ là phụ — quyền thật kiểm ở máy chủ (requireAdmin trong admin/layout.tsx).
 */
export function UserMenu({ user }: { user: ShellUser }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const initial = (user.name.trim()[0] ?? "?").toUpperCase();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    // Bắt Esc ở pha capture để đóng bảng này trước, không đóng luôn bảng nổi bên dưới
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  return (
    <div className="user-menu" ref={wrapRef}>
      <button className="pill" onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open} aria-label={`Tài khoản: ${user.name}`} title="Tài khoản">
        <span className="avatar" style={{ width: 24, height: 24, fontSize: 11 }}>
          {initial}
        </span>
        <span className="hide-m">{user.name}</span>
      </button>
      {open && (
        <div className="glass user-pop" role="menu">
          <div className="user-pop-who">
            <b>{user.name}</b>
            <small>{ROLE_LABEL[user.role]}</small>
          </div>
          {user.role === "admin" && (
            <Link className="btn line sm" href="/admin" role="menuitem" onClick={() => setOpen(false)}>
              Quản trị
            </Link>
          )}
          <form action={signOutAndClear}>
            <button className="btn line sm" role="menuitem">
              Đăng xuất
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
