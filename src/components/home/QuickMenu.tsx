import Image from "next/image";
import Link from "next/link";

const QUICK_LINKS = [
  {
    href: "/jelajah",
    icon: "peta",
    title: "Cek proyek di desaku",
    note: "Lihat lokasi dan kondisinya di peta",
    cta: "Buka peta",
  },
  {
    href: "/klaim",
    icon: "qr",
    title: "Pindai QR paketmu",
    note: "Cocokkan bantuan yang kamu terima",
    cta: "Pindai QR",
  },
  {
    href: "/scorecard",
    icon: "rapor",
    title: "Bandingkan kinerja dinas",
    note: "Skor kesesuaian tiap instansi",
    cta: "Lihat rapor",
  },
  {
    href: "/dokumen",
    icon: "dokumen",
    title: "Baca dokumen program",
    note: "Anggaran, target, dan bukti foto",
    cta: "Baca dokumen",
  },
] as const;

export function QuickMenu() {
  return (
    <section
      aria-label="Menu cepat"
      className="page-x grid grid-cols-2 gap-4 border-t border-garis/60 py-16 sm:gap-7 sm:py-20 lg:grid-cols-4 lg:py-24"
    >
      {QUICK_LINKS.map(({ href, icon, title, note, cta }) => (
        <Link
          key={href}
          href={href}
          className="group lift flex flex-col items-center gap-4 rounded-3xl border-[1.5px] border-garis-tegas bg-white px-4 py-7 text-center hover:border-biru-utama sm:px-6 sm:py-8"
        >
          <span className="flex size-[64px] items-center justify-center rounded-full bg-biru-muda transition-transform duration-200 ease-out group-hover:scale-105 sm:size-[72px]">
            <Image src={`/icons/${icon}.svg`} alt="" width={32} height={32} />
          </span>
          <span className="flex flex-col gap-1 leading-[1.4]">
            <span className="text-base font-bold text-biru-indigo sm:text-[17px]">
              {title}
            </span>
            <span className="text-sm text-teks-redup">{note}</span>
          </span>
          <span className="mt-auto text-[15px] font-bold text-biru-utama group-hover:underline">
            {cta}
          </span>
        </Link>
      ))}
    </section>
  );
}
