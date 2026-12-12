import { randomBytes } from "node:crypto";
import { canManageAgencyProgram } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  guardMutationRequest,
  jsonError,
  jsonOk,
  parseJsonBody,
  requireSession,
} from "@/lib/http";
import { recomputeProgramRealityGap } from "@/lib/program-service";
import { aidBatchCreateSchema } from "@/lib/validators";

// Hindari karakter ambigu (0/O, 1/I/L) agar mudah dibaca dan diketik warga di lapangan.
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function generateRandomToken(length: number): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

export async function POST(request: Request) {
  const blocked = guardMutationRequest(request);
  if (blocked) return blocked;

  const auth = await requireSession(["agency_admin", "auditor"]);
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, aidBatchCreateSchema);
  if (!parsed.ok) return parsed.response;

  const data = parsed.data;
  const program = await prisma.program.findUnique({ where: { id: data.programId } });
  if (!program) {
    return jsonError("Program bantuan tidak ditemukan.", 404);
  }
  if (program.programType !== "aid") {
    return jsonError("Batch kode klaim QR hanya berlaku untuk program tipe bantuan.", 400);
  }
  if (!canManageAgencyProgram(auth.user, program.agencyId)) {
    return jsonError("Admin OPD hanya dapat membuat batch untuk program instansinya.", 403);
  }

  const existingCount = await prisma.aidDistribution.count({
    where: { programId: data.programId },
  });

  const batchPrefix = program.code.replace(/[^A-Z0-9]/gi, "").slice(-4).toUpperCase();
  const records = Array.from({ length: data.count }, (_, idx) => {
    const seq = existingCount + idx + 1;
    return {
      programId: data.programId,
      claimCode: `SKD-${batchPrefix}-${generateRandomToken(6)}`,
      regionSubarea: data.regionSubarea,
      recipientMasked: `Penerima #${String(seq).padStart(3, "0")} (${data.regionSubarea})`,
      expectedPackageSpec: data.expectedPackageSpec,
    };
  });

  await prisma.aidDistribution.createMany({ data: records });
  const evaluation = await recomputeProgramRealityGap(data.programId);

  return jsonOk(
    {
      createdCount: records.length,
      distributions: records,
      evaluation,
    },
    201
  );
}
