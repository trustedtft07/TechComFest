import { describe, expect, it } from "vitest";
import {
  buildContractorScorecard,
  getAgencyMatchPct,
  rankAgencies,
} from "@/lib/scorecard";
import type { AgencyScorecardDto, ProgramSummaryDto } from "@/types";

const SAMPLE_AGENCIES: AgencyScorecardDto[] = [
  {
    agencyId: "opd-a",
    agencyName: "Dinas Pekerjaan Umum Kab. Nusantara [Simulasi]",
    region: "Kabupaten Nusantara",
    agencyType: "OPD Teknis",
    totalPrograms: 4,
    verifiedCount: 1,
    needsReviewCount: 1,
    anomalyCount: 2,
    postHandoverDecayCount: 2,
    clarificationTotal: 4,
    clarificationResolvedCount: 1,
    averageGapScore: 68.5,
  },
  {
    agencyId: "opd-b",
    agencyName: "Dinas Pendidikan & Sarana Sekolah [Simulasi]",
    region: "Kabupaten Nusantara",
    agencyType: "OPD Layanan Dasar",
    totalPrograms: 4,
    verifiedCount: 3,
    needsReviewCount: 1,
    anomalyCount: 0,
    postHandoverDecayCount: 0,
    clarificationTotal: 2,
    clarificationResolvedCount: 2,
    averageGapScore: 14.0,
  },
];

function makeProgram(overrides: Partial<ProgramSummaryDto>): ProgramSummaryDto {
  return {
    id: "prog-1",
    code: "INF-01",
    title: "Pengaspalan Jalan Desa",
    programType: "infrastructure",
    category: "Jalan & Jembatan",
    targetSpec: "Aspal 500 m",
    targetVolume: 500,
    unitLabel: "meter",
    unitCostBenchmark: 900_000,
    actualUnitCost: 900_000,
    budgetAllocated: 450_000_000,
    budgetDisbursed: 450_000_000,
    disbursementPct: 100,
    officialProgressPct: 100,
    contractorOrDistributor: "CV Karya Konstruksi [Simulasi]",
    regionName: "Kec. Uji",
    latitude: -7.05,
    longitude: 110.43,
    radiusMeters: 250,
    startDate: "2026-08-01T00:00:00.000Z",
    endDate: "2026-11-30T00:00:00.000Z",
    handoverDate: "2026-11-30T00:00:00.000Z",
    realityGapScore: 0,
    verificationStatus: "verified",
    isSimulated: true,
    agency: {
      id: "opd-a",
      name: "Dinas Pekerjaan Umum Kab. Nusantara [Simulasi]",
      region: "Kabupaten Nusantara",
      agencyType: "OPD Teknis",
    },
    alertCount: 0,
    citizenReportCount: 0,
    latestPhotoUrl: null,
    latestUpdateAt: null,
    aidSummary: null,
    ...overrides,
  };
}

describe("scorecard helpers", () => {
  it("menghitung persentase kesesuaian instansi dengan aman saat total program nol", () => {
    expect(getAgencyMatchPct({ verifiedCount: 3, totalPrograms: 4 })).toBe(75);
    expect(getAgencyMatchPct({ verifiedCount: 0, totalPrograms: 0 })).toBe(0);
  });

  it("mengurutkan peringkat instansi berdasarkan persentase kesesuaian dan mengumpulkan jenis program", () => {
    const programs = [
      makeProgram({ id: "p1", agency: { id: "opd-a", name: "Dinas PU", region: "Nusantara", agencyType: "OPD" }, programType: "infrastructure" }),
      makeProgram({ id: "p2", agency: { id: "opd-b", name: "Dinas Pendidikan", region: "Nusantara", agencyType: "OPD" }, programType: "aid" }),
    ];

    const ranked = rankAgencies(SAMPLE_AGENCIES, programs);
    expect(ranked[0]?.agencyId).toBe("opd-b");
    expect(ranked[0]?.rank).toBe(1);
    expect(ranked[0]?.matchPct).toBe(75);
    expect(ranked[0]?.programTypes).toEqual(["aid"]);
    expect(ranked[1]?.agencyId).toBe("opd-a");
    expect(ranked[1]?.rank).toBe(2);
  });

  it("mengagregasi rekam jejak pelaksana dan mengurutkan dari skor celah tertinggi", () => {
    const programs = [
      makeProgram({
        id: "p1",
        contractorOrDistributor: "CV Bermasalah [Simulasi]",
        budgetAllocated: 500_000_000,
        realityGapScore: 75,
        verificationStatus: "anomaly",
      }),
      makeProgram({
        id: "p2",
        contractorOrDistributor: "CV Bermasalah [Simulasi]",
        budgetAllocated: 300_000_000,
        realityGapScore: 65,
        verificationStatus: "anomaly",
      }),
      makeProgram({
        id: "p3",
        contractorOrDistributor: "PT Tertib Karya [Simulasi]",
        budgetAllocated: 250_000_000,
        realityGapScore: 10,
        verificationStatus: "verified",
      }),
    ];

    const contractors = buildContractorScorecard(programs);
    expect(contractors).toHaveLength(2);
    expect(contractors[0]).toMatchObject({
      contractorName: "CV Bermasalah [Simulasi]",
      totalPrograms: 2,
      anomalyCount: 2,
      verifiedPct: 0,
      totalBudgetAllocated: 800_000_000,
      averageGapScore: 70,
      riskStatus: "anomaly",
    });
    expect(contractors[1]).toMatchObject({
      contractorName: "PT Tertib Karya [Simulasi]",
      totalPrograms: 1,
      verifiedCount: 1,
      verifiedPct: 100,
      riskStatus: "verified",
    });
  });
});
