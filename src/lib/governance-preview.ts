import { evaluateRealityGap, type ComputedGapAlert } from "@/lib/reality-gap";
import type { ProgramSummaryDto } from "@/types";

export interface GovernancePreviewProgram extends ProgramSummaryDto {
  alerts: ComputedGapAlert[];
  pendingClarification: boolean;
}

const REFERENCE_DATE = new Date("2026-12-12T12:00:00Z");

function buildPreviewProgram(
  base: Omit<
    ProgramSummaryDto,
    "actualUnitCost" | "disbursementPct" | "realityGapScore" | "verificationStatus" | "alertCount"
  >,
  extra: {
    officialUpdateDates: Date[];
    negativeCitizenReports: number;
    aidClaimStatuses: Array<"unclaimed" | "received_intact" | "received_incomplete" | "not_received">;
    pendingClarification: boolean;
  }
): GovernancePreviewProgram {
  const evaluation = evaluateRealityGap({
    programType: base.programType,
    targetVolume: base.targetVolume,
    unitLabel: base.unitLabel,
    unitCostBenchmark: base.unitCostBenchmark,
    budgetAllocated: base.budgetAllocated,
    budgetDisbursed: base.budgetDisbursed,
    officialProgressPct: base.officialProgressPct,
    startDate: new Date(base.startDate),
    endDate: new Date(base.endDate),
    handoverDate: base.handoverDate ? new Date(base.handoverDate) : null,
    officialUpdates: extra.officialUpdateDates.map((createdAt) => ({ createdAt })),
    citizenVerifications: Array.from({ length: extra.negativeCitizenReports }, (_, index) => ({
      userId: `sim-citizen-${index + 1}`,
      conditionStatus: base.officialProgressPct >= 100 ? "poor_quality" : "stalled_or_missing",
      isWithinRadius: true,
      createdAt: new Date("2026-12-08T00:00:00Z"),
    })),
    aidDistributions: extra.aidClaimStatuses.map((claimStatus) => ({ claimStatus })),
    now: REFERENCE_DATE,
  });

  const disbursementPct =
    base.budgetAllocated > 0 ? (base.budgetDisbursed / base.budgetAllocated) * 100 : 0;
  const actualUnitCost = base.targetVolume > 0 ? base.budgetAllocated / base.targetVolume : 0;

  return {
    ...base,
    actualUnitCost,
    disbursementPct,
    realityGapScore: evaluation.score,
    verificationStatus: evaluation.status,
    alertCount: evaluation.alerts.length,
    alerts: evaluation.alerts,
    pendingClarification: extra.pendingClarification,
  };
}

