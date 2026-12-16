import Link from "next/link";
import { Brand } from "@/components/layout/SiteHeader";
import { NAV_ITEMS } from "@/lib/navigation";

export function SiteFooter() {
  return (
    <footer className="page-x flex flex-col gap-10 bg-biru-indigo pt-16 pb-9 text-[15px] leading-[1.4] text-biru-muda">
      <div className="flex flex-col gap-10 lg:flex-row lg:gap-24">
        <div className="flex flex-1 flex-col gap-3">
          <Brand tone="light" />
          <p className="max-w-[360px]">
            Transparansi anggaran dan verifikasi wujud nyata di daerahmu.
          </p>
        </div>
        <nav aria-label="Halaman" className="flex w-[220px] flex-col gap-3">
          <p className="font-bold text-white">Halaman</p>
          {NAV_ITEMS.map(({ href, label }) => (
            <Link key={href} href={href} className="w-fit">
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex max-w-[340px] flex-col gap-3 lg:w-[340px]">
          <p className="font-bold text-white">Tentang data</p>
          <p>
            Dataset Simulasi untuk Techcomfest 2027. Foto dan angka adalah contoh, bukan data
            resmi pemerintah.
          </p>
        </div>
      </div>
      <hr className="border-white" />
      <p className="text-[13px]">
        Techcomfest 2027, kategori Web Application. Smart Governance &amp; Public Service.
      </p>
    </footer>
  );
}
