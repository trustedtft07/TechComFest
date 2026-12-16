import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { guardMutationRequest, jsonError, jsonOk } from "@/lib/http";
import { isDuplicatePhotoHash } from "@/lib/program-service";
import {
  computeSha256,
  MAX_UPLOAD_BYTES,
  saveUploadedImage,
  validateImageUpload,
} from "@/lib/uploads";
import { CLAIM_CODE_PATTERN } from "@/lib/validators";

const MAX_MULTIPART_BYTES = MAX_UPLOAD_BYTES + 256 * 1024;
const SHA256_HEX_PATTERN = /^[a-f0-9]{64}$/;

export async function POST(request: Request) {
  const blocked = guardMutationRequest(request, "upload");
  if (blocked) return blocked;

  const contentLength = Number(request.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_MULTIPART_BYTES) {
    return jsonError("Ukuran unggahan melebihi batas maksimal 3 MB.", 413);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError("Request harus berupa multipart/form-data dengan field file.", 400);
  }

  // Wajib login atau membawa kode klaim bantuan valid yang belum terpakai agar disk tidak bisa di-spam anonim.
  const user = await getSessionUser();
  if (!user) {
    const rawClaimCode = formData.get("claimCode");
    const claimCode =
      typeof rawClaimCode === "string" ? rawClaimCode.trim().toUpperCase() : "";

    if (!claimCode) {
      return jsonError(
        "Silakan masuk terlebih dahulu atau sertakan kode klaim bantuan yang valid.",
        401
      );
    }
    if (!CLAIM_CODE_PATTERN.test(claimCode)) {
      return jsonError("Format kode klaim bantuan tidak valid.", 400);
    }

    const unclaimed = await prisma.aidDistribution.findFirst({
      where: { claimCode, claimStatus: "unclaimed" },
      select: { id: true },
    });
    if (!unclaimed) {
      return jsonError("Kode klaim bantuan tidak valid atau sudah digunakan.", 403);
    }
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return jsonError("File foto tidak ditemukan pada field 'file'.", 400);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return jsonError("Ukuran foto melebihi batas maksimal 3 MB.", 413);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const validation = validateImageUpload(buffer, file.type);
  if (!validation.ok) {
    return jsonError(validation.error, 400);
  }

  const rawOriginalHash = formData.get("originalPhotoHash");
  let originalPhotoHash: string | null = null;
  if (typeof rawOriginalHash === "string" && rawOriginalHash.trim().length > 0) {
    const normalized = rawOriginalHash.trim().toLowerCase();
    if (!SHA256_HEX_PATTERN.test(normalized)) {
      return jsonError("Format hash foto bukti tidak valid.", 400);
    }
    originalPhotoHash = normalized;
  }

  const bufferHash = computeSha256(buffer);
  const duplicateBuffer = await isDuplicatePhotoHash(bufferHash);
  const duplicateOriginal =
    originalPhotoHash && originalPhotoHash !== bufferHash
      ? await isDuplicatePhotoHash(originalPhotoHash)
      : false;
  if (duplicateBuffer || duplicateOriginal) {
    return jsonError(
      "Foto bukti ini sudah pernah dipakai pada laporan lain. Ambil foto baru di lokasi.",
      409
    );
  }

  const photoHash = originalPhotoHash ?? bufferHash;
  const saved = await saveUploadedImage(buffer, validation.ext);
  return jsonOk(
    {
      photoUrl: saved.photoUrl,
      photoHash,
      sizeBytes: buffer.length,
    },
    201
  );
}
