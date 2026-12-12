import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { evaluateRealityGap, type RealityGapEvaluation } from "@/lib/reality-gap";
import type {
  AidSummaryDto,
  ClarificationDto,
  ProgramDetailDto,
  ProgramSummaryDto,
  PublicImpactOverviewDto,
} from "@/types";

export const PROGRAM_SUMMARY_INCLUDE = {
  agency: true,
  gapAlerts: true,
  _count: {
    select: {
      citizenVerifications: true,
      clarifications: true,
    },
  },
  aidDistributions: {
    select: {
      claimStatus: true,
    },
  },
} satisfies Prisma.ProgramInclude;

export const PROGRAM_DETAIL_INCLUDE = {
  agency: true,
  officialUpdates: {
    include: {
      createdBy: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  },
  citizenVerifications: {
    include: {
      user: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  },
  aidDistributions: {
    orderBy: { claimCode: "asc" },
  },
  gapAlerts: {
    orderBy: { scoreWeight: "desc" },
  },
  clarifications: {
    include: {
      submittedBy: { select: { name: true } },
      reviewedBy: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  },
} satisfies Prisma.ProgramInclude;

type ProgramSummaryRow = Prisma.ProgramGetPayload<{
  include: typeof PROGRAM_SUMMARY_INCLUDE;
}>;

type ProgramDetailRow = Prisma.ProgramGetPayload<{
  include: typeof PROGRAM_DETAIL_INCLUDE;
}>;

export function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function calculateDisbursementPct(
  budgetAllocated: number,
  budgetDisbursed: number
): number {
  if (budgetAllocated <= 0) return 0;
  return roundOneDecimal((budgetDisbursed / budgetAllocated) * 100);
}

export function computeAidSummary(
  distributions: Array<{
    claimStatus: "unclaimed" | "received_intact" | "received_incomplete" | "not_received";
  }>
): AidSummaryDto {
  const totalPackages = distributions.length;
  let unclaimedCount = 0;
  let receivedIntactCount = 0;
  let receivedIncompleteCount = 0;
  let notReceivedCount = 0;

  for (const item of distributions) {
    if (item.claimStatus === "unclaimed") unclaimedCount += 1;
    else if (item.claimStatus === "received_intact") receivedIntactCount += 1;
    else if (item.claimStatus === "received_incomplete") receivedIncompleteCount += 1;
    else notReceivedCount += 1;
  }

  const receivedAny = receivedIntactCount + receivedIncompleteCount;
  const responded = totalPackages - unclaimedCount;
  const tampered = receivedIncompleteCount + notReceivedCount;

  return {
    totalPackages,
    unclaimedCount,
    receivedIntactCount,
    receivedIncompleteCount,
    notReceivedCount,
    confirmedPct: totalPackages > 0 ? roundOneDecimal((receivedAny / totalPackages) * 100) : 0,
    tamperedRatePct: responded > 0 ? roundOneDecimal((tampered / responded) * 100) : 0,
  };
}

export function mapProgramToSummary(row: ProgramSummaryRow): ProgramSummaryDto {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    programType: row.programType,
    category: row.category,
    targetSpec: row.targetSpec,
    targetVolume: row.targetVolume,
    unitLabel: row.unitLabel,
    unitCostBenchmark: row.unitCostBenchmark,
    actualUnitCost:
      row.targetVolume > 0 ? Math.round(row.budgetAllocated / row.targetVolume) : 0,
    budgetAllocated: row.budgetAllocated,
    budgetDisbursed: row.budgetDisbursed,
    disbursementPct: row.disbursementPct,
    officialProgressPct: row.officialProgressPct,
    contractorOrDistributor: row.contractorOrDistributor,
    regionName: row.regionName,
    latitude: row.latitude,
    longitude: row.longitude,
    radiusMeters: row.radiusMeters,
    startDate: row.startDate.toISOString(),
    endDate: row.endDate.toISOString(),
    handoverDate: row.handoverDate ? row.handoverDate.toISOString() : null,
    realityGapScore: row.realityGapScore,
    verificationStatus: row.verificationStatus,
    isSimulated: row.isSimulated,
    agency: {
      id: row.agency.id,
      name: row.agency.name,
      region: row.agency.region,
      agencyType: row.agency.agencyType,
    },
    alertCount: row.gapAlerts.length,
    citizenReportCount: row._count.citizenVerifications,
    aidSummary:
      row.programType === "aid" ? computeAidSummary(row.aidDistributions) : null,
  };
}

export function mapClarification(c: {
  id: string;
  responseNote: string;
  evidencePhotoUrl: string | null;
  auditorDecision: ClarificationDto["auditorDecision"];
  auditorNote: string | null;
  submittedBy: { name: string };
  reviewedBy?: { name: string } | null;
  createdAt: Date;
  reviewedAt: Date | null;
}): ClarificationDto {
  return {
    id: c.id,
    responseNote: c.responseNote,
    evidencePhotoUrl: c.evidencePhotoUrl,
    auditorDecision: c.auditorDecision,
    auditorNote: c.auditorNote,
    submittedByName: c.submittedBy.name,
    reviewedByName: c.reviewedBy ? c.reviewedBy.name : null,
    createdAt: c.createdAt.toISOString(),
    reviewedAt: c.reviewedAt ? c.reviewedAt.toISOString() : null,
  };
}

export function mapProgramToDetail(row: ProgramDetailRow): ProgramDetailDto {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    programType: row.programType,
    category: row.category,
    description: row.description,
    targetSpec: row.targetSpec,
    targetVolume: row.targetVolume,
    unitLabel: row.unitLabel,
    unitCostBenchmark: row.unitCostBenchmark,
    actualUnitCost:
      row.targetVolume > 0 ? Math.round(row.budgetAllocated / row.targetVolume) : 0,
    budgetAllocated: row.budgetAllocated,
    budgetDisbursed: row.budgetDisbursed,
    disbursementPct: row.disbursementPct,
    officialProgressPct: row.officialProgressPct,
    contractorOrDistributor: row.contractorOrDistributor,
    regionName: row.regionName,
    latitude: row.latitude,
    longitude: row.longitude,
    radiusMeters: row.radiusMeters,
    startDate: row.startDate.toISOString(),
    endDate: row.endDate.toISOString(),
    handoverDate: row.handoverDate ? row.handoverDate.toISOString() : null,
    realityGapScore: row.realityGapScore,
    verificationStatus: row.verificationStatus,
    isSimulated: row.isSimulated,
    agency: {
      id: row.agency.id,
      name: row.agency.name,
      region: row.agency.region,
      agencyType: row.agency.agencyType,
    },
    alertCount: row.gapAlerts.length,
    citizenReportCount: row.citizenVerifications.length,
    aidSummary:
      row.programType === "aid" ? computeAidSummary(row.aidDistributions) : null,
    officialUpdates: row.officialUpdates.map((u) => ({
      id: u.id,
      milestoneStage: u.milestoneStage,
      reportedProgressPct: u.reportedProgressPct,
      note: u.note,
      photoUrl: u.photoUrl,
      latitude: u.latitude,
      longitude: u.longitude,
      createdByName: u.createdBy.name,
      createdAt: u.createdAt.toISOString(),
    })),
    citizenVerifications: row.citizenVerifications.map((v) => ({
      id: v.id,
      conditionStatus: v.conditionStatus,
      comment: v.comment,
      photoUrl: v.photoUrl,
      latitude: v.latitude,
      longitude: v.longitude,
      distanceMeters: v.distanceMeters,
      isWithinRadius: v.isWithinRadius,
      isSimulatedLocation: v.isSimulatedLocation,
      reporterName: v.user.name,
      createdAt: v.createdAt.toISOString(),
    })),
    aidDistributions: row.aidDistributions.map((a) => ({
      id: a.id,
      claimCode: a.claimCode,
      regionSubarea: a.regionSubarea,
      recipientMasked: a.recipientMasked,
      expectedPackageSpec: a.expectedPackageSpec,
      claimStatus: a.claimStatus,
      qualityNote: a.qualityNote,
      proofPhotoUrl: a.proofPhotoUrl,
      claimedByRole: a.claimedByRole,
      claimedAt: a.claimedAt ? a.claimedAt.toISOString() : null,
    })),
    gapAlerts: row.gapAlerts.map((alert) => ({
      id: alert.id,
      ruleCode: alert.ruleCode,
      severity: alert.severity,
      scoreWeight: alert.scoreWeight,
      explanation: alert.explanation,
      detectedAt: alert.detectedAt.toISOString(),
    })),
    clarifications: row.clarifications.map(mapClarification),
  };
}

export function buildImpactOverview(
  programs: Array<{
    programType: "infrastructure" | "aid";
    budgetAllocated: number;
    budgetDisbursed: number;
    verificationStatus: "verified" | "needs_review" | "anomaly";
    clarificationCount: number;
  }>
): PublicImpactOverviewDto {
  let infrastructureCount = 0;
  let aidCount = 0;
  let totalBudgetAllocated = 0;
  let totalBudgetDisbursed = 0;
  let verifiedCount = 0;
  let needsReviewCount = 0;
  let anomalyCount = 0;
  let flaggedFollowedUp = 0;

  for (const item of programs) {
    if (item.programType === "infrastructure") infrastructureCount += 1;
    else aidCount += 1;

    totalBudgetAllocated += item.budgetAllocated;
    totalBudgetDisbursed += item.budgetDisbursed;

    if (item.verificationStatus === "verified") {
      verifiedCount += 1;
    } else if (item.verificationStatus === "needs_review") {
      needsReviewCount += 1;
      if (item.clarificationCount > 0) flaggedFollowedUp += 1;
    } else {
      anomalyCount += 1;
      if (item.clarificationCount > 0) flaggedFollowedUp += 1;
    }
  }

  const totalFlagged = needsReviewCount + anomalyCount;
  const followUpCoveragePct =
    totalFlagged > 0 ? roundOneDecimal((flaggedFollowedUp / totalFlagged) * 100) : 100;

  return {
    totalPrograms: programs.length,
    infrastructureCount,
    aidCount,
    totalBudgetAllocated,
    totalBudgetDisbursed,
    verifiedCount,
    needsReviewCount,
    anomalyCount,
    followUpCoveragePct,
  };
}

export async function isDuplicatePhotoHash(photoHash?: string): Promise<boolean> {
  if (!photoHash) return false;
  const [updateMatch, citizenMatch, aidMatch] = await Promise.all([
    prisma.officialUpdate.findFirst({ where: { photoHash }, select: { id: true } }),
    prisma.citizenVerification.findFirst({ where: { photoHash }, select: { id: true } }),
    prisma.aidDistribution.findFirst({
      where: { proofPhotoHash: photoHash },
      select: { id: true },
    }),
  ]);
  return Boolean(updateMatch || citizenMatch || aidMatch);
}

export async function recomputeProgramRealityGap(
  programId: string
): Promise<RealityGapEvaluation | null> {
  const program = await prisma.program.findUnique({
    where: { id: programId },
    include: {
      officialUpdates: { select: { createdAt: true } },
      citizenVerifications: {
        select: {
          userId: true,
          conditionStatus: true,
          isWithinRadius: true,
          createdAt: true,
        },
      },
      aidDistributions: { select: { claimStatus: true } },
    },
  });

  if (!program) return null;

  const evaluation = evaluateRealityGap({
    programType: program.programType,
    targetVolume: program.targetVolume,
    unitLabel: program.unitLabel,
    unitCostBenchmark: program.unitCostBenchmark,
    budgetAllocated: program.budgetAllocated,
    budgetDisbursed: program.budgetDisbursed,
    officialProgressPct: program.officialProgressPct,
    startDate: program.startDate,
    endDate: program.endDate,
    handoverDate: program.handoverDate,
    officialUpdates: program.officialUpdates,
    citizenVerifications: program.citizenVerifications,
    aidDistributions: program.aidDistributions,
  });

  await prisma.$transaction([
    prisma.program.update({
      where: { id: programId },
      data: {
        realityGapScore: evaluation.score,
        verificationStatus: evaluation.status,
      },
    }),
    prisma.gapAlert.deleteMany({ where: { programId } }),
    ...(evaluation.alerts.length > 0
      ? [
          prisma.gapAlert.createMany({
            data: evaluation.alerts.map((alert) => ({
              programId,
              ruleCode: alert.ruleCode,
              severity: alert.severity,
              scoreWeight: alert.scoreWeight,
              explanation: alert.explanation,
            })),
          }),
        ]
      : []),
  ]);

  return evaluation;
}
