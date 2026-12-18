import type { Prisma, ProgramType, VerificationStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { evaluateRealityGap, type RealityGapEvaluation } from "@/lib/reality-gap";
import type {
  AgencyScorecardDto,
  AidSummaryDto,
  ClarificationDto,
  ProgramDetailDto,
  ProgramListResponse,
  ProgramSummaryDto,
  PublicImpactOverviewDto,
} from "@/types";

export const PROGRAM_SUMMARY_INCLUDE = {
  agency: true,
  gapAlerts: true,
  officialUpdates: {
    select: {
      photoUrl: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 1,
  },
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
    latestPhotoUrl: row.officialUpdates[0]?.photoUrl ?? null,
    latestUpdateAt: row.officialUpdates[0]?.createdAt.toISOString() ?? null,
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
    latestPhotoUrl: row.officialUpdates[0]?.photoUrl ?? null,
    latestUpdateAt: row.officialUpdates[0]?.createdAt.toISOString() ?? null,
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
      reporterName: "Warga setempat (anonim)",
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

const VALID_PROGRAM_TYPES = new Set<ProgramType>(["infrastructure", "aid"]);
const VALID_STATUSES = new Set<VerificationStatus>([
  "verified",
  "needs_review",
  "anomaly",
]);

function resolveProgramOrderBy(sort: string | null): Prisma.ProgramOrderByWithRelationInput[] {
  if (sort === "budget_desc") return [{ budgetAllocated: "desc" }, { createdAt: "desc" }];
  if (sort === "recent") return [{ createdAt: "desc" }];
  return [{ realityGapScore: "desc" }, { createdAt: "desc" }];
}

function matchesProgramSearch(
  row: {
    code: string;
    title: string;
    regionName: string;
    category: string;
    contractorOrDistributor: string;
    agency: { name: string };
  },
  query: string,
): boolean {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;

  const codeLower = row.code.toLowerCase();
  const fields = [
    codeLower,
    row.title.toLowerCase(),
    row.regionName.toLowerCase(),
    row.category.toLowerCase(),
    row.contractorOrDistributor.toLowerCase(),
    row.agency.name.toLowerCase(),
  ];

  return tokens.every((token) => {
    if (codeLower.includes(token)) return true;
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const wordStart = new RegExp(`(?:^|[\\s\\-/&(),.])${escaped}`, "i");
    return fields.some((field) => wordStart.test(field));
  });
}

export async function listProgramsWithOverview(
  searchParams: URLSearchParams
): Promise<ProgramListResponse> {
  const typeParam = searchParams.get("type");
  const statusParam = searchParams.get("status");
  const category = searchParams.get("category")?.trim().slice(0, 80);
  const agencyId = searchParams.get("agencyId")?.trim().slice(0, 80);
  const region = searchParams.get("region")?.trim().slice(0, 100);
  const search = searchParams.get("search")?.trim().slice(0, 100);
  const sort = searchParams.get("sort");

  const where: Prisma.ProgramWhereInput = {};

  if (typeParam && VALID_PROGRAM_TYPES.has(typeParam as ProgramType)) {
    where.programType = typeParam as ProgramType;
  }
  if (statusParam && VALID_STATUSES.has(statusParam as VerificationStatus)) {
    where.verificationStatus = statusParam as VerificationStatus;
  }
  if (category) where.category = { equals: category, mode: "insensitive" };
  if (agencyId) where.agencyId = agencyId;
  if (region) where.regionName = { contains: region, mode: "insensitive" };
  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { code: { contains: search, mode: "insensitive" } },
      { regionName: { contains: search, mode: "insensitive" } },
      { category: { contains: search, mode: "insensitive" } },
      { contractorOrDistributor: { contains: search, mode: "insensitive" } },
      { agency: { name: { contains: search, mode: "insensitive" } } },
    ];
  }

  const rawRows = await prisma.program.findMany({
    where,
    include: PROGRAM_SUMMARY_INCLUDE,
    orderBy: resolveProgramOrderBy(sort),
  });
  const rows = search
    ? rawRows.filter((row) => matchesProgramSearch(row, search))
    : rawRows;

  const overview = buildImpactOverview(
    rows.map((row) => ({
      programType: row.programType,
      budgetAllocated: row.budgetAllocated,
      budgetDisbursed: row.budgetDisbursed,
      verificationStatus: row.verificationStatus,
      clarificationCount: row._count.clarifications,
    }))
  );

  return {
    overview,
    programs: rows.map(mapProgramToSummary),
  };
}

export async function getProgramDetailById(id: string): Promise<ProgramDetailDto | null> {
  const program = await prisma.program.findUnique({
    where: { id },
    include: PROGRAM_DETAIL_INCLUDE,
  });
  return program ? mapProgramToDetail(program) : null;
}

export async function getAgencyScorecard(): Promise<AgencyScorecardDto[]> {
  const agencies = await prisma.agency.findMany({
    include: {
      programs: {
        include: {
          gapAlerts: { select: { ruleCode: true } },
        },
      },
      clarifications: {
        select: { auditorDecision: true },
      },
    },
    orderBy: { name: "asc" },
  });

  return agencies
    .map((agency) => {
      const totalPrograms = agency.programs.length;
      let verifiedCount = 0;
      let needsReviewCount = 0;
      let anomalyCount = 0;
      let postHandoverDecayCount = 0;
      let scoreSum = 0;

      for (const program of agency.programs) {
        scoreSum += program.realityGapScore;
        if (program.verificationStatus === "verified") verifiedCount += 1;
        else if (program.verificationStatus === "needs_review") needsReviewCount += 1;
        else anomalyCount += 1;

        if (program.gapAlerts.some((a) => a.ruleCode === "POST_HANDOVER_DECAY")) {
          postHandoverDecayCount += 1;
        }
      }

      const clarificationResolvedCount = agency.clarifications.filter(
        (c) => c.auditorDecision !== "pending"
      ).length;

      return {
        agencyId: agency.id,
        agencyName: agency.name,
        region: agency.region,
        agencyType: agency.agencyType,
        totalPrograms,
        verifiedCount,
        needsReviewCount,
        anomalyCount,
        postHandoverDecayCount,
        clarificationTotal: agency.clarifications.length,
        clarificationResolvedCount,
        averageGapScore:
          totalPrograms > 0 ? roundOneDecimal(scoreSum / totalPrograms) : 0,
      };
    })
    .sort((a, b) => a.averageGapScore - b.averageGapScore);
}
