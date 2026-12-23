import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Our Roots — ความทรงจำของครอบครัว",
  description: "พื้นที่เก็บความสัมพันธ์ ความทรงจำ และเรื่องราวของครอบครัว",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
