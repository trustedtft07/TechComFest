"use client";

import Image from "next/image";
import Link from "next/link";
import { ProgressRow } from "@/components/programs/ProgressRow";
import { useProgramDetail } from "@/components/programs/useProgramDetail";
import { cn } from "@/lib/cn";
import { formatRupiahShort } from "@/lib/format";
import { getProgramGap, getProgramPhotoUrl } from "@/lib/program-view";
import type { ProgramSummaryDto } from "@/types";

const ROW_STYLE = { textClass: "text-xs", labelWidthClass: "w-[70px]", barClass: "w-[100px] shrink-0", heightClass: "h-2" };
const ON_SCHEDULE_MAX_GAP = 10;

export function ProgramMiniCard({ program }: { program: ProgramSummaryDto }) {
  const detail = useProgramDetail(program.id);
  const gap = getProgramGap(program);
  const onSchedule = gap.gapPoints <= ON_SCHEDULE_MAX_GAP;
  const tone = onSchedule ? "text-biru-utama" : "text-bata";

  return (
    <Link
      href={`/programs/${program.id}`}
      className="relative flex flex-col overflow-hidden rounded-3xl border border-garis bg-white transition-shadow hover:shadow-lg"
    >
      <div className="relative h-[150px] shrink-0">
        <Image
          src={getProgramPhotoUrl(program, detail)}
          alt={`Foto progres ${program.title}`}
          fill
          sizes="(min-width: 1024px) 282px, 100vw"
          className="object-cover"
        />
      </div>
      <span className={cn("absolute top-[13px] left-[13px] rounded-full bg-white px-3 py-1.5 text-xs font-semibold", tone)}>
        {onSchedule ? "Sesuai jadwal" : `Selisih ${gap.gapPoints} poin`}
      </span>
      <div className="flex flex-col items-start gap-2.5 px-5 pt-[18px] pb-[22px]">
        <span className={cn("text-xs font-semibold", tone)}>{program.category}</span>
        <h3 className="font-serif text-[17px] font-bold text-biru-tua">{program.title}</h3>
        <p className="text-[13px] text-teks-redup">{formatRupiahShort(program.budgetAllocated)} anggaran</p>
        <ProgressRow label="Dana cair" value={program.disbursementPct} tone="utama" {...ROW_STYLE} />
        <ProgressRow label={gap.actualBarLabel} value={gap.actualPct} tone={onSchedule ? "utama" : "bata"} {...ROW_STYLE} />
      </div>
    </Link>
  );
}
