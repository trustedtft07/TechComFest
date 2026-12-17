import { formatRupiah } from "@/lib/format";
import type {
  AlertSeverity,
  ConditionStatus,
  GapRuleCode,
  ProgramType,
  VerificationStatus,
} from "@/types";

export interface CitizenVerificationInput {
  userId: string;
  conditionStatus: ConditionStatus;
  isWithinRadius: boolean;
  createdAt: Date;
}

export interface OfficialUpdateInput {
  createdAt: Date;
}

export interface AidPackageInput {
  claimStatus: "unclaimed" | "received_intact" | "received_incomplete" | "not_received";
}

export interface RealityGapInput {
  programType: ProgramType;
  targetVolume: number;
  unitLabel: string;
  unitCostBenchmark: number;
  budgetAllocated: number;
  budgetDisbursed: number;
  officialProgressPct: number;
  startDate: Date;
  endDate: Date;
  handoverDate: Date | null;
  officialUpdates: OfficialUpdateInput[];
  citizenVerifications: CitizenVerificationInput[];
  aidDistributions: AidPackageInput[];
  now?: Date;
}

export interface ComputedGapAlert {
  ruleCode: GapRuleCode;
  severity: AlertSeverity;
  scoreWeight: number;
  explanation: string;
}

export interface RealityGapEvaluation {
  score: number;
  status: VerificationStatus;
  alerts: ComputedGapAlert[];
}

const MS_PER_DAY = 86_400_000;
const STALE_UPDATE_DAYS = 30;
const POST_HANDOVER_WINDOW_DAYS = 180;
const UNIT_COST_HIGH_RATIO = 1.5;
const UNIT_COST_WARN_RATIO = 1.25;

function fmtPct(value: number): string {
  return value.toFixed(1).replace(".", ",");
}

export function deriveVerificationStatus(score: number): VerificationStatus {
  if (score >= 65) return "anomaly";
  if (score >= 30) return "needs_review";
  return "verified";
}

