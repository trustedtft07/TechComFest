import { NextResponse } from "next/server";
import type { ZodType, ZodTypeDef } from "zod";
import { getSessionUser, hasRole } from "@/lib/auth";
import type { ApiErrorResponse, SessionUser, UserRole } from "@/types";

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

export async function parseJsonBody<T>(
  request: Request,
  schema: ZodType<T, ZodTypeDef, unknown>
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse<ApiErrorResponse> }> {
  let raw: unknown;
  try {
    raw = await request.json();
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
