import type { ApiErrorResponse } from "@/types";

export class ApiRequestError extends Error {
  readonly status: number;
  readonly details: string[];

  constructor(status: number, message: string, details: string[] = []) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.details = details;
  }
}

export interface UploadedPhotoResult {
  photoUrl: string;
  photoHash: string;
  sizeBytes: number;
}

export async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...init,
    headers,
  });

  const payload = (await response.json().catch(() => null)) as
    | (T & Partial<ApiErrorResponse>)
    | ApiErrorResponse
    | null;

  if (!response.ok) {
    const errPayload = payload as ApiErrorResponse | null;
    const message =
      errPayload?.error || `Permintaan gagal dengan status HTTP ${response.status}.`;
    const details = Array.isArray(errPayload?.details) ? errPayload.details : [];
    const combinedMessage = details.length > 0 ? `${message} (${details[0]})` : message;
    throw new ApiRequestError(response.status, combinedMessage, details);
  }

  return payload as T;
}

export async function uploadEvidenceFile(file: File): Promise<UploadedPhotoResult> {
  const formData = new FormData();
  formData.append("file", file);
  return apiRequest<UploadedPhotoResult>("/api/uploads", {
    method: "POST",
    body: formData,
  });
}
