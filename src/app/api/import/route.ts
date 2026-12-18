import Papa from "papaparse";
import type { z } from "zod";
import { prisma } from "@/lib/db";
import { cleanDisplayName } from "@/lib/format";
import {
  guardMutationRequest,
  jsonError,
  jsonOk,
  parseJsonBody,
  requireSession,
} from "@/lib/http";
import {
  calculateDisbursementPct,
  mapProgramToSummary,
  PROGRAM_SUMMARY_INCLUDE,
  recomputeProgramRealityGap,
} from "@/lib/program-service";
import { csvImportRowSchema, importPayloadSchema } from "@/lib/validators";

type ValidImportRow = z.infer<typeof csvImportRowSchema>;

function parseCsvRows(csvText: string): { ok: true; rows: ValidImportRow[] } | { ok: false; details: string[] } {
  const parsedCsv = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim(),
  });

  if (parsedCsv.errors.length > 0 && parsedCsv.data.length === 0) {
    return {
      ok: false,
      details: parsedCsv.errors.map((e) => `Baris ${e.row ?? 0}: ${e.message}`),
    };
  }
  if (parsedCsv.data.length > 100) {
    return {
      ok: false,
      details: ["Maksimal 100 baris program per sekali impor CSV."],
    };
  }

  const validRows: ValidImportRow[] = [];
  const errors: string[] = [];

  parsedCsv.data.forEach((rawRow, index) => {
    const result = csvImportRowSchema.safeParse(rawRow);
    if (!result.success) {
      const msg = result.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ");
      errors.push(`Baris ${index + 2}: ${msg}`);
      return;
    }
    validRows.push(result.data);
  });

  if (errors.length > 0) return { ok: false, details: errors };
  if (validRows.length === 0) return { ok: false, details: ["Tidak ada baris program valid di CSV."] };
  return { ok: true, rows: validRows };
}

export async function POST(request: Request) {
  const blocked = guardMutationRequest(request);
  if (blocked) return blocked;

  const auth = await requireSession(["auditor"]);
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, importPayloadSchema);
  if (!parsed.ok) return parsed.response;

  let rows: ValidImportRow[];
  if ("csv" in parsed.data) {
    const csvResult = parseCsvRows(parsed.data.csv);
    if (!csvResult.ok) {
      return jsonError("Validasi baris CSV gagal.", 400, csvResult.details);
    }
    rows = csvResult.rows;
  } else {
    rows = parsed.data.rows;
  }

  const validatedRows: Array<{ row: ValidImportRow; startDate: Date; endDate: Date }> = [];
  const rowErrors: string[] = [];

  for (const row of rows) {
    const startDate = new Date(row.startDate);
    const endDate = new Date(row.endDate);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      rowErrors.push(`${row.code}: format tanggal mulai atau selesai tidak valid.`);
      continue;
    }
    if (endDate < startDate) {
      rowErrors.push(`${row.code}: tanggal selesai tidak boleh lebih awal dari tanggal mulai.`);
      continue;
    }
    if (row.budgetDisbursed > row.budgetAllocated) {
      rowErrors.push(`${row.code}: dana cair tidak boleh melebihi pagu anggaran.`);
      continue;
    }
    validatedRows.push({ row, startDate, endDate });
  }

  if (rowErrors.length > 0) {
    return jsonError("Validasi data impor gagal.", 400, rowErrors);
  }

  let importedCount = 0;
  let updatedCount = 0;
  const affectedIds: string[] = [];

  const existingAgencies = await prisma.agency.findMany({
    select: { id: true, name: true },
  });
  const agencyByNormalizedName = new Map(
    existingAgencies.map((item) => [
      cleanDisplayName(item.name).toLowerCase(),
      item.id,
    ]),
  );

  for (const { row, startDate, endDate } of validatedRows) {
    const cleanAgencyName = cleanDisplayName(row.agencyName);
    const normalizedAgencyKey = cleanAgencyName.toLowerCase();
    let agencyId = agencyByNormalizedName.get(normalizedAgencyKey);
    if (!agencyId) {
      const createdAgency = await prisma.agency.create({
        data: {
          name: cleanAgencyName,
          region: row.agencyRegion,
          agencyType: "OPD Impor",
        },
      });
      agencyId = createdAgency.id;
      agencyByNormalizedName.set(normalizedAgencyKey, agencyId);
    }

    const existing = await prisma.program.findUnique({
      where: { code: row.code },
      select: { id: true },
    });

    const payload = {
      agencyId,
      title: cleanDisplayName(row.title),
      programType: row.programType,
      category: row.category,
      description: row.description,
      targetSpec: row.targetSpec,
      targetVolume: row.targetVolume,
      unitLabel: row.unitLabel,
      unitCostBenchmark: row.unitCostBenchmark,
      budgetAllocated: row.budgetAllocated,
      budgetDisbursed: row.budgetDisbursed,
      disbursementPct: calculateDisbursementPct(row.budgetAllocated, row.budgetDisbursed),
      officialProgressPct: row.officialProgressPct,
      contractorOrDistributor: cleanDisplayName(row.contractorOrDistributor),
      regionName: row.regionName,
      latitude: row.latitude,
      longitude: row.longitude,
      startDate,
      endDate,
      handoverDate: row.officialProgressPct >= 100 ? endDate : null,
      isSimulated: true,
    };

    if (existing) {
      await prisma.program.update({ where: { id: existing.id }, data: payload });
      updatedCount += 1;
      affectedIds.push(existing.id);
    } else {
      const created = await prisma.program.create({
        data: { code: row.code, ...payload },
      });
      importedCount += 1;
      affectedIds.push(created.id);
    }
  }

  for (const id of affectedIds) {
    await recomputeProgramRealityGap(id);
  }

  const scannedPrograms = await prisma.program.findMany({
    where: { id: { in: affectedIds } },
    include: PROGRAM_SUMMARY_INCLUDE,
    orderBy: { realityGapScore: "desc" },
  });

  return jsonOk(
    {
      importedCount,
      updatedCount,
      programs: scannedPrograms.map(mapProgramToSummary),
    },
    201
  );
}
