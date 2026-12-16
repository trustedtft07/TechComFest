import Papa from "papaparse";
import type { z } from "zod";
import { evaluateRealityGap, type RealityGapEvaluation } from "@/lib/reality-gap";
import { csvImportRowSchema } from "@/lib/validators";

export type CsvImportRowInput = z.infer<typeof csvImportRowSchema>;

export interface CsvPreviewRow {
  rowNumber: number;
  rawCode: string;
  rawTitle: string;
  isValid: boolean;
  data: CsvImportRowInput | null;
  errors: string[];
  disbursementPct: number | null;
  gapPreview: RealityGapEvaluation | null;
}

export interface CsvImportParseResult {
  format: "csv" | "json";
  rows: CsvPreviewRow[];
  validRows: CsvImportRowInput[];
  invalidCount: number;
  flaggedCount: number;
  fatalError: string | null;
}

const FIELD_LABELS: Record<string, string> = {
  code: "Kode program",
  agencyName: "Nama instansi",
  agencyRegion: "Wilayah instansi",
  title: "Judul program",
  programType: "Jenis program",
  category: "Kategori",
  description: "Deskripsi",
  targetSpec: "Spesifikasi target",
  targetVolume: "Volume target",
  unitLabel: "Satuan",
  unitCostBenchmark: "Patokan biaya satuan",
  budgetAllocated: "Pagu anggaran",
  budgetDisbursed: "Dana cair",
  officialProgressPct: "Progres fisik",
  contractorOrDistributor: "Pelaksana",
  regionName: "Wilayah",
  latitude: "Lintang",
  longitude: "Bujur",
  startDate: "Tanggal mulai",
  endDate: "Tanggal selesai",
};

function emptyResult(format: "csv" | "json", fatalError: string): CsvImportParseResult {
  return {
    format,
    rows: [],
    validRows: [],
    invalidCount: 0,
    flaggedCount: 0,
    fatalError,
  };
}

function parseValidDate(raw: string): Date | null {
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function invalidPreviewRow(
  rowNumber: number,
  rawCode: string,
  rawTitle: string,
  errors: string[],
): CsvPreviewRow {
  return {
    rowNumber,
    rawCode: rawCode || "-",
    rawTitle: rawTitle || "Tanpa judul",
    isValid: false,
    data: null,
    errors,
    disbursementPct: null,
    gapPreview: null,
  };
}

function validateRawRows(
  rawRows: unknown[],
  format: "csv" | "json",
  now: Date,
): CsvImportParseResult {
  if (rawRows.length === 0) {
    return emptyResult(format, "Berkas tidak memiliki baris data untuk diproses.");
  }

  const rows: CsvPreviewRow[] = [];
  const validRows: CsvImportRowInput[] = [];
  let invalidCount = 0;
  let flaggedCount = 0;

  rawRows.forEach((entry, index) => {
    const rowNumber = index + 1;
    const record =
      entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
    const rawCode = typeof record.code === "string" ? record.code.trim() : "-";
    const rawTitle = typeof record.title === "string" ? record.title.trim() : "Tanpa judul";

    const parsed = csvImportRowSchema.safeParse(record);
    if (!parsed.success) {
      invalidCount += 1;
      const errors = parsed.error.issues.map((issue) => {
        const key = String(issue.path[0] ?? "");
        const label = FIELD_LABELS[key] ?? (key || "Baris");
        return `${label}: ${issue.message}`;
      });
      rows.push(invalidPreviewRow(rowNumber, rawCode, rawTitle, errors));
      return;
    }

    const data = parsed.data;
    const startDate = parseValidDate(data.startDate);
    const endDate = parseValidDate(data.endDate);
    const domainErrors: string[] = [];

    if (!startDate || !endDate) {
      domainErrors.push("Format tanggal mulai atau selesai tidak valid (gunakan YYYY-MM-DD).");
    } else if (endDate < startDate) {
      domainErrors.push("Tanggal selesai tidak boleh lebih awal dari tanggal mulai.");
    }

    if (data.budgetDisbursed > data.budgetAllocated) {
      domainErrors.push("Dana cair tidak boleh melebihi pagu anggaran.");
    }

    if (domainErrors.length > 0 || !startDate || !endDate) {
      invalidCount += 1;
      rows.push(invalidPreviewRow(rowNumber, data.code, data.title, domainErrors));
      return;
    }

    const gapPreview = evaluateRealityGap({
      programType: data.programType,
      targetVolume: data.targetVolume,
      unitLabel: data.unitLabel,
      unitCostBenchmark: data.unitCostBenchmark,
      budgetAllocated: data.budgetAllocated,
      budgetDisbursed: data.budgetDisbursed,
      officialProgressPct: data.officialProgressPct,
      startDate,
      endDate,
      handoverDate: data.officialProgressPct >= 100 ? endDate : null,
      officialUpdates: [{ createdAt: startDate }],
      citizenVerifications: [],
      aidDistributions: [],
      now,
    });

    if (gapPreview.status !== "verified") {
      flaggedCount += 1;
    }

    const disbursementPct =
      data.budgetAllocated > 0 ? (data.budgetDisbursed / data.budgetAllocated) * 100 : 0;

    validRows.push(data);
    rows.push({
      rowNumber,
      rawCode: data.code,
      rawTitle: data.title,
      isValid: true,
      data,
      errors: [],
      disbursementPct,
      gapPreview,
    });
  });

  return {
    format,
    rows,
    validRows,
    invalidCount,
    flaggedCount,
    fatalError: null,
  };
}

function extractJsonArray(parsedJson: unknown): unknown[] | null {
  if (Array.isArray(parsedJson)) return parsedJson;
  if (!parsedJson || typeof parsedJson !== "object") return null;

  const container = parsedJson as { rows?: unknown; programs?: unknown };
  if (Array.isArray(container.rows)) return container.rows;
  if (Array.isArray(container.programs)) return container.programs;
  return null;
}

export function detectImportFormat(fileName: string, rawText: string): "csv" | "json" {
  if (fileName.toLowerCase().endsWith(".json")) return "json";
  const trimmed = rawText.trimStart();
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) return "json";
  return "csv";
}

export function parseProgramImportContent(
  rawText: string,
  format: "csv" | "json",
  now: Date = new Date(),
): CsvImportParseResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return emptyResult(
      format,
      "Isi berkas kosong. Pilih berkas CSV atau JSON yang berisi daftar program.",
    );
  }

  if (format === "json") {
    try {
      const parsedJson = JSON.parse(trimmed) as unknown;
      const candidateArray = extractJsonArray(parsedJson);
      if (!candidateArray) {
        return emptyResult(
          "json",
          "Format JSON harus berupa array program atau objek dengan properti rows atau programs.",
        );
      }
      return validateRawRows(candidateArray, "json", now);
    } catch {
      return emptyResult(
        "json",
        "Struktur JSON tidak valid. Periksa tanda kutip dan koma pada berkas.",
      );
    }
  }

  const parsedCsv = Papa.parse<Record<string, unknown>>(trimmed, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim(),
  });

  if (parsedCsv.errors.length > 0 && parsedCsv.data.length === 0) {
    return emptyResult(
      "csv",
      `Gagal membaca berkas CSV: ${parsedCsv.errors[0]?.message ?? "format kolom tidak dikenali."}`,
    );
  }

  return validateRawRows(parsedCsv.data, "csv", now);
}
