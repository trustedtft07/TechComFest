import type { SessionUser, UserRole } from "@/types";

export const NAV_ITEMS = [
  { href: "/", label: "Beranda" },
  { href: "/jelajah", label: "Jelajah & Peta" },
  { href: "/klaim", label: "Klaim Bantuan" },
  { href: "/scorecard", label: "Rapor Instansi" },
] as const;

export const DRAWER_ITEMS = [
  ...NAV_ITEMS,
  { href: "/dokumen", label: "Dokumen Program" },
  { href: "/panduan", label: "Panduan" },
] as const;

const PANEL_ITEMS = [
  { href: "/opd", label: "Panel OPD" },
  { href: "/auditor", label: "Panel Auditor" },
] as const;

export const FOOTER_EXTRA_ITEMS = [
  { href: "/dokumen", label: "Dokumen Program" },
  { href: "/panduan", label: "Panduan" },
  ...PANEL_ITEMS,
] as const;

export const ROLE_LABELS: Record<UserRole, string> = {
  citizen: "Warga",
  agency_admin: "Admin OPD",
  auditor: "Auditor",
};

export const ROLE_PANEL_LINK: Partial<
  Record<UserRole, { href: string; label: string }>
> = {
  agency_admin: { href: "/opd", label: "Panel OPD" },
  auditor: { href: "/auditor", label: "Panel Auditor" },
};

export const ROLE_HOME: Record<UserRole, string> = {
  citizen: "/",
  agency_admin: "/opd",
  auditor: "/auditor",
};

export function canActAsCitizen(user: SessionUser | null | undefined): boolean {
  return !user || user.role === "citizen";
}

export function sanitizeNextPath(next: string | undefined): string | null {
  if (!next) return null;
  const trimmed = next.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return null;
  }
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return null;

  try {
    const parsed = new URL(trimmed, "https://saksidana.local");
    if (parsed.origin !== "https://saksidana.local") return null;
    if (parsed.pathname.startsWith("/api/auth/google")) return null;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}
