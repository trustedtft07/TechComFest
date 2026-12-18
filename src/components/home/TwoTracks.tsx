import Image from "next/image";
import { Button } from "@/components/ui/Button";

type TwoTracksProps = {
  infrastructureCount: number;
  aidCount: number;
};

export function TwoTracks({ infrastructureCount, aidCount }: TwoTracksProps) {
  return (
    <section aria-label="Dua jalur" className="page-x border-t border-garis/60 py-16 sm:py-20 lg:py-24">
      <div className="grid overflow-hidden rounded-[28px] border border-garis lg:grid-cols-2">
        <article className="group relative flex flex-col items-start gap-4 overflow-hidden rounded-tl-[80px] rounded-bl-[28px] bg-biru-indigo px-6 py-14 sm:px-14 sm:py-16">
          <Image src="/images/jembatan.webp" alt="" fill sizes="50vw" className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]" />
          <div className="absolute inset-0 bg-biru-tua/95" />
          <p className="relative text-sm leading-[1.4] font-semibold text-garis">
            {infrastructureCount} program berjalan
          </p>
          <h2 className="relative font-serif text-[34px] leading-[1.1] font-bold tracking-[-0.48px] text-white sm:text-5xl">
            Infrastruktur
          </h2>
          <p className="relative max-w-[500px] leading-relaxed text-garis">
            Jalan, jembatan, dan bangunan publik. Bandingkan dana yang cair dengan wujud di
            lapangan.
          </p>
          <Button href="/jelajah?type=infrastructure" variant="light" className="relative mt-2 rounded-[10px] px-6">
            Jelajahi infrastruktur
          </Button>
        </article>
        <article className="flex flex-col items-start gap-4 rounded-tr-[28px] rounded-br-[80px] bg-white px-6 py-14 sm:px-14 sm:py-16">
          <p className="text-sm leading-[1.4] font-semibold text-teks-redup">{aidCount} program berjalan</p>
          <h2 className="font-serif text-[34px] leading-[1.1] font-bold tracking-[-0.48px] text-biru-tua sm:text-5xl">
            Bantuan
          </h2>
          <p className="max-w-[500px] leading-relaxed text-teks-redup">
            Bantuan sosial dan paket pangan. Cek apakah yang kamu terima sama dengan yang tercatat.
          </p>
          <Button href="/jelajah?type=aid" className="mt-2 rounded-[10px] px-6">
            Jelajahi bantuan
          </Button>
        </article>
      </div>
    </section>
  );
}
