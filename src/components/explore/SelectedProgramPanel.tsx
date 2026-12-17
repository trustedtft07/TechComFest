"use client";

import Image from "next/image";
import { ProgressRow } from "@/components/programs/ProgressRow";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { cleanDisplayName, formatRupiahShort } from "@/lib/format";
import { getProgramGap, getProgramPhotoUrl } from "@/lib/program-view";
import type { ProgramSummaryDto } from "@/types";

const ROW_STYLE = { textClass: "text-[13px]", labelWidthClass: "w-[84px]", barClass: "flex-1", heightClass: "h-2.5" };

function formatCheckedDate(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}

export function SelectedProgramPanel({ program }: { program: ProgramSummaryDto }) {
  const gap = getProgramGap(program);
  const flagged = program.verificationStatus !== "verified";
  const lastChecked = program.latestUpdateAt;
  const showGapPoints = gap.gapPoints > 0 || !flagged;

  return (
    <aside
      key={program.id}
      aria-label="Program terpilih"
      className="animate-fade-in flex flex-col overflow-hidden rounded-[32px] border border-garis bg-white lg:w-[400px] lg:shrink-0"
    >
      <div className="relative h-[200px] shrink-0">
        <Image
          src={getProgramPhotoUrl(program)}
          alt={`Foto progres ${cleanDisplayName(program.title)}`}
          fill
          sizes="400px"
          className="object-cover"
        />
      </div>
      <div className="flex flex-1 flex-col items-start gap-3.5 px-7 pt-6 pb-7">
        <p className={cn("text-[13px] font-semibold", flagged ? "text-bata" : "text-biru-utama")}>
          {program.regionName}
        </p>
        <h2 className="font-serif text-2xl font-bold text-biru-tua">{cleanDisplayName(program.title)}</h2>
        <p className="text-sm tabular-nums text-teks-redup">
          {formatRupiahShort(program.budgetAllocated)} anggaran
          {lastChecked && `, diperiksa ${formatCheckedDate(lastChecked)}`}
        </p>
        <div className="flex w-full items-center gap-3.5 rounded-2xl bg-latar px-[18px] py-3.5">
          <span className={cn("text-[40px] leading-normal font-extrabold tabular-nums", flagged ? "text-bata" : "text-biru-utama")}>
            {showGapPoints ? gap.gapPoints : program.realityGapScore}
          </span>
          <span className="flex-1 text-[13px] font-medium text-teks-redup">
            {showGapPoints
              ? "poin selisih antara dana cair dan wujud fisik"
              : "skor anomali berdasarkan indikator lapangan dan harga satuan"}
          </span>
        </div>
        <ProgressRow label="Dana cair" value={program.disbursementPct} tone="utama" {...ROW_STYLE} />
        <ProgressRow label={gap.actualBarLabel} value={gap.actualPct} tone={flagged ? "bata" : "utama"} {...ROW_STYLE} />
        <Button href={`/programs/${program.id}`} className="mt-auto w-full rounded-xl">
          Buka detail dan bukti lapangan
        </Button>
      </div>
    </aside>
  );
}
