import { NextResponse } from "next/server";
import { jsonError } from "@/lib/http";
import {
  getMimeFromFilename,
  isSafeUploadFilename,
  readUploadedImage,
} from "@/lib/uploads";

interface RouteContext {
  params: Promise<{ filename: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { filename } = await context.params;

  if (!isSafeUploadFilename(filename)) {
    return jsonError("Nama berkas tidak valid.", 400);
  }

  const mime = getMimeFromFilename(filename);
  if (!mime) {
    return jsonError("Format berkas tidak didukung.", 400);
  }

  const data = await readUploadedImage(filename);
  if (!data) {
    return jsonError("Foto tidak ditemukan.", 404);
  }

  return new NextResponse(new Uint8Array(data), {
    status: 200,
    headers: {
      "Content-Type": mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
