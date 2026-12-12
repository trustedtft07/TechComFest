import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Saksidana | Transparansi Anggaran dan Verifikasi Wujud Nyata",
  description:
    "Platform pemantauan kesesuaian anggaran pemerintah terhadap infrastruktur dan bantuan fisik masyarakat.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
