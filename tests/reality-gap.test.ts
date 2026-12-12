import { describe, expect, it } from "vitest";
import { calculateDistanceMeters, checkProjectRadius } from "@/lib/geo";
import { evaluateRealityGap, type RealityGapInput } from "@/lib/reality-gap";

const NOW = new Date("2026-12-12T12:00:00Z");

function baseInput(overrides: Partial<RealityGapInput> = {}): RealityGapInput {
  return {
    programType: "infrastructure",
    targetVolume: 1000,
    unitLabel: "meter",
    unitCostBenchmark: 1_000_000,
    budgetAllocated: 1_000_000_000,
    budgetDisbursed: 1_000_000_000,
    officialProgressPct: 100,
    startDate: new Date("2026-08-01T00:00:00Z"),
    endDate: new Date("2026-11-30T00:00:00Z"),
    handoverDate: new Date("2026-11-28T00:00:00Z"),
    officialUpdates: [{ createdAt: new Date("2026-11-28T00:00:00Z") }],
    citizenVerifications: [],
    aidDistributions: [],
    now: NOW,
    ...overrides,
  };
}

describe("geo Haversine radius validation", () => {
  it("mengembalikan jarak 0 untuk koordinat identik", () => {
    const distance = calculateDistanceMeters(-7.05, 110.43, -7.05, 110.43);
    expect(distance).toBe(0);
  });

  it("menandai laporan di dalam dan di luar radius proyek dengan benar", () => {
    const inside = checkProjectRadius(-7.052, 110.435, -7.0528, 110.4354, 250);
    expect(inside.isWithinRadius).toBe(true);
    expect(inside.distanceMeters).toBeLessThanOrEqual(250);

    const outside = checkProjectRadius(-7.052, 110.435, -7.065, 110.45, 250);
    expect(outside.isWithinRadius).toBe(false);
    expect(outside.distanceMeters).toBeGreaterThan(250);
  });
});

