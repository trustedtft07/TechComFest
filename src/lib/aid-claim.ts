import type { AidClaimStatus } from "@/types";

export type ItemMark = "intact" | "short" | "missing";

export type PackageItem = { name: string; standard: string };

export const ITEM_MARK_LABELS: Record<ItemMark, string> = {
  intact: "Utuh",
  short: "Kurang",
  missing: "Tidak ada",
};

const CLAIM_CODE_IN_TEXT = /[A-Z0-9]+(?:-[A-Z0-9]+)+/;

export function parsePackageItems(spec: string): PackageItem[] {
  return spec.split("+").map((part) => {
    const [, name, standard] = part.trim().match(/^(.+?)\s+(\d.*)$/) ?? [];
    return name ? { name, standard } : { name: part.trim(), standard: "" };
  });
}

export function extractClaimCode(scanned: string): string {
  const text = scanned.trim();
  const candidate = (URL.canParse(text) ? new URL(text).searchParams.get("code") ?? text : text).toUpperCase();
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
