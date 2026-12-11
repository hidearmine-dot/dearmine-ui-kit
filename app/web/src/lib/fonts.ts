import { Be_Vietnam_Pro, Fraunces } from "next/font/google";

// Nạp font một chỗ, dùng chung cho layout gốc và app/global-error.tsx (trang lỗi gốc tự dựng <html> riêng).

const fraunces = Fraunces({
  subsets: ["latin", "latin-ext", "vietnamese"],
  style: ["normal", "italic"],
  weight: ["400", "600"],
  variable: "--font-fraunces",
  display: "swap",
});

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["400", "500", "600"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

/** Gắn vào className của <html> để có biến --font-fraunces, --font-be-vietnam-pro (xem styles/fonts.css). */
export const fontVariables = `${fraunces.variable} ${beVietnamPro.variable}`;
