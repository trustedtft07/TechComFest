import { prisma } from "@/lib/db";
import {
  guardMutationRequest,
  isSafeEntityId,
  jsonError,
  jsonOk,
  parseJsonBody,
  requireSession,
} from "@/lib/http";
import { mapClarification } from "@/lib/program-service";
import { auditorDecisionSchema } from "@/lib/validators";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const blocked = guardMutationRequest(request);
  if (blocked) return blocked;

  const auth = await requireSession(["auditor"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isSafeEntityId(id)) {
    return jsonError("ID klarifikasi tidak valid.", 400);
  }

  const [existing, reviewer] = await Promise.all([
    prisma.clarification.findUnique({ where: { id } }),
    prisma.user.findUnique({ where: { id: auth.user.id }, select: { id: true } }),
  ]);
  if (!reviewer) {
    return jsonError("Sesi akun tidak lagi valid. Silakan masuk ulang.", 401);
  }
  if (!existing) {
    return jsonError("Klarifikasi tidak ditemukan.", 404);
  }

  const parsed = await parseJsonBody(request, auditorDecisionSchema);
  if (!parsed.ok) return parsed.response;

  const updated = await prisma.clarification.update({
    where: { id },
    data: {
      auditorDecision: parsed.data.auditorDecision,
      auditorNote: parsed.data.auditorNote,
      reviewedById: auth.user.id,
      reviewedAt: new Date(),
    },
    include: {
      submittedBy: { select: { name: true } },
      reviewedBy: { select: { name: true } },
    },
  });

  return jsonOk({ clarification: mapClarification(updated) });
}
