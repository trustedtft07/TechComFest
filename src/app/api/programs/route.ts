import { prisma } from "@/lib/db";
import {
  guardMutationRequest,
  jsonError,
  jsonOk,
  parseJsonBody,
  requireSession,
} from "@/lib/http";
import {
  calculateDisbursementPct,
  listProgramsWithOverview,
  mapProgramToDetail,
  PROGRAM_DETAIL_INCLUDE,
  recomputeProgramRealityGap,
} from "@/lib/program-service";
import { createProgramSchema } from "@/lib/validators";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  return jsonOk(await listProgramsWithOverview(searchParams));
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
