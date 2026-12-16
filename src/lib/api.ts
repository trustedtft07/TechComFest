import {
  getAgencyScorecard,
  getProgramDetailById,
  listProgramsWithOverview,
} from "@/lib/program-service";
import type { ApiErrorResponse } from "@/types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}

function resolveProxyOrigin(): string | null {
  const proxy = process.env.DEV_API_PROXY_URL?.replace(/\/$/, "");
  return proxy && process.env.NODE_ENV !== "production" ? proxy : null;
}

export async function fetchApi<T>(path: string): Promise<T> {
  const proxyOrigin = resolveProxyOrigin();

  if (!proxyOrigin) {
    const parsed = new URL(path, "http://127.0.0.1");
    if (parsed.pathname === "/api/programs") {
      return (await listProgramsWithOverview(parsed.searchParams)) as T;
    }
    if (parsed.pathname === "/api/scorecard") {
      return { scorecard: await getAgencyScorecard() } as T;
    }
    const programMatch = parsed.pathname.match(/^\/api\/programs\/([^/]+)$/);
    if (programMatch) {
      const program = await getProgramDetailById(decodeURIComponent(programMatch[1]));
      if (!program) throw new ApiError("Program tidak ditemukan.", 404);
      return { program } as T;
    }
  }

  const origin = proxyOrigin ?? `http://127.0.0.1:${process.env.PORT ?? 3000}`;
  const response = await fetch(`${origin}${path}`, { cache: "no-store" });
  if (response.ok) return response.json() as Promise<T>;

  const body = (await response.json().catch(() => null)) as ApiErrorResponse | null;
  throw new ApiError(body?.error ?? `Permintaan ke ${path} gagal (${response.status}).`, response.status);
}
