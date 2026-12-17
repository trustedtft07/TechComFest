import { canManageAgencyProgram } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  guardMutationRequest,
  isSafeEntityId,
  jsonError,
  jsonOk,
  parseJsonBody,
  requireSession,
} from "@/lib/http";
import {
  calculateDisbursementPct,
  getProgramDetailById,
  mapProgramToDetail,
  PROGRAM_DETAIL_INCLUDE,
  recomputeProgramRealityGap,
} from "@/lib/program-service";
import { updateProgramSchema } from "@/lib/validators";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  if (!isSafeEntityId(id)) {
    return jsonError("ID program tidak valid.", 400);
  }
  const program = await getProgramDetailById(id);

  if (!program) {
    return jsonError("Program tidak ditemukan.", 404);
  }

  return jsonOk({ program });
}

export async function PATCH(request: Request, context: RouteContext) {
  const blocked = guardMutationRequest(request);
  if (blocked) return blocked;

  const auth = await requireSession(["agency_admin", "auditor"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isSafeEntityId(id)) {
    return jsonError("ID program tidak valid.", 400);
  }
  const existing = await prisma.program.findUnique({ where: { id } });
  if (!existing) {
    return jsonError("Program tidak ditemukan.", 404);
  }

  if (!canManageAgencyProgram(auth.user, existing.agencyId)) {
    return jsonError("Admin OPD hanya dapat mengubah program milik instansinya.", 403);
  }

  const parsed = await parseJsonBody(request, updateProgramSchema);
  if (!parsed.ok) return parsed.response;

  const data = parsed.data;
  const nextDisbursed = data.budgetDisbursed ?? existing.budgetDisbursed;
  if (nextDisbursed > existing.budgetAllocated) {
    return jsonError("Dana cair tidak boleh melebihi pagu anggaran.", 400);
  }

  let nextHandover = existing.handoverDate;
  if (data.handoverDate === null) {
    nextHandover = null;
  } else if (typeof data.handoverDate === "string") {
    const parsedDate = new Date(data.handoverDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return jsonError("Format tanggal serah terima tidak valid.", 400);
    }
    nextHandover = parsedDate;
  } else if (
    data.officialProgressPct !== undefined &&
    data.officialProgressPct >= 100 &&
    !existing.handoverDate
  ) {
    nextHandover = new Date();
  }

  await prisma.program.update({
    where: { id },
    data: {
      title: data.title ?? existing.title,
      description: data.description ?? existing.description,
      budgetDisbursed: nextDisbursed,
      disbursementPct: calculateDisbursementPct(existing.budgetAllocated, nextDisbursed),
      officialProgressPct: data.officialProgressPct ?? existing.officialProgressPct,
      handoverDate: nextHandover,
    },
  });

  await recomputeProgramRealityGap(id);

  const updated = await prisma.program.findUnique({
    where: { id },
    include: PROGRAM_DETAIL_INCLUDE,
  });
  if (!updated) {
    return jsonError("Gagal memuat data program terbaru.", 500);
  }

  return jsonOk({ program: mapProgramToDetail(updated) });
}
