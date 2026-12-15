import type { ApiErrorResponse } from "@/types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}

function resolveApiOrigin(): string {
  const proxy = process.env.DEV_API_PROXY_URL?.replace(/\/$/, "");
  if (proxy && process.env.NODE_ENV !== "production") return proxy;
  return `http://localhost:${process.env.PORT ?? 3000}`;
}

export async function fetchApi<T>(path: string): Promise<T> {
  const response = await fetch(`${resolveApiOrigin()}${path}`, { cache: "no-store" });
  if (response.ok) return response.json() as Promise<T>;

  const body = (await response.json().catch(() => null)) as ApiErrorResponse | null;
  throw new ApiError(body?.error ?? `Permintaan ke ${path} gagal (${response.status}).`, response.status);
}
