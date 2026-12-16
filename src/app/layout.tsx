import type { Metadata } from "next";
import { Source_Sans_3, Source_Serif_4 } from "next/font/google";
import type { ReactNode } from "react";
import { DatasetBar, DatasetStrip } from "@/components/layout/DatasetBar";
import { RoleBand, RoleSwitcher } from "@/components/layout/RoleSwitcher";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ToastProvider } from "@/components/ui/Toast";
import "./globals.css";

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-source-sans",
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  weight: ["700"],
  style: ["normal", "italic"],
  variable: "--font-source-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "SaksiDana | Transparansi Anggaran dan Verifikasi Wujud Nyata",
    template: "%s | SaksiDana",
  },
  description:
    "Platform pemantauan kesesuaian anggaran pemerintah terhadap infrastruktur dan bantuan fisik masyarakat.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="id"
      className={`${sourceSans.variable} ${sourceSerif.variable}`}
    >
      <body className="min-h-screen antialiased">
        <ToastProvider>
          <DatasetBar />
          <SiteHeader />
          <DatasetStrip />
          <RoleBand />
          <main>{children}</main>
          <SiteFooter />
          <RoleSwitcher />
        </ToastProvider>
      </body>
    </html>
  );
}
