import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { detectImportFormat, parseProgramImportContent } from "@/lib/csv-import";
import {
  buildClaimUrl,
  createPreviewDistributions,
  generateClaimCode,
  renderQrCardsFromDistributions,
  serializeQrBatchToCsv,
} from "@/lib/qr-batch";

const SAMPLE_CSV_PATH = path.resolve(
  __dirname,
  "../public/samples/program-impor-demo.csv"
);

describe("csv-import parser & Reality Gap pre-scan", () => {
  it("memvalidasi seluruh baris pada contoh CSV demo dan mendeteksi baris bermasalah", () => {
    const csvText = fs.readFileSync(SAMPLE_CSV_PATH, "utf8");
    const result = parseProgramImportContent(
      csvText,
      detectImportFormat("program-impor-demo.csv", csvText),
      new Date("2026-12-12T12:00:00Z")
    );

    expect(result.fatalError).toBeNull();
    expect(result.rows).toHaveLength(3);
    expect(result.validRows).toHaveLength(3);
    expect(result.invalidCount).toBe(0);
    expect(result.flaggedCount).toBeGreaterThanOrEqual(2);

    const drainaseRow = result.rows.find((row) => row.rawCode === "INF-2026-101");
    expect(drainaseRow?.gapPreview?.alerts.map((a) => a.ruleCode)).toContain(
      "BUDGET_PHYSICAL_GAP"
    );
    expect(drainaseRow?.gapPreview?.alerts.map((a) => a.ruleCode)).toContain(
      "SCHEDULE_OVERRUN"
    );

    const mebelRow = result.rows.find((row) => row.rawCode === "INF-2026-102");
    expect(mebelRow?.gapPreview?.alerts.map((a) => a.ruleCode)).toContain(
      "UNIT_COST_OUTLIER"
    );
  });

  it("menandai baris gagal validasi Zod tanpa menghentikan baris valid lain di JSON", () => {
    const jsonPayload = JSON.stringify([
      {
        code: "OK-01",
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
      },
      {
        code: "X",
        agencyName: "A",
        title: "Pendek",
        programType: "infrastructure",
        category: "Jalan",
        targetSpec: "X",
        targetVolume: -5,
        unitLabel: "m",
        unitCostBenchmark: 1000,
        budgetAllocated: 1000,
        budgetDisbursed: 0,
        officialProgressPct: 0,
        contractorOrDistributor: "CV",
        regionName: "Desa",
        latitude: 120,
        longitude: 110,
        startDate: "2026-11-01",
        endDate: "2026-12-30",
      },
    ]);

    const result = parseProgramImportContent(jsonPayload, "json", new Date("2026-12-12T12:00:00Z"));
    expect(result.fatalError).toBeNull();
    expect(result.validRows).toHaveLength(1);
    expect(result.invalidCount).toBe(1);
    expect(result.rows[1]?.errors.length).toBeGreaterThan(0);
  });

  it("mengembalikan fatalError yang jelas saat berkas kosong", () => {
    const result = parseProgramImportContent("   ", "csv");
    expect(result.fatalError).toBeTruthy();
    expect(result.rows).toHaveLength(0);
  });
});

describe("qr-batch claim code & export helpers", () => {
  it("membuat kode klaim tanpa karakter ambigu 0/O/1/I/L pada segmen acak", () => {
    for (let index = 0; index < 20; index += 1) {
      const code = generateClaimCode("AID-2026-004", index);
      const parts = code.split("-");
      expect(parts).toHaveLength(3);
      expect(parts[2]).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}$/);
    }
  });

  it("merender kartu QR data URL dan mengekspor daftar kode ke CSV", async () => {
    const distributions = createPreviewDistributions("AID-2026-004", {
      programId: "sim-prog-aid-01",
      regionSubarea: "Desa Tani Makmur RW 01",
      expectedPackageSpec: "Beras 10 kg dan benih 5 kg",
      count: 2,
    });

    const cards = await renderQrCardsFromDistributions(distributions, "https://saksidana.local");
    expect(cards).toHaveLength(2);
    expect(cards[0]?.qrDataUrl.startsWith("data:image/png;base64,")).toBe(true);
    expect(cards[0]?.claimUrl).toBe(buildClaimUrl("https://saksidana.local", cards[0]!.claimCode));

    const csv = serializeQrBatchToCsv(cards);
    expect(csv).toContain("claimCode,regionSubarea,recipientMasked,expectedPackageSpec,claimUrl");
    expect(csv).toContain(cards[0]!.claimCode);
  });
});
