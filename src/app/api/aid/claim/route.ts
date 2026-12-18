import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  enforceRateLimit,
  guardMutationRequest,
  jsonError,
  jsonOk,
  parseJsonBody,
} from "@/lib/http";
import {
  isDuplicatePhotoHash,
  recomputeProgramRealityGap,
} from "@/lib/program-service";
import { aidClaimSchema, CLAIM_CODE_PATTERN } from "@/lib/validators";

export async function GET(request: Request) {
  const blocked = enforceRateLimit(request, "aidLookup");
  if (blocked) return blocked;

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim().toUpperCase();

  if (!code) {
    const sampleUnclaimed = await prisma.aidDistribution.findMany({
      where: { claimStatus: "unclaimed" },
      select: {
        claimCode: true,
        regionSubarea: true,
        expectedPackageSpec: true,
        program: { select: { id: true, title: true } },
      },
      orderBy: { claimCode: "asc" },
      take: 5,
    });
    return jsonOk({ sampleClaimCodes: sampleUnclaimed });
  }

  if (!CLAIM_CODE_PATTERN.test(code)) {
    return jsonError("Format kode klaim tidak valid.", 400);
  }

  const distribution = await prisma.aidDistribution.findUnique({
    where: { claimCode: code },
    include: {
      program: {
        select: {
          id: true,
          code: true,
          title: true,
          regionName: true,
          verificationStatus: true,
          realityGapScore: true,
        },
      },
    },
  });

  if (!distribution) {
    return jsonError("Kode klaim tidak ditemukan.", 404);
  }

  return jsonOk({
    distribution: {
      id: distribution.id,
      claimCode: distribution.claimCode,
      regionSubarea: distribution.regionSubarea,
      recipientMasked: distribution.recipientMasked,
      expectedPackageSpec: distribution.expectedPackageSpec,
      claimStatus: distribution.claimStatus,
      qualityNote: distribution.qualityNote,
      proofPhotoUrl: distribution.proofPhotoUrl,
      claimedByRole: distribution.claimedByRole,
      claimedAt: distribution.claimedAt ? distribution.claimedAt.toISOString() : null,
      program: distribution.program,
    },
  });
}

export async function POST(request: Request) {
  const blocked = guardMutationRequest(request, "aidClaim");
  if (blocked) return blocked;

  const session = await getSessionUser();
  if (session && session.role !== "citizen") {
    return jsonError(
      "Konfirmasi penerimaan bantuan hanya dapat dikirim oleh penerima atau warga.",
      403
    );
  }

  const parsed = await parseJsonBody(request, aidClaimSchema);
  if (!parsed.ok) return parsed.response;

  const data = parsed.data;
  const normalizedCode = data.claimCode.toUpperCase();

  const existing = await prisma.aidDistribution.findUnique({
    where: { claimCode: normalizedCode },
  });
  if (!existing) {
    return jsonError(`Kode klaim ${normalizedCode} tidak ditemukan.`, 404);
  }
  if (existing.claimStatus !== "unclaimed") {
    return jsonError("Kode klaim ini sudah pernah dikonfirmasi sebelumnya.", 409);
  }
  if (await isDuplicatePhotoHash(data.proofPhotoHash)) {
    return jsonError(
      "Foto bukti penerimaan ini terdeteksi duplikat dari klaim lain.",
      409
    );
  }

  // Update kondisional atomik mencegah race condition double-claim pada kode QR yang sama.
  const atomicUpdate = await prisma.aidDistribution.updateMany({
    where: { id: existing.id, claimStatus: "unclaimed" },
    data: {
      claimStatus: data.claimStatus,
      qualityNote: data.qualityNote ?? null,
      proofPhotoUrl: data.proofPhotoUrl ?? null,
      proofPhotoHash: data.proofPhotoHash ?? null,
      claimedByRole: data.claimedByRole,
      claimedAt: new Date(),
    },
  });
  if (atomicUpdate.count === 0) {
    return jsonError("Kode klaim ini sudah pernah dikonfirmasi sebelumnya.", 409);
  }

  const updated = await prisma.aidDistribution.findUnique({
    where: { id: existing.id },
  });
  if (!updated) {
    return jsonError("Gagal memuat status klaim terbaru.", 500);
  }

  const evaluation = await recomputeProgramRealityGap(existing.programId);

  return jsonOk({
    distribution: {
      id: updated.id,
      claimCode: updated.claimCode,
      regionSubarea: updated.regionSubarea,
      recipientMasked: updated.recipientMasked,
      expectedPackageSpec: updated.expectedPackageSpec,
      claimStatus: updated.claimStatus,
      qualityNote: updated.qualityNote,
      proofPhotoUrl: updated.proofPhotoUrl,
      claimedByRole: updated.claimedByRole,
      claimedAt: updated.claimedAt ? updated.claimedAt.toISOString() : null,
    },
    evaluation,
  });
}
