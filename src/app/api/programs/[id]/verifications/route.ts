import { prisma } from "@/lib/db";
import { checkProjectRadius } from "@/lib/geo";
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
import { citizenVerificationSchema } from "@/lib/validators";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const blocked = guardMutationRequest(request);
  if (blocked) return blocked;

  const auth = await requireSession(["citizen"]);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!isSafeEntityId(id)) {
    return jsonError("ID program tidak valid.", 400);
  }
  const [program, reporter] = await Promise.all([
    prisma.program.findUnique({ where: { id } }),
    prisma.user.findUnique({ where: { id: auth.user.id }, select: { id: true } }),
  ]);
  if (!reporter) {
    return jsonError("Sesi akun tidak lagi valid. Silakan masuk ulang.", 401);
  }
  if (!program) {
    return jsonError("Program tidak ditemukan.", 404);
  }

  const parsed = await parseJsonBody(request, citizenVerificationSchema);
  if (!parsed.ok) return parsed.response;

  const data = parsed.data;
  if (process.env.DEMO_MODE === "false" && data.isSimulatedLocation) {
    return jsonError("Titik uji lokasi hanya tersedia saat mode demo aktif.", 400);
  }
  if (await isDuplicatePhotoHash(data.photoHash)) {
    return jsonError(
      "Foto bukti ini terdeteksi duplikat dari laporan sebelumnya. Unggah foto kondisi terbaru.",
      409
    );
  }

  const { distanceMeters, isWithinRadius } = checkProjectRadius(
    program.latitude,
    program.longitude,
    data.latitude,
    data.longitude,
    program.radiusMeters
  );

  const verification = await prisma.citizenVerification.create({
    data: {
      programId: id,
      userId: auth.user.id,
      conditionStatus: data.conditionStatus,
      comment: data.comment,
      photoUrl: data.photoUrl,
      photoHash: data.photoHash,
      latitude: data.latitude,
      longitude: data.longitude,
      distanceMeters,
      isWithinRadius,
      isSimulatedLocation: data.isSimulatedLocation,
    },
  });

  const evaluation = await recomputeProgramRealityGap(id);

  return jsonOk(
    {
      verification: {
        id: verification.id,
        conditionStatus: verification.conditionStatus,
        comment: verification.comment,
        photoUrl: verification.photoUrl,
        latitude: verification.latitude,
        longitude: verification.longitude,
        distanceMeters: verification.distanceMeters,
        isWithinRadius: verification.isWithinRadius,
        isSimulatedLocation: verification.isSimulatedLocation,
        reporterName: "Warga setempat (anonim)",
        createdAt: verification.createdAt.toISOString(),
      },
      evaluation,
    },
    201
  );
}
