import type { VerificationStatus } from "@/types";

export function formatRupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString("id-ID")}`;
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export const VERIFICATION_STATUS_LABELS: Record<VerificationStatus, string> = {
  verified: "Selaras / Terbukti Nyata",
  needs_review: "Perlu Cek Lapangan",
  anomaly: "Anomali Wujud - Wajib Klarifikasi",
};
