import type { AidClaimStatus } from "@/types";

export type ItemMark = "intact" | "short" | "missing";

export type PackageItem = { name: string; standard: string };

export const ITEM_MARK_LABELS: Record<ItemMark, string> = {
  intact: "Utuh",
  short: "Kurang",
  missing: "Tidak ada",
};

const CLAIM_CODE_IN_TEXT = /[A-Z0-9]+(?:-[A-Z0-9]+)+/;
const LEADING_QTY_PATTERN =
  /^(\d+(?:[.,]\d+)?(?:\s*(?:kg|gr|g|liter|l|ml|meter|m|cm|unit|set|ekor|batang|lembar|roll|pcs|buah|paket|butir|bungkus|botol|kaleng|dus|sak|pack))?)\s+(.+)$/i;
const TRAILING_QTY_PATTERN = /^([^\d].+?)\s+(\d.*)$/;

function parseUrlSafe(text: string): URL | null {
  try {
    return new URL(text);
  } catch {
    return null;
  }
}

export function parsePackageItems(spec: string): PackageItem[] {
  return spec
    .split("+")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((trimmed) => {
      const leading = trimmed.match(LEADING_QTY_PATTERN);
      if (leading) return { name: leading[2].trim(), standard: leading[1].trim() };

      const trailing = trimmed.match(TRAILING_QTY_PATTERN);
      if (trailing) return { name: trailing[1].trim(), standard: trailing[2].trim() };

      return { name: trimmed, standard: "" };
    });
}

export function extractClaimCode(scanned: string): string {
  const text = scanned.trim();
  const parsed = parseUrlSafe(text);
  const candidate = (parsed?.searchParams.get("code") ?? text).toUpperCase();
  return candidate.match(CLAIM_CODE_IN_TEXT)?.[0] ?? candidate;
}

export function deriveClaimStatus(marks: ItemMark[]): Exclude<AidClaimStatus, "unclaimed"> {
  if (marks.every((mark) => mark === "intact")) return "received_intact";
  if (marks.every((mark) => mark === "missing")) return "not_received";
  return "received_incomplete";
}

export function describeShortfalls(items: PackageItem[], marks: ItemMark[]): string {
  return items
    .flatMap(({ name, standard }, index) => {
      const mark = marks[index];
      if (mark === "intact") return [];
      const detail = mark === "short" ? "kurang dari" : "tidak ada, seharusnya";
      return [`${name} ${detail} ${standard}`.trim()];
    })
    .join(". ");
}
