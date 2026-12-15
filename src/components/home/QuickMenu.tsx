import Image from "next/image";
import Link from "next/link";

const QUICK_LINKS = [
  { href: "/jelajah", icon: "peta", title: "Cek proyek di desaku", note: "Lihat lokasi dan kondisinya di peta" },
  { href: "/klaim", icon: "qr", title: "Pindai QR paketmu", note: "Cocokkan bantuan yang kamu terima" },
  { href: "/scorecard", icon: "rapor", title: "Bandingkan kinerja dinas", note: "Skor kesesuaian tiap instansi" },
  { href: "/dokumen", icon: "dokumen", title: "Baca dokumen program", note: "Anggaran, target, dan bukti foto" },
] as const;

export function QuickMenu() {
  return (
    <section aria-label="Menu cepat" className="page-x grid grid-cols-2 gap-6 pt-5 pb-9 lg:grid-cols-4">
      {QUICK_LINKS.map(({ href, icon, title, note }) => (
        <Link key={href} href={href} className="flex flex-col items-center gap-3.5 text-center">
          <span className="flex size-[72px] items-center justify-center rounded-full bg-biru-muda">
            <Image src={`/icons/${icon}.svg`} alt="" width={32} height={32} />
          </span>
          <span className="flex flex-col gap-1 leading-[1.4]">
            <span className="text-[17px] font-bold text-biru-indigo">{title}</span>
            <span className="text-sm text-teks-redup">{note}</span>
          </span>
        </Link>
      ))}
    </section>
  );
}
