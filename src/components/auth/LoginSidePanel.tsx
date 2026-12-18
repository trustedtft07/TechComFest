import Image from "next/image";
import { CountUp } from "@/components/ui/CountUp";

const ROLE_CARDS = [
  { icon: "warga", title: "Warga", note: "Masuk dengan Google, tanpa kata sandi" },
  { icon: "instansi", title: "Instansi", note: "Akun admin dinas dari Inspektorat" },
  { icon: "auditor", title: "Auditor", note: "Akun pemeriksa Inspektorat" },
] as const;

export function LoginSidePanel({ programCount }: { programCount: number }) {
  return (
    <div className="relative hidden flex-col justify-center bg-biru-tua xl:flex xl:w-1/2 xl:shrink-0 xl:rounded-tr-[180px] xl:py-16 xl:pr-14 xl:pl-[max(2.5rem,calc((100vw-75rem)/2))]">
      <div className="animate-fade-up flex w-full max-w-[496px] flex-col gap-6">
        <p className="text-[15px] font-semibold tracking-[0.04em] text-kunyit uppercase">
          Masuk ke SaksiDana
        </p>
        <h1 className="font-serif text-[40px] leading-[1.16] font-bold text-white 2xl:text-[44px]">
          Satu akun untuk memantau dan menindaklanjuti.
        </h1>
        <p className="text-[17px] leading-relaxed text-white/85">
          Warga bisa melapor dan mengklaim bantuan. Instansi menjawab
          klarifikasi. Auditor memutuskan hasil pemeriksaan.
        </p>
        <div className="group relative h-[168px] w-full shrink-0 overflow-hidden rounded-[26px] rounded-tr-[84px]">
          <Image
            src="/images/jembatan.webp"
            alt=""
            fill
            sizes="496px"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-linear-to-r from-biru-tua/15 to-biru-tua/70" />
          <span className="absolute bottom-4 left-4 rounded-xl bg-kunyit px-3.5 py-2 text-sm font-bold tabular-nums text-biru-tua shadow-sm">
            <CountUp value={programCount} /> program dipantau warga
          </span>
        </div>
        <ul className="flex flex-col gap-3.5 pt-1">
          {ROLE_CARDS.map(({ icon, title, note }) => (
            <li
              key={icon}
              className="flex items-center gap-4 rounded-2xl bg-biru-indigo px-[18px] py-3.5 transition-colors duration-150 hover:bg-biru-utama/55"
            >
              <span className="flex size-[46px] shrink-0 items-center justify-center rounded-[14px] bg-kunyit">
                <Image
                  src={`/images/masuk/ikon-${icon}.svg`}
                  alt=""
                  width={24}
                  height={24}
                />
              </span>
              <span className="flex min-w-0 flex-col gap-0.5 text-white">
                <span className="text-[17px] font-bold">{title}</span>
                <span className="text-[15px] text-white/80">{note}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
