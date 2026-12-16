import { describe, expect, it } from "vitest";
import { formatPercent, formatRupiah } from "@/lib/format";
import {
  buildImpactOverview,
  calculateDisbursementPct,
  computeAidSummary,
} from "@/lib/program-service";
import {
  computeSha256,
  isSafeUploadFilename,
  MAX_UPLOAD_BYTES,
  validateImageUpload,
} from "@/lib/uploads";
import { csvImportRowSchema } from "@/lib/validators";

describe("uploads validation & security", () => {
  it("menerima PNG dan JPEG dengan magic bytes yang valid", () => {
    const pngHeader = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const jpgHeader = Buffer.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    ]);

    expect(validateImageUpload(pngHeader, "image/png")).toEqual({
      ok: true,
      mime: "image/png",
      ext: "png",
    });
    expect(validateImageUpload(jpgHeader, "image/jpeg")).toEqual({
      ok: true,
      mime: "image/jpeg",
      ext: "jpg",
    });
  });

  it("menolak spoofed MIME, file terlalu besar, dan path traversal filename", () => {
    const fakeSvg = Buffer.from("<svg><script>alert(1)</script></svg>");
    expect(validateImageUpload(fakeSvg, "image/png").ok).toBe(false);

    const oversized = Buffer.alloc(MAX_UPLOAD_BYTES + 1, 0xff);
    expect(validateImageUpload(oversized, "image/jpeg").ok).toBe(false);

    expect(isSafeUploadFilename("../../.env")).toBe(false);
    expect(isSafeUploadFilename("550e8400-e29b-41d4-a716-446655440000.webp")).toBe(true);
    expect(computeSha256(fakeSvg)).toHaveLength(64);
  });
});

describe("program-service aggregation & formatters", () => {
  it("menghitung rasio pencairan, ringkasan bantuan, dan impact overview", () => {
    expect(calculateDisbursementPct(1_000_000, 850_000)).toBe(85);
    expect(formatRupiah(1_250_000)).toBe("Rp 1.250.000");
    expect(formatPercent(38.45)).toBe("38.5%");

    const aid = computeAidSummary([
      { claimStatus: "received_intact" },
      { claimStatus: "received_incomplete" },
      { claimStatus: "not_received" },
      { claimStatus: "unclaimed" },
      { claimStatus: "unclaimed" },
    ]);
    expect(aid.totalPackages).toBe(5);
    expect(aid.confirmedPct).toBe(40);
    expect(aid.tamperedRatePct).toBe(66.7);

    const overview = buildImpactOverview([
      {
        programType: "infrastructure",
        budgetAllocated: 500_000_000,
        budgetDisbursed: 450_000_000,
        verificationStatus: "anomaly",
        clarificationCount: 1,
      },
      {
        programType: "aid",
        budgetAllocated: 100_000_000,
        budgetDisbursed: 100_000_000,
        verificationStatus: "verified",
        clarificationCount: 0,
      },
    ]);
    expect(overview.totalPrograms).toBe(2);
    expect(overview.followUpCoveragePct).toBe(100);
  });

  it("memvalidasi dan mengonversi angka string pada baris impor CSV", () => {
    const parsed = csvImportRowSchema.safeParse({
      code: "INF-2026-999",
      agencyName: "Dinas PU Simulasi",
      title: "Perbaikan Jembatan Desa Baru",
      programType: "infrastructure",
      category: "Jalan & Jembatan",
      targetSpec: "Jembatan beton 25 meter",
      targetVolume: "25",
      unitLabel: "meter",
      unitCostBenchmark: "12000000",
      budgetAllocated: "300000000",
      budgetDisbursed: "150000000",
      officialProgressPct: "50",
      contractorOrDistributor: "CV Simulasi",
      regionName: "Desa Baru",
      latitude: "-7.05",
      longitude: "110.43",
      startDate: "2026-09-01",
      endDate: "2026-12-20",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.targetVolume).toBe(25);
      expect(parsed.data.budgetAllocated).toBe(300_000_000);
    }
  });
});