describe("Reality Gap Engine - 6 aturan deteksi", () => {
  it("Skenario 1 (Hijau): proyek selesai wajar dengan verifikasi warga positif", () => {
    const res = evaluateRealityGap(
      baseInput({
        citizenVerifications: [
          {
            userId: "u1",
            conditionStatus: "matches_spec",
            isWithinRadius: true,
            createdAt: new Date("2026-12-01T00:00:00Z"),
          },
          {
            userId: "u2",
            conditionStatus: "matches_spec",
            isWithinRadius: true,
            createdAt: new Date("2026-12-02T00:00:00Z"),
          },
        ],
      })
    );

    expect(res.score).toBe(0);
    expect(res.status).toBe("verified");
    expect(res.alerts).toHaveLength(0);
  });

  it("Skenario 2 (Merah Mangkrak): dana cair 90%, progres 25%, jadwal lewat, dan warga di radius melapor", () => {
    const res = evaluateRealityGap(
      baseInput({
        budgetDisbursed: 900_000_000,
        officialProgressPct: 25,
        endDate: new Date("2026-11-15T00:00:00Z"),
        handoverDate: null,
        officialUpdates: [{ createdAt: new Date("2026-10-15T00:00:00Z") }],
        citizenVerifications: [
          {
            userId: "w1",
            conditionStatus: "stalled_or_missing",
            isWithinRadius: true,
            createdAt: new Date("2026-12-05T00:00:00Z"),
          },
          {
            userId: "w2",
            conditionStatus: "stalled_or_missing",
            isWithinRadius: true,
            createdAt: new Date("2026-12-06T00:00:00Z"),
          },
          {
            userId: "w3",
            conditionStatus: "poor_quality",
            isWithinRadius: true,
            createdAt: new Date("2026-12-07T00:00:00Z"),
          },
        ],
      })
    );

    const rules = res.alerts.map((a) => a.ruleCode);
    expect(rules).toContain("BUDGET_PHYSICAL_GAP");
    expect(rules).toContain("SCHEDULE_OVERRUN");
    expect(rules).toContain("CITIZEN_CONSENSUS_NEGATIVE");
    expect(res.score).toBe(100);
    expect(res.status).toBe("anomaly");
  });

  it("Skenario 3 (Merah Rusak Dini): proyek tercatat 100% 3 bulan lalu tetapi rusak parah", () => {
    const res = evaluateRealityGap(
      baseInput({
        endDate: new Date("2026-09-10T00:00:00Z"),
        handoverDate: new Date("2026-09-10T00:00:00Z"),
        officialUpdates: [{ createdAt: new Date("2026-09-10T00:00:00Z") }],
        citizenVerifications: [
          {
            userId: "w1",
            conditionStatus: "poor_quality",
            isWithinRadius: true,
            createdAt: new Date("2026-12-01T00:00:00Z"),
          },
          {
            userId: "w2",
            conditionStatus: "poor_quality",
            isWithinRadius: true,
            createdAt: new Date("2026-12-03T00:00:00Z"),
          },
          {
            userId: "w3",
            conditionStatus: "poor_quality",
            isWithinRadius: true,
            createdAt: new Date("2026-12-04T00:00:00Z"),
          },
        ],
      })
    );

    const rules = res.alerts.map((a) => a.ruleCode);
    expect(rules).toContain("POST_HANDOVER_DECAY");
    expect(rules).toContain("CITIZEN_CONSENSUS_NEGATIVE");
    expect(res.score).toBeGreaterThanOrEqual(65);
    expect(res.status).toBe("anomaly");
  });

  it("Skenario 4 (Merah Bantuan Dipotong): dana cair 100%, konfirmasi < 50%, dan laporan isi kurang >= 20%", () => {
    const aidPackages = [
      ...Array.from({ length: 4 }, () => ({ claimStatus: "received_intact" as const })),
      ...Array.from({ length: 3 }, () => ({ claimStatus: "received_incomplete" as const })),
      ...Array.from({ length: 1 }, () => ({ claimStatus: "not_received" as const })),
      ...Array.from({ length: 12 }, () => ({ claimStatus: "unclaimed" as const })),
    ];

    const res = evaluateRealityGap(
      baseInput({
        programType: "aid",
        targetVolume: 20,
        unitLabel: "paket",
        unitCostBenchmark: 350_000,
        budgetAllocated: 7_000_000,
        budgetDisbursed: 7_000_000,
        aidDistributions: aidPackages,
      })
    );

    expect(res.alerts.map((a) => a.ruleCode)).toContain("AID_DEFICIT_OR_TAMPERING");
    expect(res.score).toBe(70);
    expect(res.status).toBe("anomaly");
  });

  it("mendeteksi Unit Cost Outlier jika anggaran per satuan > 125% patokan wajar", () => {
    const res = evaluateRealityGap(
      baseInput({
        targetVolume: 100,
        unitLabel: "paket",
        unitCostBenchmark: 300_000,
        budgetAllocated: 50_000_000,
        budgetDisbursed: 50_000_000,
      })
    );

    expect(res.alerts.map((a) => a.ruleCode)).toContain("UNIT_COST_OUTLIER");
    expect(res.score).toBe(35);
    expect(res.status).toBe("needs_review");
  });

  it("mengabaikan laporan warga di luar radius proyek agar tidak mudah dimanipulasi", () => {
    const res = evaluateRealityGap(
      baseInput({
        citizenVerifications: [
          {
            userId: "x1",
            conditionStatus: "stalled_or_missing",
            isWithinRadius: false,
            createdAt: new Date("2026-12-08T00:00:00Z"),
          },
          {
            userId: "x2",
            conditionStatus: "stalled_or_missing",
            isWithinRadius: false,
            createdAt: new Date("2026-12-09T00:00:00Z"),
          },
          {
            userId: "x3",
            conditionStatus: "stalled_or_missing",
            isWithinRadius: false,
            createdAt: new Date("2026-12-10T00:00:00Z"),
          },
        ],
      })
    );

    expect(res.score).toBe(0);
    expect(res.status).toBe("verified");
  });
});
