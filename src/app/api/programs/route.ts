import type { Prisma, ProgramType, VerificationStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  guardMutationRequest,
  jsonError,
  jsonOk,
  parseJsonBody,
  requireSession,
} from "@/lib/http";
import {
  buildImpactOverview,
  calculateDisbursementPct,
  mapProgramToDetail,
  mapProgramToSummary,
  PROGRAM_DETAIL_INCLUDE,
  PROGRAM_SUMMARY_INCLUDE,
  recomputeProgramRealityGap,
} from "@/lib/program-service";
import { createProgramSchema } from "@/lib/validators";

const VALID_PROGRAM_TYPES = new Set<ProgramType>(["infrastructure", "aid"]);
const VALID_STATUSES = new Set<VerificationStatus>([
  "verified",
  "needs_review",
  "anomaly",
]);

function resolveOrderBy(sort: string | null): Prisma.ProgramOrderByWithRelationInput[] {
  if (sort === "budget_desc") return [{ budgetAllocated: "desc" }, { createdAt: "desc" }];
  if (sort === "recent") return [{ createdAt: "desc" }];
  return [{ realityGapScore: "desc" }, { createdAt: "desc" }];
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const typeParam = searchParams.get("type");
  const statusParam = searchParams.get("status");
  const category = searchParams.get("category")?.trim().slice(0, 80);
  const agencyId = searchParams.get("agencyId")?.trim().slice(0, 80);
  const region = searchParams.get("region")?.trim().slice(0, 100);
  const search = searchParams.get("search")?.trim().slice(0, 100);
  const sort = searchParams.get("sort");

  const where: Prisma.ProgramWhereInput = {};

  if (typeParam && VALID_PROGRAM_TYPES.has(typeParam as ProgramType)) {
    where.programType = typeParam as ProgramType;
  }
  if (statusParam && VALID_STATUSES.has(statusParam as VerificationStatus)) {
    where.verificationStatus = statusParam as VerificationStatus;
  }
  if (category) where.category = { equals: category, mode: "insensitive" };
  if (agencyId) where.agencyId = agencyId;
  if (region) where.regionName = { contains: region, mode: "insensitive" };
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { code: { contains: search, mode: "insensitive" } },
      { regionName: { contains: search, mode: "insensitive" } },
      { contractorOrDistributor: { contains: search, mode: "insensitive" } },
    ];
  }

  const rows = await prisma.program.findMany({
    where,
    include: PROGRAM_SUMMARY_INCLUDE,
    orderBy: resolveOrderBy(sort),
  });

  const overview = buildImpactOverview(
    rows.map((row) => ({
      programType: row.programType,
      budgetAllocated: row.budgetAllocated,
      budgetDisbursed: row.budgetDisbursed,
      verificationStatus: row.verificationStatus,
      clarificationCount: row._count.clarifications,
    }))
  );

  return jsonOk({
    overview,
    programs: rows.map(mapProgramToSummary),
  });
}

export async function POST(request: Request) {
  const blocked = guardMutationRequest(request);
  if (blocked) return blocked;

  const auth = await requireSession(["agency_admin", "auditor"]);
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, createProgramSchema);
  if (!parsed.ok) return parsed.response;

  const data = parsed.data;
  const startDate = new Date(data.startDate);
  const endDate = new Date(data.endDate);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return jsonError("Format tanggal mulai atau selesai tidak valid.", 400);
  }
  if (endDate < startDate) {
    return jsonError("Tanggal selesai tidak boleh lebih awal dari tanggal mulai.", 400);
  }
  if (data.budgetDisbursed > data.budgetAllocated) {
    return jsonError("Dana cair tidak boleh melebihi pagu anggaran.", 400);
  }

  if (auth.user.role === "agency_admin" && !auth.user.agencyId) {
    return jsonError("Akun Admin OPD belum terhubung ke instansi.", 403);
  }

  const agencyId =
    auth.user.role === "agency_admin" && auth.user.agencyId
      ? auth.user.agencyId
      : data.agencyId;

  const agencyExists = await prisma.agency.findUnique({
    where: { id: agencyId },
    select: { id: true },
  });
  if (!agencyExists) {
    return jsonError("Instansi tidak ditemukan.", 404);
  }

  const existingCode = await prisma.program.findUnique({
    where: { code: data.code },
    select: { id: true },
  });
  if (existingCode) {
    return jsonError(`Kode program ${data.code} sudah terdaftar.`, 409);
  }

  const created = await prisma.program.create({
    data: {
      code: data.code,
      agencyId,
      title: data.title,
      programType: data.programType,
      category: data.category,
      description: data.description,
      targetSpec: data.targetSpec,
      targetVolume: data.targetVolume,
      unitLabel: data.unitLabel,
      unitCostBenchmark: data.unitCostBenchmark,
      budgetAllocated: data.budgetAllocated,
      budgetDisbursed: data.budgetDisbursed,
      disbursementPct: calculateDisbursementPct(data.budgetAllocated, data.budgetDisbursed),
      officialProgressPct: data.officialProgressPct,
      contractorOrDistributor: data.contractorOrDistributor,
      regionName: data.regionName,
      latitude: data.latitude,
      longitude: data.longitude,
      radiusMeters: data.radiusMeters,
      startDate,
      endDate,
      handoverDate: data.officialProgressPct >= 100 ? new Date() : null,
      isSimulated: data.isSimulated,
    },
  });

  await recomputeProgramRealityGap(created.id);

  const fullProgram = await prisma.program.findUnique({
    where: { id: created.id },
    include: PROGRAM_DETAIL_INCLUDE,
  });
  if (!fullProgram) {
    return jsonError("Gagal memuat program yang baru dibuat.", 500);
  }

  return jsonOk({ program: mapProgramToDetail(fullProgram) }, 201);
}
