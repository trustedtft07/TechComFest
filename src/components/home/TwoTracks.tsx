import Image from "next/image";
import { Button } from "@/components/ui/Button";

type TwoTracksProps = {
  infrastructureCount: number;
  aidCount: number;
};

export function TwoTracks({ infrastructureCount, aidCount }: TwoTracksProps) {
  return (
    <section aria-label="Dua jalur" className="page-x pt-2 pb-10">
      <div className="grid overflow-hidden border border-garis lg:grid-cols-2">
        <article className="relative flex flex-col items-start gap-3.5 overflow-hidden rounded-tl-[80px] rounded-bl-[28px] bg-biru-indigo px-6 py-14 sm:px-12">
          <Image src="/images/jembatan.jpg" alt="" fill sizes="50vw" className="object-cover" />
          <div className="absolute inset-0 bg-biru-tua/95" />
          <p className="relative text-sm leading-[1.4] font-semibold text-garis">
            {infrastructureCount} program berjalan
          </p>
          <h2 className="relative font-serif text-5xl leading-[1.1] font-bold tracking-[-0.48px] text-white">
            Infrastruktur
          </h2>
          <p className="relative max-w-[500px] leading-[1.4] text-garis">
            Jalan, jembatan, dan bangunan publik. Bandingkan dana yang cair dengan wujud di
            lapangan.
          </p>
          <Button href="/jelajah?type=infrastructure" variant="light" className="relative rounded-[10px] px-6">
            Jelajahi infrastruktur
          </Button>
        </article>
        <article className="flex flex-col items-start gap-3.5 rounded-br-[80px] rounded-tr-[28px] bg-white px-6 py-14 sm:px-12">
          <p className="text-sm leading-[1.4] font-semibold text-teks-redup">{aidCount} program berjalan</p>
          <h2 className="font-serif text-5xl leading-[1.1] font-bold tracking-[-0.48px] text-biru-tua">
            Bantuan
          </h2>
          <p className="max-w-[500px] leading-[1.4] text-teks-redup">
            Bantuan sosial dan paket pangan. Cek apakah yang kamu terima sama dengan yang tercatat.
          </p>
          <Button href="/jelajah?type=aid" className="rounded-[10px] px-6">
            Jelajahi bantuan
          </Button>
        </article>
      </div>
    </section>
  );
}
