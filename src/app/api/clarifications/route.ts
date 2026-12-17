import type { AuditorDecision, Prisma } from "@prisma/client";
import { canManageAgencyProgram } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  guardMutationRequest,
  jsonError,
  jsonOk,
  parseJsonBody,
  requireSession,
} from "@/lib/http";
import { mapClarification } from "@/lib/program-service";
import { clarificationSubmitSchema } from "@/lib/validators";
import type { ClarificationQueueItemDto } from "@/types";

const VALID_DECISIONS = new Set<AuditorDecision>([
  "pending",
  "accepted",
  "revision_required",
  "escalated",
]);

export async function GET(request: Request) {
  const auth = await requireSession(["agency_admin", "auditor"]);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const decisionParam = searchParams.get("decision");

  const where: Prisma.ClarificationWhereInput = {};
  if (decisionParam && VALID_DECISIONS.has(decisionParam as AuditorDecision)) {
    where.auditorDecision = decisionParam as AuditorDecision;
  }
  if (auth.user.role === "agency_admin") {
    if (!auth.user.agencyId) {
      return jsonError("Akun Admin OPD belum terhubung ke instansi.", 403);
    }
    where.agencyId = auth.user.agencyId;
  }

  const rows = await prisma.clarification.findMany({
    where,
    include: {
      submittedBy: { select: { name: true } },
      reviewedBy: { select: { name: true } },
      program: {
        select: {
          id: true,
          code: true,
          title: true,
          realityGapScore: true,
          verificationStatus: true,
        },
      },
      agency: { select: { id: true, name: true } },
    },
    orderBy: [{ createdAt: "desc" }],
  });

  const clarifications: ClarificationQueueItemDto[] = rows.map((row) => ({
    ...mapClarification(row),
    program: row.program,
    agency: row.agency,
  }));

  return jsonOk({ clarifications });
}

export async function POST(request: Request) {
  const blocked = guardMutationRequest(request);
  if (blocked) return blocked;

  const auth = await requireSession(["agency_admin", "auditor"]);
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, clarificationSubmitSchema);
  if (!parsed.ok) return parsed.response;

  const data = parsed.data;
  const program = await prisma.program.findUnique({ where: { id: data.programId } });
  if (!program) {
    return jsonError("Program tidak ditemukan.", 404);
  }

  if (!canManageAgencyProgram(auth.user, program.agencyId)) {
    return jsonError(
      "Admin OPD hanya dapat mengajukan klarifikasi untuk program instansinya.",
      403
    );
  }

  const submitter = await prisma.user.findUnique({
    where: { id: auth.user.id },
    select: { id: true },
  });
  if (!submitter) {
    return jsonError("Sesi akun tidak lagi valid. Silakan masuk ulang.", 401);
  }

  const clarification = await prisma.clarification.create({
    data: {
      programId: program.id,
      agencyId: program.agencyId,
      submittedById: auth.user.id,
      responseNote: data.responseNote,
      evidencePhotoUrl: data.evidencePhotoUrl ?? null,
    },
    include: {
      submittedBy: { select: { name: true } },
    },
  });

  return jsonOk({ clarification: mapClarification(clarification) }, 201);
}
