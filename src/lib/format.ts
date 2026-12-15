import type { VerificationStatus } from "@/types";

export function formatRupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString("id-ID")}`;
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function formatDateId(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export const VERIFICATION_STATUS_LABELS: Record<VerificationStatus, string> = {
  verified: "Selaras / Terbukti Nyata",
  needs_review: "Perlu Cek Lapangan",
  anomaly: "Anomali Wujud - Wajib Klarifikasi",
};