export const GOVERNANCE_PREVIEW_PROGRAMS: GovernancePreviewProgram[] = [
  buildPreviewProgram(
    {
      id: "sim-prog-road-01",
      code: "INF-2026-002",
      title: "Pengaspalan Jalan Desa Karya Baru 1.200 m [Simulasi]",
      programType: "infrastructure",
      category: "Jalan & Jembatan",
      targetSpec: "Aspal hotmix AC-WC lebar 4 meter sepanjang 1.200 meter",
      targetVolume: 1200,
      unitLabel: "meter",
      unitCostBenchmark: 950_000,
      budgetAllocated: 1_200_000_000,
      budgetDisbursed: 1_080_000_000,
      officialProgressPct: 25,
      contractorOrDistributor: "CV Karya Konstruksi [Simulasi]",
      regionName: "Desa Karya Baru",
      latitude: -7.052,
      longitude: 110.435,
      radiusMeters: 250,
      startDate: "2026-08-01T00:00:00Z",
      endDate: "2026-11-15T00:00:00Z",
      handoverDate: null,
      isSimulated: true,
      agency: {
        id: "agency-pu-nusantara",
        name: "Dinas Pekerjaan Umum Kab. Nusantara [Simulasi]",
        region: "Kabupaten Nusantara",
        agencyType: "OPD Teknis",
      },
      citizenReportCount: 4,
      aidSummary: null,
    },
    {
      officialUpdateDates: [new Date("2026-10-10T00:00:00Z")],
      negativeCitizenReports: 3,
      aidClaimStatuses: [],
      pendingClarification: true,
    }
  ),
  buildPreviewProgram(
    {
      id: "sim-prog-aid-01",
      code: "AID-2026-004",
      title: "Bantuan Paket Pangan & Benih Desa Tani Makmur [Simulasi]",
      programType: "aid",
      category: "Bantuan Pangan & Pertanian",
      targetSpec: "Beras 10 kg, minyak 2 L, benih padi 5 kg per paket",
      targetVolume: 200,
      unitLabel: "paket",
      unitCostBenchmark: 350_000,
      budgetAllocated: 70_000_000,
      budgetDisbursed: 70_000_000,
      officialProgressPct: 100,
      contractorOrDistributor: "Koperasi Distribusi Sejahtera [Simulasi]",
      regionName: "Desa Tani Makmur",
      latitude: -7.061,
      longitude: 110.422,
      radiusMeters: 250,
      startDate: "2026-10-01T00:00:00Z",
      endDate: "2026-11-30T00:00:00Z",
      handoverDate: "2026-11-29T00:00:00Z",
      isSimulated: true,
      agency: {
        id: "agency-sosial-nusantara",
        name: "Dinas Sosial & Pemberdayaan Desa [Simulasi]",
        region: "Kabupaten Nusantara",
        agencyType: "OPD Sosial",
      },
      citizenReportCount: 0,
      aidSummary: {
        totalPackages: 20,
        unclaimedCount: 12,
        receivedIntactCount: 4,
        receivedIncompleteCount: 3,
        notReceivedCount: 1,
        confirmedPct: 35,
        tamperedRatePct: 50,
      },
    },
    {
      officialUpdateDates: [new Date("2026-11-29T00:00:00Z")],
      negativeCitizenReports: 0,
      aidClaimStatuses: [
        ...Array.from({ length: 4 }, () => "received_intact" as const),
        ...Array.from({ length: 3 }, () => "received_incomplete" as const),
        "not_received",
        ...Array.from({ length: 12 }, () => "unclaimed" as const),
      ],
      pendingClarification: true,
    }
  ),
  buildPreviewProgram(
    {
      id: "sim-prog-school-01",
      code: "INF-2026-001",
      title: "Rehabilitasi 4 Ruang Kelas SDN Harapan 01 [Simulasi]",
      programType: "infrastructure",
      category: "Pendidikan",
      targetSpec: "Perbaikan atap baja ringan, plafon, dan lantai keramik 4 kelas",
      targetVolume: 4,
      unitLabel: "ruang",
      unitCostBenchmark: 95_000_000,
      budgetAllocated: 380_000_000,
      budgetDisbursed: 380_000_000,
      officialProgressPct: 100,
      contractorOrDistributor: "PT Bangun Cendekia [Simulasi]",
      regionName: "Desa Harapan",
      latitude: -7.048,
      longitude: 110.441,
      radiusMeters: 250,
      startDate: "2026-07-15T00:00:00Z",
      endDate: "2026-11-20T00:00:00Z",
      handoverDate: "2026-11-18T00:00:00Z",
      isSimulated: true,
      agency: {
        id: "agency-dikbud-nusantara",
        name: "Dinas Pendidikan & Sarana Sekolah [Simulasi]",
        region: "Kabupaten Nusantara",
        agencyType: "OPD Layanan Dasar",
      },
      citizenReportCount: 2,
      aidSummary: null,
    },
    {
      officialUpdateDates: [new Date("2026-11-18T00:00:00Z")],
      negativeCitizenReports: 0,
      aidClaimStatuses: [],
      pendingClarification: false,
    }
  ),
];
