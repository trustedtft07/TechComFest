import { describe, expect, it } from "vitest";
import { GOVERNANCE_PREVIEW_PROGRAMS } from "@/lib/governance-preview";
import {
  buildContractorScorecard,
  buildPreviewScorecard,
  computeClarificationResolutionPct,
  computeScorecardSummary,
  computeVerifiedPct,
  shortenLabel,
  sortAgencyScorecards,
} from "@/lib/scorecard";
import type { AgencyScorecardDto } from "@/types";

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

describe("scorecard helpers", () => {
  it("menghitung persentase Terbukti Nyata dan penyelesaian klarifikasi dengan aman pada pembagi nol", () => {
    expect(computeVerifiedPct(3, 4)).toBe(75);
    expect(computeVerifiedPct(0, 0)).toBe(0);
    expect(computeClarificationResolutionPct(1, 3)).toBe(33.3);
    expect(computeClarificationResolutionPct(0, 0)).toBe(0);
  });

  it("mengurutkan daftar OPD sesuai kriteria sort yang dipilih", () => {
    expect(sortAgencyScorecards(SAMPLE_AGENCIES, "verified_desc")[0]?.agencyId).toBe("opd-b");
    expect(sortAgencyScorecards(SAMPLE_AGENCIES, "gap_desc")[0]?.agencyId).toBe("opd-a");
    expect(sortAgencyScorecards(SAMPLE_AGENCIES, "decay_desc")[0]?.agencyId).toBe("opd-a");
    expect(sortAgencyScorecards(SAMPLE_AGENCIES, "clarification_desc")[0]?.agencyId).toBe(
      "opd-b"
    );
  });

  it("mengagregasi rekam jejak kontraktor dari daftar program", () => {
    const contractors = buildContractorScorecard(GOVERNANCE_PREVIEW_PROGRAMS);
    expect(contractors).toHaveLength(3);
    expect(contractors[0]?.contractorName).toBe("CV Karya Konstruksi [Simulasi]");
    expect(contractors[0]?.riskStatus).toBe("anomaly");
    expect(contractors[contractors.length - 1]?.riskStatus).toBe("verified");
  });

  it("membangun preview scorecard dan ringkasan lintas instansi dari dataset preview", () => {
    const preview = buildPreviewScorecard(GOVERNANCE_PREVIEW_PROGRAMS);
    expect(preview).toHaveLength(3);

    const summary = computeScorecardSummary(SAMPLE_AGENCIES);
    expect(summary.agencyCount).toBe(2);
    expect(summary.totalPrograms).toBe(8);
    expect(summary.totalVerified).toBe(4);
    expect(summary.overallVerifiedPct).toBe(50);
    expect(summary.totalPostHandoverDecay).toBe(2);
    expect(summary.overallClarificationPct).toBe(50);
  });

  it("memendekkan label instansi tanpa tag [Simulasi]", () => {
    const short = shortenLabel("Dinas Pekerjaan Umum Kab. Nusantara [Simulasi]", 22);
    expect(short).not.toContain("[Simulasi]");
    expect(short.length).toBeLessThanOrEqual(22);
  });
});
