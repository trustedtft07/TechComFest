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

const BUILDING_PATTERN =
  /gedung|balai|pasar|posyandu|puskesmas|kesehatan|klinik|rsud|sekolah|sdn|smp|kelas|pendidikan|madrasah|paud|jamban|gudang|perpustakaan|taman|rumah|pagar/;
const WATER_PATTERN =
  /irigasi|drainase|saluran|embung|sungai|tanggul|bendung|sumur|pamsimas|air bersih|ipal/;

function pickCategoryPhoto(
  programType: ProgramSummaryDto["programType"],
  category?: string,
  title?: string,
): string {
  const titleText = (title ?? "").toLowerCase();
  const fullText = `${category ?? ""} ${titleText}`.toLowerCase();

  if (programType === "aid") {
    if (/rtlh|bedah rumah|perumahan|material|umkm|peralatan produksi/.test(fullText)) {
      return "/demo-photos/bantuan-material.webp";
    }
    if (/tani|pertanian|benih|bibit|pupuk|sprayer|ternak|alsintan|pompa|ikan/.test(fullText)) {
      return "/demo-photos/bantuan-pertanian.webp";
    }
    return "/demo-photos/bantuan-pangan.webp";
  }

  // Match title first so road projects under category "Jalan & Jembatan" do not get bridge photos.
  if (/jembatan/.test(titleText)) return "/demo-photos/jembatan-progres.webp";
  if (/jalan|aspal|betonisasi|pelebaran|poros|pju/.test(titleText)) {
    return "/demo-photos/jalan-progres.webp";
  }
  if (/puskesmas|posyandu|klinik|rsud|rawat|medis/.test(fullText)) {
    return "/demo-photos/puskesmas-progres.webp";
  }
  if (/sekolah|sdn|smp|kelas|perpustakaan|pendidikan|madrasah|paud/.test(fullText)) {
    return "/demo-photos/sekolah-progres.webp";
  }
  if (WATER_PATTERN.test(fullText)) {
    return "/demo-photos/irigasi-progres.webp";
  }
  if (/jembatan/.test(fullText)) return "/demo-photos/jembatan-progres.webp";
  return "/demo-photos/jalan-progres.webp";
}

function pickStalledPhoto(category?: string, title?: string): string {
  const titleText = (title ?? "").toLowerCase();
  const fullText = `${category ?? ""} ${titleText}`.toLowerCase();
  if (/jalan|aspal|betonisasi|pelebaran|poros/.test(titleText)) {
    return "/demo-photos/jalan-mangkrak.webp";
  }
  if (WATER_PATTERN.test(titleText)) return "/demo-photos/irigasi-rusak.webp";
  if (BUILDING_PATTERN.test(fullText)) return "/demo-photos/gedung-mangkrak.webp";
  return "/demo-photos/jalan-mangkrak.webp";
}

function pickDecayPhoto(category?: string, title?: string): string {
  const titleText = (title ?? "").toLowerCase();
  const fullText = `${category ?? ""} ${titleText}`.toLowerCase();
  if (/jalan|aspal|betonisasi|pelebaran|poros/.test(titleText)) {
    return "/demo-photos/jalan-rusak.webp";
  }
  if (WATER_PATTERN.test(fullText)) return "/demo-photos/irigasi-rusak.webp";
  if (BUILDING_PATTERN.test(fullText)) return "/demo-photos/gedung-mangkrak.webp";
  return "/demo-photos/jalan-rusak.webp";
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
    return pickStalledPhoto(context?.category, context?.title);
  }
  if (url === "/placeholders/infra-decay.svg") {
    return pickDecayPhoto(context?.category, context?.title);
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
