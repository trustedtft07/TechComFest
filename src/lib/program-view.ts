import type { ProgramDetailDto, ProgramSummaryDto } from "@/types";

export interface ProgramGap {
  actualPct: number;
  expectedPct: number;
  actualLabel: string;
  actualBarLabel: string;
  expectedLabel: string;
  gapPoints: number;
}

export function getProgramGap(program: ProgramSummaryDto): ProgramGap {
  const isAid = program.programType === "aid";
  const actualPct = Math.round(
    isAid
      ? (program.aidSummary?.confirmedPct ?? 0)
      : program.officialProgressPct,
  );
  const expectedPct = Math.round(isAid ? 100 : program.disbursementPct);

  return {
    actualPct,
    expectedPct,
    actualLabel: isAid ? "Diterima" : "Fisik",
    actualBarLabel: isAid ? "Diterima" : "Bukti fisik",
    expectedLabel: isAid ? "Seharusnya" : "Dana cair",
    gapPoints: Math.max(0, expectedPct - actualPct),
  };
}

const PLACEHOLDER_PHOTO = {
  infrastructure: "/placeholders/infra-progress.svg",
  aid: "/placeholders/aid-package.svg",
} as const;

export function getProgramPhotoUrl(
  program: Pick<ProgramSummaryDto, "programType">,
  detail?: ProgramDetailDto | null,
): string {
  return (
    detail?.officialUpdates[0]?.photoUrl ??
    PLACEHOLDER_PHOTO[program.programType]
  );
}

const MS_PER_DAY = 86_400_000;

export function daysSince(iso: string, now: Date = new Date()): number {
  return Math.floor((now.getTime() - new Date(iso).getTime()) / MS_PER_DAY);
}

export function getScheduleStatus(
  endDateIso: string,
  progressPct: number,
  now: Date = new Date(),
): { overdue: boolean; note: string } {
  const daysLeft = Math.ceil(
    (new Date(endDateIso).getTime() - now.getTime()) / MS_PER_DAY,
  );
  if (daysLeft >= 0)
    return {
      overdue: false,
      note: daysLeft === 0 ? "Berakhir hari ini" : `${daysLeft} hari lagi`,
    };
  return progressPct >= 100
    ? { overdue: false, note: "Selesai" }
    : { overdue: true, note: "Sudah lewat tenggat" };
}

export const TERMIN_COUNT = 3;

export function countPaidTermin({
  budgetDisbursed,
  budgetAllocated,
}: ProgramDetailDto): number {
  if (budgetAllocated <= 0) return 0;
  const paid = Math.floor(
    (budgetDisbursed / budgetAllocated) * TERMIN_COUNT + 0.01,
  );
  return Math.min(TERMIN_COUNT, paid);
}
