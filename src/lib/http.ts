import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { getSessionUser, hasRole } from "@/lib/auth";
import { checkRateLimit, getClientIp, type RateLimitBucket } from "@/lib/rate-limit";
import type { ApiErrorResponse, SessionUser, UserRole } from "@/types";

const MAX_JSON_BYTES = 1024 * 1024;
const SAFE_ENTITY_ID_PATTERN = /^[a-z0-9_-]{1,80}$/i;

export function isSafeEntityId(id: string): boolean {
  return SAFE_ENTITY_ID_PATTERN.test(id);
}

export function jsonOk<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, { status });
}

export function jsonError(
  error: string,
  status = 400,
  details?: string[]
): NextResponse<ApiErrorResponse> {
  return NextResponse.json(details ? { error, details } : { error }, { status });
}

export function assertSameOrigin(request: Request): NextResponse<ApiErrorResponse> | null {
  const fetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
  if (fetchSite === "cross-site") {
    return jsonError("Permintaan lintas situs ditolak.", 403);
  }

  const sourceHeader = request.headers.get("origin") ?? request.headers.get("referer");
  if (!sourceHeader) return null;

  let sourceHost: string;
  try {
    sourceHost = new URL(sourceHeader).host.toLowerCase();
  } catch {
    return jsonError("Header Origin tidak valid.", 403);
  }

  const allowedHosts = new Set<string>();
  const hostHeader = request.headers.get("host")?.toLowerCase();
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim().toLowerCase();
  if (hostHeader) allowedHosts.add(hostHeader);
  if (forwardedHost) allowedHosts.add(forwardedHost);

  if (process.env.NEXT_PUBLIC_APP_URL) {
    try {
      allowedHosts.add(new URL(process.env.NEXT_PUBLIC_APP_URL).host.toLowerCase());
    } catch {
      // Abaikan URL konfigurasi yang belum valid.
    }
  }

  if (
    process.env.NODE_ENV !== "production" &&
    (sourceHost.startsWith("localhost:") ||
      sourceHost.startsWith("127.0.0.1:") ||
      sourceHost === "localhost" ||
      sourceHost === "127.0.0.1")
  ) {
    return null;
  }

  if (allowedHosts.has(sourceHost)) return null;
  return jsonError("Permintaan lintas origin ditolak.", 403);
}

export function enforceRateLimit(
  request: Request,
  bucket: RateLimitBucket,
  customKey?: string
): NextResponse<ApiErrorResponse> | null {
  const key = customKey ?? getClientIp(request);
  const verdict = checkRateLimit(key, bucket);
  if (verdict.allowed) return null;

  return NextResponse.json(
    {
      error: "Terlalu banyak permintaan dalam waktu singkat. Coba lagi sebentar lagi.",
    },
    {
      status: 429,
      headers: { "Retry-After": String(verdict.retryAfterSec) },
    }
  );
}

export function guardMutationRequest(
  request: Request,
  bucket: RateLimitBucket = "writeMutation"
): NextResponse<ApiErrorResponse> | null {
  const originError = assertSameOrigin(request);
  if (originError) return originError;
  return enforceRateLimit(request, bucket);
}

export async function parseJsonBody<T>(
  request: Request,
  schema: ZodType<T>
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse<ApiErrorResponse> }> {
  const contentLength = Number(request.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_JSON_BYTES) {
    return {
      ok: false,
      response: jsonError("Ukuran payload JSON melebihi batas maksimal 1 MB.", 413),
    };
  }

  let raw: unknown;
  try {
    const text = await request.text();
    if (Buffer.byteLength(text, "utf8") > MAX_JSON_BYTES) {
      return {
        ok: false,
        response: jsonError("Ukuran payload JSON melebihi batas maksimal 1 MB.", 413),
      };
    }
    raw = JSON.parse(text);
  } catch {
    return { ok: false, response: jsonError("Payload JSON tidak valid.", 400) };
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => {
      const path = issue.path.length > 0 ? `${issue.path.join(".")}: ` : "";
      return `${path}${issue.message}`;
    });
    return {
      ok: false,
      response: jsonError("Validasi data gagal.", 400, details),
    };
  }

  return { ok: true, data: parsed.data };
}

export async function requireSession(
  allowedRoles?: UserRole[]
): Promise<
  { ok: true; user: SessionUser } | { ok: false; response: NextResponse<ApiErrorResponse> }
> {
  const user = await getSessionUser();
  if (!user) {
    return {
      ok: false,
      response: jsonError("Silakan masuk atau pilih peran demo terlebih dahulu.", 401),
    };
  }

  if (allowedRoles && !hasRole(user, allowedRoles)) {
    return {
      ok: false,
      response: jsonError("Peran akun tidak memiliki izin untuk aksi ini.", 403),
    };
  }

  return { ok: true, user };
}
