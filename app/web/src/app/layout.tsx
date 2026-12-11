import type { Metadata } from "next";
import { fontVariables } from "@/lib/fonts";
import "@/styles/base.css";
import "@/styles/shell.css";
import "@/styles/screens.css";
import "@/styles/work.css";
import "@/styles/home.css";
import "@/styles/fonts.css";

export const metadata: Metadata = {
  title: "DEARMINE Academy",
  description: "Không gian học tập, làm việc và tịnh tâm của DEARMINE.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
