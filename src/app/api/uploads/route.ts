import { jsonError, jsonOk } from "@/lib/http";
import { isDuplicatePhotoHash } from "@/lib/program-service";
import {
  computeSha256,
  saveUploadedImage,
  validateImageUpload,
} from "@/lib/uploads";

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError("Request harus berupa multipart/form-data dengan field file.", 400);
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return jsonError("File foto tidak ditemukan pada field 'file'.", 400);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const validation = validateImageUpload(buffer, file.type);
  if (!validation.ok) {
    return jsonError(validation.error, 400);
  }

  const photoHash = computeSha256(buffer);
  if (await isDuplicatePhotoHash(photoHash)) {
    return jsonError(
      "Foto bukti ini sudah pernah dipakai pada laporan lain. Ambil foto baru di lokasi.",
      409
    );
  }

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
