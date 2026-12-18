"use client";

import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import { useRef } from "react";
import { ProgramCard } from "@/components/programs/ProgramCard";
import { Button } from "@/components/ui/Button";
import type { ProgramSummaryDto } from "@/types";

type TopProgramsProps = {
  totalPrograms: number;
  items: Array<{ program: ProgramSummaryDto; photoUrl: string }>;
};

const CARD_RADII = [
  "rounded-tl-[96px] rounded-tr-3xl rounded-br-3xl rounded-bl-3xl",
  "rounded-3xl",
  "rounded-tl-3xl rounded-tr-3xl rounded-br-[40px] rounded-bl-3xl",
] as const;

export function TopPrograms({ totalPrograms, items }: TopProgramsProps) {
  const trackRef = useRef<HTMLUListElement>(null);

  function scrollByCard(direction: 1 | -1) {
    const track = trackRef.current;
    if (!track) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    track.scrollBy({
      left: direction * (track.clientWidth / 3),
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  return (
    <section className="page-x flex flex-col gap-12 py-20 sm:py-24 lg:flex-row lg:gap-14 lg:py-32">
      <div className="flex flex-col items-center justify-center gap-[18px] rounded-tl-[100px] rounded-tr-[28px] rounded-br-[28px] rounded-bl-[28px] bg-biru-muda px-5 py-10 text-center lg:w-[264px] lg:shrink-0">
        <h2 className="font-serif text-[30px] sm:text-[40px] leading-[1.12] font-bold tracking-[-0.4px] text-biru-indigo">
          Proyek terbesar
        </h2>
        <p className="leading-[1.4] text-teks-redup">
          Diurutkan dari nilai anggaran tertinggi. Bandingkan dana yang cair
          dengan bukti fisiknya.
        </p>
        <Button href="/jelajah?sort=budget_desc" variant="outline">
          Lihat semua {totalPrograms} program
        </Button>
        <div className="mt-3.5 flex gap-4">
          <button
            type="button"
            aria-label="Geser ke proyek sebelumnya"
            onClick={() => scrollByCard(-1)}
            className="flex size-[68px] items-center justify-center rounded-full border border-biru-utama text-biru-utama transition duration-150 hover:bg-white active:scale-95"
          >
            <ArrowLeft size={26} weight="bold" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Geser ke proyek berikutnya"
            onClick={() => scrollByCard(1)}
            className="flex size-[68px] items-center justify-center rounded-full bg-biru-utama text-white transition duration-150 hover:bg-biru-indigo active:scale-95"
          >
            <ArrowRight size={26} weight="bold" aria-hidden="true" />
          </button>
        </div>
      </div>

      <ul
        ref={trackRef}
        className="flex min-w-0 flex-1 snap-x snap-mandatory gap-6 overflow-x-auto pb-2"
      >
        {items.map(({ program, photoUrl }, index) => (
          <li
            key={program.id}
            className="flex w-[min(300px,80%)] shrink-0 snap-start lg:w-[calc((100%-48px)/3)]"
          >
            <div className="flex w-full flex-col [&>a]:flex-1">
              <ProgramCard
                program={program}
                photoUrl={photoUrl}
                radiusClass={CARD_RADII[index % CARD_RADII.length]}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
