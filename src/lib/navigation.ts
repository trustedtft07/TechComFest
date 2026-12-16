import type { UserRole } from "@/types";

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

export const PANEL_ITEMS = [
  { href: "/opd", label: "Panel OPD" },
  { href: "/auditor", label: "Panel Auditor" },
] as const;

export const ROLE_HOME: Record<UserRole, string> = {
  citizen: "/",
  agency_admin: "/opd",
  auditor: "/auditor",
};

export function sanitizeNextPath(next: string | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  return next;
}
