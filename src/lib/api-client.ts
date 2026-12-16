import { computeFileSha256, prepareProofImage } from "@/lib/image-proof";
import type { ApiErrorResponse } from "@/types";

export type UploadedPhoto = { photoUrl: string; photoHash: string };

export async function readApiError(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as ApiErrorResponse | null;
  if (!body?.error) return `Permintaan gagal (${response.status}).`;
  return body.details?.length ? `${body.error} ${body.details.join(" ")}` : body.error;
}

export async function requestJson<T>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const response = await fetch(url, {
    ...rest,
    ...(json === undefined
      ? {}
      : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(json) }),
  });
  if (!response.ok) throw new Error(await readApiError(response));
  return response.json() as Promise<T>;
}

export async function uploadProofPhoto(file: File, caption: string, claimCode?: string): Promise<UploadedPhoto> {
  const [originalPhotoHash, prepared] = await Promise.all([
    computeFileSha256(file),
    prepareProofImage(file, caption),
  ]);
  const form = new FormData();
  form.append("file", prepared);
  if (originalPhotoHash) form.append("originalPhotoHash", originalPhotoHash);
  if (claimCode) form.append("claimCode", claimCode);
  return requestJson<UploadedPhoto>("/api/uploads", { method: "POST", body: form });
}
