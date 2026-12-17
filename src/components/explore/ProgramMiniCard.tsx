"use client";

import Image from "next/image";
import Link from "next/link";
import { ProgressRow } from "@/components/programs/ProgressRow";
import { cn } from "@/lib/cn";
import { cleanDisplayName, formatRupiahShort } from "@/lib/format";
import { getProgramGap, getProgramPhotoUrl } from "@/lib/program-view";
import type { ProgramSummaryDto } from "@/types";

const ROW_STYLE = { textClass: "text-xs", labelWidthClass: "w-[70px]", barClass: "w-[100px] shrink-0", heightClass: "h-2" };

export function ProgramMiniCard({ program }: { program: ProgramSummaryDto }) {
  const gap = getProgramGap(program);
  const isVerified = program.verificationStatus === "verified";
  const tone = isVerified ? "text-biru-utama" : "text-bata";
  const statusLabel = isVerified
    ? "Sesuai jadwal"
    : gap.gapPoints > 0
      ? `Selisih ${gap.gapPoints} poin`
      : program.verificationStatus === "anomaly"
        ? "Anomali terdeteksi"
        : "Perlu diperiksa";

  return (
    <Link
      href={`/programs/${program.id}`}
      className="group lift relative flex flex-col overflow-hidden rounded-3xl border border-garis bg-white hover:border-biru-utama/40"
    >
      <div className="relative h-[150px] shrink-0 overflow-hidden">
        <Image
          src={getProgramPhotoUrl(program)}
          alt={`Foto progres ${cleanDisplayName(program.title)}`}
          fill
          sizes="(min-width: 1024px) 282px, 100vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>
      <span className={cn("absolute top-[13px] left-[13px] rounded-full bg-white px-3 py-1.5 text-xs font-semibold tabular-nums", tone)}>
        {statusLabel}
      </span>
      <div className="flex flex-col items-start gap-2.5 px-5 pt-[18px] pb-[22px]">
        <span className={cn("text-xs font-semibold", tone)}>{program.category}</span>
        <h3 className="font-serif text-[17px] font-bold text-biru-tua">{cleanDisplayName(program.title)}</h3>
        <p className="text-[13px] tabular-nums text-teks-redup">{formatRupiahShort(program.budgetAllocated)} anggaran</p>
        <ProgressRow label="Dana cair" value={program.disbursementPct} tone="utama" {...ROW_STYLE} />
        <ProgressRow label={gap.actualBarLabel} value={gap.actualPct} tone={isVerified ? "utama" : "bata"} {...ROW_STYLE} />
      </div>
    </Link>
  );
}
