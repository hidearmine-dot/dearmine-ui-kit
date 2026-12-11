"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@/stores/toast-store";

const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && (t.matches("input, textarea, select") || t.isContentEditable);

/**
 * Phím tắt phòng học: ← → sang bài trước / sau (khi không đang gõ), Esc thoát chế độ tập trung.
 * Chế độ tập trung = lớp `focus` trên <body> (shell.css ẩn dock, cụm trên, thanh nhạc; screens.css ẩn hai cột bên).
 */
export function useRoomKeys({ prevHref, nextHref }: { prevHref: string | null; nextHref: string | null }) {
  const router = useRouter();
  const [focus, setFocus] = useState(false);
  const focusRef = useRef(focus);

  useEffect(() => {
    focusRef.current = focus;
    document.body.classList.toggle("focus", focus);
  }, [focus]);
  // Rời phòng học thì trả lại dock, cụm trên, thanh nhạc
  useEffect(() => () => document.body.classList.remove("focus"), []);

  // Esc bắt ở pha capture (chạy trước SpaceShell): đang tập trung thì Esc chỉ thoát tập trung, đánh dấu đã xử lý
  // để SpaceShell không đóng luôn bảng nổi trên cùng.
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !focusRef.current) return;
      e.preventDefault();
      setFocus(false);
    };
    document.addEventListener("keydown", onEsc, true);
    return () => document.removeEventListener("keydown", onEsc, true);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || isTyping(e.target)) return;
      const href = e.key === "ArrowLeft" ? prevHref : e.key === "ArrowRight" ? nextHref : null;
      if (href) {
        e.preventDefault();
        router.push(href);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [prevHref, nextHref, router]);

  const toggleFocus = useCallback(() => {
    if (!focus) toast("Chế độ tập trung — bấm Esc để thoát");
    setFocus(!focus);
  }, [focus]);

  return { focus, toggleFocus };
}
