import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { CountUp } from "@/components/ui/CountUp";

export function Hero({ totalPrograms }: { totalPrograms: number }) {
  return (
    <section className="page-x relative flex flex-col items-start gap-12 overflow-hidden bg-linear-to-b from-latar to-white py-16 sm:py-20 lg:min-h-[620px] lg:flex-row lg:items-center lg:justify-between lg:gap-16 lg:py-24">
      <Image
        src="/images/peta-indonesia.svg"
        alt=""
        fill
        priority
        fetchPriority="high"
        sizes="100vw"
        className="pointer-events-none object-cover opacity-55"
      />

      <div className="relative flex w-full flex-col gap-6 lg:max-w-[580px]">
        <h1 className="animate-fade-up font-serif text-[40px] leading-[1.08] font-bold tracking-[-1.2px] text-biru-indigo sm:text-[56px] sm:tracking-[-1.68px]">
          Uang sudah cair.
          <br />
          Sudah ada <span className="text-biru-utama italic">wujudnya?</span>
        </h1>
        <p
          style={{ animationDelay: "120ms" }}
          className="animate-fade-up max-w-[500px] text-[18px] leading-relaxed text-teks-redup sm:text-[19px]"
        >
          Lihat proyek dan bantuan pemerintah di desamu, lalu cek apakah sudah
          sesuai dengan kenyataannya.
        </p>
        <form
          action="/jelajah"
          role="search"
          style={{ animationDelay: "240ms" }}
          className="animate-fade-up mt-2 flex w-full max-w-[540px] items-center justify-between gap-2 rounded-2xl border-2 border-biru-utama bg-white py-2.5 pr-2.5 pl-4 shadow-[0_8px_24px_#0f295c1f] focus-within:ring-2 focus-within:ring-biru-utama focus-within:ring-offset-2 sm:pl-6"
        >
          <label htmlFor="cari-hero" className="sr-only">
            Cari desa, jalan, atau proyek
          </label>
          <input
            id="cari-hero"
            name="search"
            type="search"
            placeholder="Cari desa, jalan, atau proyek"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-teks placeholder:text-teks-redup focus:outline-none sm:text-[17px]"
          />
          <Button type="submit" className="px-5 py-3.5 text-base sm:px-[34px] sm:py-4">
            Cari
          </Button>
        </form>
      </div>

      <div
        style={{ animationDelay: "120ms" }}
        className="animate-pop relative h-[300px] w-full max-w-[540px] lg:h-[460px] lg:w-[520px] lg:shrink-0"
      >
        <Image
          src="/images/hero.webp"
          alt="Pekerja konstruksi di atas rangka bangunan"
          fill
          priority
          sizes="(min-width: 1024px) 520px, 100vw"
          className="rounded-tl-[160px] rounded-tr-[28px] rounded-br-[160px] rounded-bl-[28px] object-cover"
        />
        <div
          style={{ animationDelay: "240ms" }}
          className="animate-pop absolute bottom-4 left-4 flex size-[110px] flex-col items-center justify-center rounded-full bg-kunyit text-biru-indigo shadow-md lg:bottom-8 lg:-left-10 lg:size-[132px]"
        >
          <span className="text-[44px] leading-none font-extrabold tracking-[-0.88px] tabular-nums">
            <CountUp value={totalPrograms} />
          </span>
          <span className="text-[13px] leading-[1.4] font-semibold">
            program aktif
          </span>
        </div>
      </div>
    </section>
  );
}
