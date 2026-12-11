"use client";

import { useEffect, useState } from "react";
import { helloText, msToNextMinute, type HelloText } from "@/lib/home-widgets";

/**
 * Đầu trang chủ: thứ ngày tháng, giờ hiện tại (to, chữ Fraunces) và lời chào — theo giờ Việt Nam.
 * Lần vẽ đầu dùng đúng chuỗi máy chủ đã tính (`initial`) để HTML khớp; sau đó tự đổi đúng lúc sang phút mới.
 */
export function HomeHello({ name, initial }: { name: string; initial: HelloText }) {
  const [text, setText] = useState(initial);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const now = new Date();
      setText((prev) => {
        const next = helloText(now);
        return next.time === prev.time && next.day === prev.day && next.greet === prev.greet ? prev : next;
      });
      timer = setTimeout(tick, msToNextMinute(now.getTime()) + 50);
    };
    // Lượt đầu ngay sau khi gắn: lỡ trang tải từ bộ đệm hay máy chủ chậm thì giờ vẫn đúng giờ của máy này
    timer = setTimeout(tick, 0);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <div className="eyebrow">{text.day}</div>
      <time className="home-clock" dateTime={text.time}>
        {text.time}
      </time>
      <h1>
        {text.greet}, <em>{name}</em>.
      </h1>
    </>
  );
}
