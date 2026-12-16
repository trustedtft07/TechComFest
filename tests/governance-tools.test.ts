import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { detectImportFormat, parseProgramImportContent } from "@/lib/csv-import";
import { formatDate } from "@/lib/format";
import {
  buildClaimUrl,
  generateClaimCode,
  renderQrCardsFromDistributions,
  serializeQrBatchToCsv,
} from "@/lib/qr-batch";

const SAMPLE_CSV_PATH = path.resolve(
  __dirname,
  "../public/samples/program-impor-demo.csv",
);

const BASE_VALID_ROW = {
  code: "OK-2026-01",
  agencyName: "Dinas Uji [Simulasi]",
  title: "Perbaikan Jembatan Desa [Simulasi]",
  programType: "infrastructure",
  category: "Jalan & Jembatan",
  targetSpec: "Jembatan bentang 12 meter",
  targetVolume: 12,
  unitLabel: "meter",
  unitCostBenchmark: 10_000_000,
  budgetAllocated: 120_000_000,
  budgetDisbursed: 60_000_000,
  officialProgressPct: 50,
  contractorOrDistributor: "CV Uji [Simulasi]",
  regionName: "Desa Uji",
  latitude: -7.05,
  longitude: 110.43,
  startDate: "2026-11-01",
  endDate: "2026-12-30",
} as const;

describe("csv-import parser & Reality Gap pre-scan", () => {
  it("memvalidasi contoh CSV demo dan mendeteksi aturan Reality Gap sebelum impor", () => {
    const csvText = fs.readFileSync(SAMPLE_CSV_PATH, "utf8");
    const result = parseProgramImportContent(
      csvText,
      detectImportFormat("program-impor-demo.csv", csvText),
      new Date("2026-12-12T12:00:00Z"),
    );

    expect(result.fatalError).toBeNull();
    expect(result.rows).toHaveLength(3);
    expect(result.validRows).toHaveLength(3);
    expect(result.invalidCount).toBe(0);
    expect(result.flaggedCount).toBeGreaterThanOrEqual(2);

    const drainaseRow = result.rows.find((row) => row.rawCode === "INF-2026-101");
    expect(drainaseRow?.gapPreview?.alerts.map((a) => a.ruleCode)).toContain(
      "BUDGET_PHYSICAL_GAP",
    );
    expect(drainaseRow?.gapPreview?.alerts.map((a) => a.ruleCode)).toContain(
      "SCHEDULE_OVERRUN",
    );

    const mebelRow = result.rows.find((row) => row.rawCode === "INF-2026-102");
    expect(mebelRow?.gapPreview?.alerts.map((a) => a.ruleCode)).toContain(
      "UNIT_COST_OUTLIER",
    );
  });

  it("menerima format JSON array maupun wrapper { rows } dan { programs }", () => {
    const fromRows = parseProgramImportContent(
      JSON.stringify({ rows: [BASE_VALID_ROW] }),
      "json",
      new Date("2026-12-12T12:00:00Z"),
    );
    expect(fromRows.fatalError).toBeNull();
    expect(fromRows.validRows).toHaveLength(1);
    expect(fromRows.invalidCount).toBe(0);

    const fromPrograms = parseProgramImportContent(
      JSON.stringify({ programs: [BASE_VALID_ROW] }),
      "json",
      new Date("2026-12-12T12:00:00Z"),
    );
    expect(fromPrograms.fatalError).toBeNull();
    expect(fromPrograms.validRows).toHaveLength(1);
  });

  it("menolak tanggal terbalik, dana cair melebihi pagu, dan formula injection saat impor", () => {
    const payload = JSON.stringify({
      rows: [
        { ...BASE_VALID_ROW, code: "BAD-DATE", startDate: "2026-12-20", endDate: "2026-12-01" },
        { ...BASE_VALID_ROW, code: "BAD-BUDGET", budgetAllocated: 100_000_000, budgetDisbursed: 150_000_000 },
        { ...BASE_VALID_ROW, code: "BAD-FORMULA", title: "=CMD|' /C calc'!A0" },
        { ...BASE_VALID_ROW, code: "BAD-PLUS", contractorOrDistributor: "+SUM(1,2)" },
      ],
    });

    const result = parseProgramImportContent(payload, "json", new Date("2026-12-12T12:00:00Z"));
    expect(result.fatalError).toBeNull();
    expect(result.validRows).toHaveLength(0);
    expect(result.invalidCount).toBe(4);
    expect(result.rows[0]?.errors[0]).toContain("Tanggal selesai");
    expect(result.rows[1]?.errors[0]).toContain("Dana cair");
    expect(result.rows[2]?.errors[0]).toContain("formula");
    expect(result.rows[3]?.errors[0]).toContain("formula");
  });

  it("mengembalikan fatalError yang jelas saat berkas kosong", () => {
    const result = parseProgramImportContent("   ", "csv");
    expect(result.fatalError).toBeTruthy();
    expect(result.rows).toHaveLength(0);
  });
});

describe("qr-batch claim code, CSV export hardening, and date formatter", () => {
  it("membuat kode klaim tanpa karakter ambigu 0/O/1/I/L", () => {
    for (let index = 0; index < 20; index += 1) {
      const code = generateClaimCode("AID-2026-004", index);
      const parts = code.split("-");
      expect(parts).toHaveLength(3);
      expect(code).not.toMatch(/[0O1IL]/);
      expect(parts[2]).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}$/);
    }
  });

  it("merender kartu QR ke URL /klaim dan menetralkan formula injection saat ekspor CSV", async () => {
    const cards = await renderQrCardsFromDistributions(
      [
        {
          claimCode: "SKD-222-ABCD",
          regionSubarea: "-RT 01 Desa Uji",
          recipientMasked: "=Penerima #001",
          expectedPackageSpec: "+Beras 10 kg dan @Minyak 2 L",
        },
      ],
      "https://saksidana.local/",
    );

    expect(cards).toHaveLength(1);
    expect(cards[0]?.qrUrl.startsWith("data:image/png;base64,")).toBe(true);
    expect(cards[0]?.claimUrl).toBe(buildClaimUrl("https://saksidana.local", "SKD-222-ABCD"));

    const csv = serializeQrBatchToCsv(cards);
    expect(csv).toContain("claimCode,regionSubarea,recipientMasked,expectedPackageSpec,claimUrl");
    expect(csv).toContain("'-RT 01 Desa Uji");
    expect(csv).toContain("'=Penerima #001");
    expect(csv).toContain("'+Beras 10 kg");
  });

  it("mengembalikan string asli jika formatDate menerima tanggal tidak valid", () => {
    expect(formatDate("bukan-tanggal")).toBe("bukan-tanggal");
    expect(formatDate("2026-12-12T12:00:00Z")).toContain("2026");
  });
});
