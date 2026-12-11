"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { MAX_NOTE_LENGTH } from "@/lib/validation/learn";
import { draftOr, hasUnsaved, saveDraft, setDraft } from "./lesson-note-drafts";

const SAVE_DELAY_MS = 1000;
type Status = { kind: "idle" | "saving" | "saved" } | { kind: "error"; message: string };

/**
 * Ghi chú riêng cho bài đang học: tự lưu lên máy chủ sau 1 giây ngừng gõ; rời bài khi còn chữ chưa lưu thì lưu ngay.
 * Lưu không được (mất mạng) thì giữ chữ lại và thử lại: lần gõ sau, khi có mạng lại, khi rời bài (lesson-note-drafts.ts).
 */
export function LessonNotes({ lessonId, initialBody }: { lessonId: string; initialBody: string }) {
  const [body, setBody] = useState(() => draftOr(lessonId, initialBody));
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(true);

  const flush = async () => {
    clearTimeout(timer.current);
    if (!hasUnsaved(lessonId)) return;
    setStatus({ kind: "saving" });
    const res = await saveDraft(lessonId);
    if (!mounted.current) return;
    if (res.kind === "error") setStatus({ kind: "error", message: res.message });
    else if (!hasUnsaved(lessonId)) setStatus({ kind: "saved" });
  };
  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  });

  // Rời bài (đổi bài, đổi trang) hoặc đóng tab khi còn chữ chưa lưu → lưu ngay; có mạng lại → thử lại.
  // Mở lại bài còn bản nháp chưa lưu được (lần trước mất mạng) → thử lưu luôn.
  useEffect(() => {
    mounted.current = true;
    const onLeave = () => void flushRef.current();
    window.addEventListener("pagehide", onLeave);
    window.addEventListener("online", onLeave);
    if (hasUnsaved(lessonId)) onLeave();
    return () => {
      mounted.current = false;
      window.removeEventListener("pagehide", onLeave);
      window.removeEventListener("online", onLeave);
      onLeave();
    };
  }, [lessonId]);

  const onChange = (text: string) => {
    setBody(text);
    setDraft(lessonId, text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flushRef.current(), SAVE_DELAY_MS);
  };

  const line =
    status.kind === "saving" ? "Đang lưu…" : status.kind === "saved" ? "Đã lưu." : status.kind === "error" ? status.message : "Tự lưu. Chỉ mình bạn đọc được.";

  return (
    <aside className="glass notes">
      <h3 id="note-title">Ghi chú bài này</h3>
      <textarea
        className="pad"
        aria-labelledby="note-title"
        placeholder="Điều mình vừa hiểu ra…"
        maxLength={MAX_NOTE_LENGTH}
        value={body}
        onChange={(e) => onChange(e.target.value)}
      />
      <small role="status" style={status.kind === "error" ? { color: "var(--rose)" } : undefined}>
        {line}
      </small>
      <div className="soft tip">
        <Icon name="leaf" size={16} />
        <span>
          Học 25 phút rồi nghỉ mắt 5 phút.{" "}
          <Link href="/heal">
            <u>Thở một nhịp</u>
          </Link>
        </span>
      </div>
    </aside>
  );
}
