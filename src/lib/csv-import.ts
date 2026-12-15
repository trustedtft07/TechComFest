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
  actualUnitCost: number | null;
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

function validateRawRows(
  rawRows: unknown[],
  format: "csv" | "json",
  now: Date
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
      rows.push({
        rowNumber,
        rawCode: rawCode || "-",
        rawTitle: rawTitle || "Tanpa judul",
        isValid: false,
        data: null,
        errors: parsed.error.issues.map((issue) => {
          const field = issue.path.join(".") || "baris";
          return `${field}: ${issue.message}`;
        }),
        disbursementPct: null,
        actualUnitCost: null,
        gapPreview: null,
      });
      return;
    }

    const startDate = parseValidDate(parsed.data.startDate);
    const endDate = parseValidDate(parsed.data.endDate);
    if (!startDate || !endDate) {
      invalidCount += 1;
      rows.push({
        rowNumber,
        rawCode: parsed.data.code,
        rawTitle: parsed.data.title,
        isValid: false,
        data: null,
        errors: ["Format tanggal startDate atau endDate tidak valid (gunakan YYYY-MM-DD)."],
        disbursementPct: null,
        actualUnitCost: null,
        gapPreview: null,
      });
      return;
    }

    const gapPreview = evaluateRealityGap({
      programType: parsed.data.programType,
      targetVolume: parsed.data.targetVolume,
      unitLabel: parsed.data.unitLabel,
      unitCostBenchmark: parsed.data.unitCostBenchmark,
      budgetAllocated: parsed.data.budgetAllocated,
      budgetDisbursed: parsed.data.budgetDisbursed,
      officialProgressPct: parsed.data.officialProgressPct,
      startDate,
      endDate,
      handoverDate: null,
      officialUpdates: [{ createdAt: startDate }],
      citizenVerifications: [],
      aidDistributions: [],
      now,
    });

    if (gapPreview.status !== "verified") {
      flaggedCount += 1;
    }

    const disbursementPct =
      parsed.data.budgetAllocated > 0
        ? (parsed.data.budgetDisbursed / parsed.data.budgetAllocated) * 100
        : 0;
    const actualUnitCost =
      parsed.data.targetVolume > 0
        ? parsed.data.budgetAllocated / parsed.data.targetVolume
        : 0;

    validRows.push(parsed.data);
    rows.push({
      rowNumber,
      rawCode: parsed.data.code,
      rawTitle: parsed.data.title,
      isValid: true,
      data: parsed.data,
      errors: [],
      disbursementPct,
      actualUnitCost,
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

export function detectImportFormat(fileName: string, rawText: string): "csv" | "json" {
  if (fileName.toLowerCase().endsWith(".json")) return "json";
  const trimmed = rawText.trimStart();
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) return "json";
  return "csv";
}

export function parseProgramImportContent(
  rawText: string,
  format: "csv" | "json",
  now: Date = new Date()
): CsvImportParseResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return emptyResult(format, "Isi berkas kosong. Pilih berkas CSV atau JSON yang berisi daftar program.");
  }

  if (format === "json") {
    try {
      const parsedJson = JSON.parse(trimmed) as unknown;
      const candidateArray = Array.isArray(parsedJson)
        ? parsedJson
        : parsedJson &&
            typeof parsedJson === "object" &&
            Array.isArray((parsedJson as { programs?: unknown[] }).programs)
          ? (parsedJson as { programs: unknown[] }).programs
          : null;

      if (!candidateArray) {
        return emptyResult(
          "json",
          "Format JSON harus berupa array objek program atau objek dengan properti array programs."
        );
      }

      return validateRawRows(candidateArray, "json", now);
    } catch {
      return emptyResult("json", "Struktur JSON tidak valid. Periksa tanda kutip dan koma pada berkas.");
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
      `Gagal membaca berkas CSV: ${parsedCsv.errors[0]?.message ?? "format kolom tidak dikenali."}`
    );
  }

  return validateRawRows(parsedCsv.data, "csv", now);
}
