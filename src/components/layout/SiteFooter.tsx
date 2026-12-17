import Link from "next/link";
import { Brand } from "@/components/layout/SiteHeader";
import { FOOTER_EXTRA_ITEMS, NAV_ITEMS } from "@/lib/navigation";

export function SiteFooter() {
  return (
    <footer className="page-x flex flex-col gap-10 bg-biru-indigo pt-16 pb-10 text-[15px] leading-[1.4] text-biru-muda lg:pb-24">
      <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:flex lg:justify-between lg:gap-12">
        <div className="flex flex-1 flex-col gap-3">
          <Brand tone="light" />
          <p className="max-w-[320px]">
            Transparansi anggaran dan verifikasi wujud nyata di daerahmu.
          </p>
        </div>
        <nav aria-label="Halaman" className="flex flex-col gap-1 lg:w-[180px]">
          <p className="pb-1 font-bold text-white">Halaman</p>
          {NAV_ITEMS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex min-h-11 w-fit items-center transition-colors duration-150 hover:text-white"
            >
              {label}
            </Link>
          ))}
        </nav>
        <nav
          aria-label="Panel dan lainnya"
          className="flex flex-col gap-1 lg:w-[190px]"
        >
          <p className="pb-1 font-bold text-white">Panel &amp; Lainnya</p>
          {FOOTER_EXTRA_ITEMS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex min-h-11 w-fit items-center transition-colors duration-150 hover:text-white"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex max-w-[300px] flex-col gap-3 lg:w-[290px]">
          <p className="font-bold text-white">Tentang platform</p>
          <p>
            SaksiDana membandingkan pencairan anggaran, dokumentasi instansi,
            dan bukti lapangan warga secara terbuka.
          </p>
        </div>
      </div>
      <hr className="border-white/30" />
      <p className="text-[13px]">
        Techcomfest 2027, kategori Web Application. Smart Governance &amp; Public Service.
      </p>
    </footer>
  );
}
