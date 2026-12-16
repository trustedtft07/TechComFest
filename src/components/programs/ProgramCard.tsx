import Image from "next/image";
import Link from "next/link";
import { ProgressRow } from "@/components/programs/ProgressRow";
import { cn } from "@/lib/cn";
import { formatRupiahShort } from "@/lib/format";
import { getProgramGap } from "@/lib/program-view";
import type { ProgramSummaryDto } from "@/types";

const ROW_STYLE = {
  textClass: "text-[13px]",
  labelWidthClass: "w-[66px]",
  barClass: "w-28 shrink-0",
};

type ProgramCardProps = {
  program: ProgramSummaryDto;
  photoUrl: string;
  radiusClass?: string;
};

export function ProgramCard({
  program,
  photoUrl,
  radiusClass = "rounded-3xl",
}: ProgramCardProps) {
  const gap = getProgramGap(program);
  const isVerified = program.verificationStatus === "verified";
  const physicalTone = isVerified ? "utama" : "bata";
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
      className={cn(
        "flex flex-col overflow-hidden border border-garis bg-white lift",
        radiusClass,
      )}
    >
      <div className="relative h-[340px] shrink-0">
        <Image
          src={photoUrl}
          alt={`Foto progres ${program.title}`}
          fill
          sizes="(min-width: 1024px) 320px, 80vw"
          className="object-cover"
        />
      </div>
      <div className="flex flex-col gap-3 p-5">
        <h3 className="text-xl leading-[1.25] font-bold text-teks">
          {program.title}
        </h3>
        <div className="flex items-start justify-between gap-2 text-sm leading-[1.4]">
          <span className="tabular-nums text-teks-redup">
            {formatRupiahShort(program.budgetAllocated)} anggaran
          </span>
          <span
            className={cn(
              "font-bold tabular-nums",
              isVerified ? "text-biru-utama" : "text-bata",
            )}
          >
            {statusLabel}
          </span>
        </div>
        <hr className="border-garis" />
        <ProgressRow
          label="Dana cair"
          value={program.disbursementPct}
          tone="utama"
          {...ROW_STYLE}
        />
        <ProgressRow
          label={gap.actualBarLabel}
          value={gap.actualPct}
          tone={physicalTone}
          {...ROW_STYLE}
        />
      </div>
    </Link>
  );
}
