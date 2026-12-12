import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

const ALLOWED_MIME_TO_EXT = {
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/png": "png",
} as const;

type AllowedMime = keyof typeof ALLOWED_MIME_TO_EXT;

const EXT_TO_MIME: Record<string, AllowedMime> = {
  jpg: "image/jpeg",
  webp: "image/webp",
  png: "image/png",
};

const SAFE_FILENAME_PATTERN = /^[0-9a-f-]{36}\.(jpg|webp|png)$/i;

export function getUploadDir(): string {
  const configured = process.env.UPLOAD_DIR || "./storage/uploads";
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), configured);
}

export function computeSha256(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

export function detectImageMimeFromBytes(buffer: Buffer): AllowedMime | null {
  if (buffer.length < 12) return null;

  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (isJpeg) return "image/jpeg";

  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  if (isPng) return "image/png";

  const isWebp =
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP";
  if (isWebp) return "image/webp";

  return null;
}

export function validateImageUpload(
  buffer: Buffer,
  declaredMime: string
): { ok: true; mime: AllowedMime; ext: string } | { ok: false; error: string } {
  if (buffer.length === 0) {
    return { ok: false, error: "File gambar kosong." };
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "Ukuran foto melebihi batas maksimal 3 MB." };
  }
  if (!(declaredMime in ALLOWED_MIME_TO_EXT)) {
    return { ok: false, error: "Format foto harus JPG, PNG, atau WebP." };
  }

  const sniffedMime = detectImageMimeFromBytes(buffer);
  if (!sniffedMime || sniffedMime !== declaredMime) {
    return { ok: false, error: "Isi file tidak sesuai dengan format gambar yang diizinkan." };
  }

  return {
    ok: true,
    mime: sniffedMime,
    ext: ALLOWED_MIME_TO_EXT[sniffedMime],
  };
}

export function isSafeUploadFilename(filename: string): boolean {
  return SAFE_FILENAME_PATTERN.test(filename);
}

export function getMimeFromFilename(filename: string): AllowedMime | null {
  const ext = path.extname(filename).slice(1).toLowerCase();
  return EXT_TO_MIME[ext] ?? null;
}

export async function saveUploadedImage(
  buffer: Buffer,
  ext: string
): Promise<{ filename: string; photoUrl: string }> {
  const uploadDir = getUploadDir();
  await mkdir(uploadDir, { recursive: true });
  const filename = `${randomUUID()}.${ext}`;
  const fullPath = path.join(/*turbopackIgnore: true*/ uploadDir, filename);
  await writeFile(fullPath, buffer);
  return {
    filename,
    photoUrl: `/api/uploads/${filename}`,
  };
}

export async function readUploadedImage(filename: string): Promise<Buffer | null> {
  if (!isSafeUploadFilename(filename)) return null;
  const fullPath = path.join(/*turbopackIgnore: true*/ getUploadDir(), filename);
  try {
    return await readFile(fullPath);
  } catch {
    return null;
  }
}