export function evaluateRealityGap(input: RealityGapInput): RealityGapEvaluation {
  const now = input.now ?? new Date();
  const alerts: ComputedGapAlert[] = [];

  const disbursementPct =
    input.budgetAllocated > 0
      ? (input.budgetDisbursed / input.budgetAllocated) * 100
      : 0;

  if (disbursementPct >= 80 && input.officialProgressPct < 40) {
    alerts.push({
      ruleCode: "BUDGET_PHYSICAL_GAP",
      severity: "high",
      scoreWeight: 45,
      explanation: `Dana sudah cair ${fmtPct(disbursementPct)}%, sementara progres fisik resmi baru ${fmtPct(input.officialProgressPct)}%.`,
    });
  } else if (disbursementPct >= 60 && disbursementPct - input.officialProgressPct >= 40) {
    alerts.push({
      ruleCode: "BUDGET_PHYSICAL_GAP",
      severity: "medium",
      scoreWeight: 30,
      explanation: `Selisih antara pencairan dana (${fmtPct(disbursementPct)}%) dan progres fisik (${fmtPct(input.officialProgressPct)}%) mencapai ${fmtPct(disbursementPct - input.officialProgressPct)} poin.`,
    });
  }

  const isCompleted = input.officialProgressPct >= 100;
  if (!isCompleted) {
    const overdueDays = Math.floor((now.getTime() - input.endDate.getTime()) / MS_PER_DAY);
    const latestUpdate = input.officialUpdates.reduce<Date | null>(
      (latest, item) => (!latest || item.createdAt > latest ? item.createdAt : latest),
      null
    );
    const referenceActivityDate = latestUpdate ?? input.startDate;
    const daysSinceLastUpdate = Math.floor(
      (now.getTime() - referenceActivityDate.getTime()) / MS_PER_DAY
    );

    if (overdueDays > 14) {
      alerts.push({
        ruleCode: "SCHEDULE_OVERRUN",
        severity: "high",
        scoreWeight: 30,
        explanation: `Jadwal selesai terlewati ${overdueDays} hari saat progres resmi masih ${fmtPct(input.officialProgressPct)}%.`,
      });
    } else if (overdueDays > 0) {
      alerts.push({
        ruleCode: "SCHEDULE_OVERRUN",
        severity: "medium",
        scoreWeight: 20,
        explanation: `Jadwal selesai terlewati ${overdueDays} hari dan pekerjaan belum mencapai 100%.`,
      });
    } else if (daysSinceLastUpdate > STALE_UPDATE_DAYS) {
      alerts.push({
        ruleCode: "SCHEDULE_OVERRUN",
        severity: "medium",
        scoreWeight: 25,
        explanation: `Belum ada pembaruan progres fisik selama ${daysSinceLastUpdate} hari.`,
      });
    }
  }

  const inRadiusNegativeReporters = new Set(
    input.citizenVerifications
      .filter(
        (v) =>
          v.isWithinRadius &&
          (v.conditionStatus === "poor_quality" || v.conditionStatus === "stalled_or_missing")
      )
      .map((v) => v.userId)
  );

  if (inRadiusNegativeReporters.size >= 3) {
    alerts.push({
      ruleCode: "CITIZEN_CONSENSUS_NEGATIVE",
      severity: "high",
      scoreWeight: 40,
      explanation: `${inRadiusNegativeReporters.size} warga di dalam radius lokasi melaporkan kondisi rusak atau mangkrak.`,
    });
  } else if (inRadiusNegativeReporters.size === 2) {
    alerts.push({
      ruleCode: "CITIZEN_CONSENSUS_NEGATIVE",
      severity: "medium",
      scoreWeight: 20,
      explanation: `2 warga di dalam radius lokasi melaporkan kendala kualitas atau pekerjaan terhenti.`,
    });
  }

  const handoverRef = input.handoverDate ?? (isCompleted ? input.endDate : null);
  if (isCompleted && handoverRef) {
    const postHandoverNegativeCount = input.citizenVerifications.filter((v) => {
      if (!v.isWithinRadius) return false;
      if (v.conditionStatus !== "poor_quality" && v.conditionStatus !== "stalled_or_missing") {
        return false;
      }
      const daysAfterHandover =
        (v.createdAt.getTime() - handoverRef.getTime()) / MS_PER_DAY;
      return daysAfterHandover >= 0 && daysAfterHandover <= POST_HANDOVER_WINDOW_DAYS;
    }).length;

    if (postHandoverNegativeCount >= 2) {
      alerts.push({
        ruleCode: "POST_HANDOVER_DECAY",
        severity: "high",
        scoreWeight: 45,
        explanation: `Terdapat ${postHandoverNegativeCount} laporan kerusakan terverifikasi dalam 6 bulan setelah serah terima 100%.`,
      });
    } else if (postHandoverNegativeCount === 1) {
      alerts.push({
        ruleCode: "POST_HANDOVER_DECAY",
        severity: "medium",
        scoreWeight: 30,
        explanation: `Muncul laporan awal kerusakan fisik dalam 6 bulan pasca-serah terima.`,
      });
    }
  }

  if (input.programType === "aid" && input.aidDistributions.length > 0) {
    const total = input.aidDistributions.length;
    const receivedAny = input.aidDistributions.filter(
      (a) => a.claimStatus === "received_intact" || a.claimStatus === "received_incomplete"
    ).length;
    const tamperedCount = input.aidDistributions.filter(
      (a) => a.claimStatus === "received_incomplete" || a.claimStatus === "not_received"
    ).length;
    const respondedCount = input.aidDistributions.filter(
      (a) => a.claimStatus !== "unclaimed"
    ).length;

    const confirmedPct = (receivedAny / total) * 100;
    const tamperedRatePct = respondedCount > 0 ? (tamperedCount / respondedCount) * 100 : 0;

    const deficitTriggered = disbursementPct >= 80 && confirmedPct < 50;
    const tamperingTriggered = tamperedRatePct >= 20 && tamperedCount >= 2;

    if (deficitTriggered && tamperingTriggered) {
      alerts.push({
        ruleCode: "AID_DEFICIT_OR_TAMPERING",
        severity: "high",
        scoreWeight: 70,
        explanation: `Dana cair ${fmtPct(disbursementPct)}%, tetapi penerimaan terkonfirmasi baru ${fmtPct(confirmedPct)}% dan ${fmtPct(tamperedRatePct)}% laporan menyebut isi tidak utuh atau belum diterima.`,
      });
    } else if (deficitTriggered) {
      alerts.push({
        ruleCode: "AID_DEFICIT_OR_TAMPERING",
        severity: "medium",
        scoreWeight: 40,
        explanation: `Dana bantuan cair ${fmtPct(disbursementPct)}%, namun baru ${fmtPct(confirmedPct)}% paket yang terkonfirmasi diterima warga.`,
      });
    } else if (tamperingTriggered) {
      alerts.push({
        ruleCode: "AID_DEFICIT_OR_TAMPERING",
        severity: "high",
        scoreWeight: 45,
        explanation: `${fmtPct(tamperedRatePct)}% (${tamperedCount} dari ${respondedCount}) konfirmasi bantuan melaporkan isi dipotong atau barang belum diterima.`,
      });
    }
  }

  if (input.targetVolume > 0 && input.unitCostBenchmark > 0 && input.budgetAllocated > 0) {
    const actualUnitCost = input.budgetAllocated / input.targetVolume;
    const ratio = actualUnitCost / input.unitCostBenchmark;

    if (ratio >= UNIT_COST_HIGH_RATIO) {
      alerts.push({
        ruleCode: "UNIT_COST_OUTLIER",
        severity: "high",
        scoreWeight: 35,
        explanation: `Biaya satuan ${formatRupiah(actualUnitCost)}/${input.unitLabel} melampaui patokan wajar ${formatRupiah(input.unitCostBenchmark)}/${input.unitLabel} (${Math.round(ratio * 100)}%).`,
      });
    } else if (ratio > UNIT_COST_WARN_RATIO) {
      alerts.push({
        ruleCode: "UNIT_COST_OUTLIER",
        severity: "medium",
        scoreWeight: 25,
        explanation: `Biaya satuan ${formatRupiah(actualUnitCost)}/${input.unitLabel} berada di atas batas wajar ${formatRupiah(input.unitCostBenchmark)}/${input.unitLabel} (${Math.round(ratio * 100)}%).`,
      });
    }
  }

  const score = Math.min(
    100,
    alerts.reduce((sum, item) => sum + item.scoreWeight, 0)
  );

  return {
    score,
    status: deriveVerificationStatus(score),
    alerts,
  };
}
