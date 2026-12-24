import { AmbientBackdrop } from "@/components/motion/ambient-backdrop";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@xyflow/react/dist/style.css";
import { notoSansThai, notoSerifThai } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Our Roots — ความทรงจำของครอบครัว",
  description: "พื้นที่เก็บความสัมพันธ์ ความทรงจำ และเรื่องราวของครอบครัว",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="th">
      <body
        className={`${notoSansThai.variable} ${notoSerifThai.variable} min-h-dvh bg-background font-sans text-foreground antialiased`}
      >
        <AmbientBackdrop />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
