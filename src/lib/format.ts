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

const RUPIAH_UNITS = [
  { divisor: 1e12, unit: "triliun", short: "T" },
  { divisor: 1e9, unit: "miliar", short: "M" },
  { divisor: 1e6, unit: "juta", short: "jt" },
] as const;

export function splitRupiahCompact(value: number): { amount: string; unit: string; short: string } {
  const match = RUPIAH_UNITS.find(({ divisor }) => value >= divisor);
  if (!match) return { amount: Math.round(value).toLocaleString("id-ID"), unit: "", short: "" };
  return {
    amount: (value / match.divisor).toLocaleString("id-ID", { maximumFractionDigits: 1 }),
    unit: match.unit,
    short: match.short,
  };
}

export function formatRupiahShort(value: number): string {
  const { amount, short } = splitRupiahCompact(value);
  return `Rp ${amount}${short ? ` ${short}` : ""}`;
}

export const VERIFICATION_STATUS_SHORT_LABELS: Record<VerificationStatus, string> = {
  verified: "Sesuai target",
  needs_review: "Perlu diperiksa",
  anomaly: "Anomali wujud",
};

export function formatDate(iso: string, month: "short" | "long" = "short"): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month,
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}

export function formatCoordinates(latitude: number, longitude: number): string {
  const options = { minimumFractionDigits: 4, maximumFractionDigits: 4 };
  return `${latitude.toLocaleString("id-ID", options)}, ${longitude.toLocaleString("id-ID", options)}`;
}

export function currentPeriodLabel(now: Date = new Date()): string {
  return now.toLocaleDateString("id-ID", {
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}

export function cleanDisplayName(text: string): string {
  return text.replace(/\s*[\[(]Simulasi[\])]\s*/gi, " ").replace(/\s{2,}/g, " ").trim();
}

export function formatAlertExplanation(text: string, overdueDays?: number): string {
  let formatted = text.replace(/(\d+)\.(\d+)(\s*(?:%|poin))/g, "$1,$2$3");
  if (typeof overdueDays === "number" && overdueDays > 0) {
    formatted = formatted.replace(
      /Jadwal selesai terlewati \d+ hari/,
      `Jadwal selesai terlewati ${overdueDays} hari`,
    );
  }
  return formatted;
}
