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

function pickCategoryPhoto(
  programType: ProgramSummaryDto["programType"],
  category?: string,
  title?: string,
): string {
  const text = `${category ?? ""} ${title ?? ""}`.toLowerCase();
  if (programType === "aid") {
    if (/tani|pertanian|benih|bibit|pupuk|sprayer|ternak|alsintan/.test(text)) {
      return "/demo-photos/bantuan-pertanian.jpg";
    }
    return "/demo-photos/bantuan-pangan.jpg";
  }
  if (/jembatan/.test(text)) return "/demo-photos/jembatan-progres.jpg";
  if (/irigasi|drainase|saluran|embung|air bersih|bendung/.test(text)) {
    return "/demo-photos/irigasi-progres.jpg";
  }
  if (/puskesmas|kesehatan|posyandu|klinik|rsud/.test(text)) {
    return "/demo-photos/puskesmas-progres.jpg";
  }
  if (/sekolah|sdn|smp|kelas|pendidikan|madrasah|paud/.test(text)) {
    return "/demo-photos/sekolah-progres.jpg";
  }
  return "/demo-photos/jalan-progres.jpg";
}

export function resolveProgramPhoto(
  url: string | null | undefined,
  context?: {
    programType?: ProgramSummaryDto["programType"];
    category?: string;
    title?: string;
  },
): string {
  const programType = context?.programType ?? "infrastructure";
  if (!url || url === "/placeholders/infra-progress.svg") {
    return pickCategoryPhoto(programType, context?.category, context?.title);
  }
  if (url === "/placeholders/infra-stalled.svg") {
    return "/demo-photos/jalan-mangkrak.jpg";
  }
  if (url === "/placeholders/infra-decay.svg") {
    return "/demo-photos/jalan-rusak.jpg";
  }
  if (url === "/placeholders/aid-package.svg") {
    return pickCategoryPhoto("aid", context?.category, context?.title);
  }
  return url;
}

export function getProgramPhotoUrl(
  program: Pick<ProgramSummaryDto, "programType"> &
    Partial<Pick<ProgramSummaryDto, "latestPhotoUrl" | "category" | "title">>,
  detail?: ProgramDetailDto | null,
): string {
  const rawUrl = detail?.officialUpdates[0]?.photoUrl ?? program.latestPhotoUrl;
  return resolveProgramPhoto(rawUrl, program);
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
