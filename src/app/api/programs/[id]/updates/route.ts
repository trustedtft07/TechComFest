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
  isDuplicatePhotoHash,
  recomputeProgramRealityGap,
} from "@/lib/program-service";
import { officialUpdateSchema } from "@/lib/validators";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const blocked = guardMutationRequest(request);
  if (blocked) return blocked;

  const auth = await requireSession(["agency_admin", "auditor"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isSafeEntityId(id)) {
    return jsonError("ID program tidak valid.", 400);
  }
  const [program, actor] = await Promise.all([
    prisma.program.findUnique({ where: { id } }),
    prisma.user.findUnique({ where: { id: auth.user.id }, select: { id: true } }),
  ]);
  if (!actor) {
    return jsonError("Sesi akun tidak lagi valid. Silakan masuk ulang.", 401);
  }
  if (!program) {
    return jsonError("Program tidak ditemukan.", 404);
  }

  if (!canManageAgencyProgram(auth.user, program.agencyId)) {
    return jsonError("Admin OPD hanya dapat memperbarui program milik instansinya.", 403);
  }

  const parsed = await parseJsonBody(request, officialUpdateSchema);
  if (!parsed.ok) return parsed.response;

  const data = parsed.data;
  if (await isDuplicatePhotoHash(data.photoHash)) {
    return jsonError(
      "Foto bukti ini sudah pernah diunggah sebelumnya. Gunakan dokumentasi lapangan terbaru.",
      409
    );
  }

  const update = await prisma.officialUpdate.create({
    data: {
      programId: id,
      milestoneStage: data.milestoneStage,
      reportedProgressPct: data.reportedProgressPct,
      note: data.note,
      photoUrl: data.photoUrl,
      photoHash: data.photoHash,
      latitude: data.latitude,
      longitude: data.longitude,
      createdById: auth.user.id,
    },
    include: {
      createdBy: { select: { name: true } },
    },
  });

  const nextProgress = Math.max(program.officialProgressPct, data.reportedProgressPct);
  const reachedComplete =
    data.milestoneStage === "stage_100" || data.reportedProgressPct >= 100;

  await prisma.program.update({
    where: { id },
    data: {
      officialProgressPct: nextProgress,
      handoverDate:
        reachedComplete && !program.handoverDate ? new Date() : program.handoverDate,
    },
  });

  const evaluation = await recomputeProgramRealityGap(id);

  return jsonOk(
    {
      update: {
        id: update.id,
        milestoneStage: update.milestoneStage,
        reportedProgressPct: update.reportedProgressPct,
        note: update.note,
        photoUrl: update.photoUrl,
        latitude: update.latitude,
        longitude: update.longitude,
        createdByName: update.createdBy.name,
        createdAt: update.createdAt.toISOString(),
      },
      evaluation,
    },
    201
  );
}
