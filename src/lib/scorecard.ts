import type { GovernancePreviewProgram } from "@/lib/governance-preview";
import { deriveVerificationStatus } from "@/lib/reality-gap";
import type { AgencyScorecardDto, ProgramSummaryDto, VerificationStatus } from "@/types";

export type AgencySortKey =
  | "verified_desc"
  | "gap_desc"
  | "decay_desc"
  | "clarification_desc";

export interface ContractorScorecardRow {
  contractorName: string;
  agencies: string[];
  totalPrograms: number;
  verifiedCount: number;
  needsReviewCount: number;
  anomalyCount: number;
  verifiedPct: number;
  totalBudgetAllocated: number;
  averageGapScore: number;
  riskStatus: VerificationStatus;
}

export interface ScorecardOverviewMetrics {
  agencyCount: number;
  totalPrograms: number;
  totalVerified: number;
  overallVerifiedPct: number;
  totalPostHandoverDecay: number;
  clarificationTotal: number;
  clarificationResolved: number;
  overallClarificationPct: number;
  averageGapScore: number;
}

export function roundScoreMetric(value: number): number {
  return Math.round(value * 10) / 10;
}

export function computeVerifiedPct(verifiedCount: number, totalPrograms: number): number {
  if (totalPrograms <= 0) return 0;
  return roundScoreMetric((verifiedCount / totalPrograms) * 100);
}

export function computeClarificationResolutionPct(
  resolvedCount: number,
  total: number
): number {
  if (total <= 0) return 0;
  return roundScoreMetric((resolvedCount / total) * 100);
}

export function shortenLabel(name: string, maxLength = 22): string {
  const clean = name
    .replace(/\s*\[Simulasi\]\s*/gi, "")
    .replace(/\bKab\.\s+/gi, "")
    .replace(/\bDinas\s+/gi, "Din. ")
    .trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 3).trimEnd()}...`;
}

export function sortAgencyScorecards(
  items: AgencyScorecardDto[],
  sortBy: AgencySortKey
): AgencyScorecardDto[] {
  return [...items].sort((left, right) => {
    if (sortBy === "gap_desc") {
      return (
        right.averageGapScore - left.averageGapScore ||
        right.anomalyCount - left.anomalyCount
      );
    }
    if (sortBy === "decay_desc") {
      return (
        right.postHandoverDecayCount - left.postHandoverDecayCount ||
        right.averageGapScore - left.averageGapScore
      );
    }
    if (sortBy === "clarification_desc") {
      const rightPct = computeClarificationResolutionPct(
        right.clarificationResolvedCount,
        right.clarificationTotal
      );
      const leftPct = computeClarificationResolutionPct(
        left.clarificationResolvedCount,
        left.clarificationTotal
      );
      return rightPct - leftPct || right.clarificationTotal - left.clarificationTotal;
    }

    const rightVerified = computeVerifiedPct(right.verifiedCount, right.totalPrograms);
    const leftVerified = computeVerifiedPct(left.verifiedCount, left.totalPrograms);
    return rightVerified - leftVerified || left.averageGapScore - right.averageGapScore;
  });
}

export function buildContractorScorecard(
  programs: ProgramSummaryDto[]
): ContractorScorecardRow[] {
  const buckets = new Map<
    string,
    {
      contractorName: string;
      agencies: Set<string>;
      totalPrograms: number;
      verifiedCount: number;
      needsReviewCount: number;
      anomalyCount: number;
      totalBudgetAllocated: number;
      scoreSum: number;
    }
  >();

  for (const program of programs) {
    const name = program.contractorOrDistributor.trim();
    if (!name) continue;

    let bucket = buckets.get(name);
    if (!bucket) {
      bucket = {
        contractorName: name,
        agencies: new Set<string>(),
        totalPrograms: 0,
        verifiedCount: 0,
        needsReviewCount: 0,
        anomalyCount: 0,
        totalBudgetAllocated: 0,
        scoreSum: 0,
      };
      buckets.set(name, bucket);
    }

    bucket.agencies.add(program.agency.name);
    bucket.totalPrograms += 1;
    bucket.totalBudgetAllocated += program.budgetAllocated;
    bucket.scoreSum += program.realityGapScore;

    if (program.verificationStatus === "verified") bucket.verifiedCount += 1;
    else if (program.verificationStatus === "needs_review") bucket.needsReviewCount += 1;
    else bucket.anomalyCount += 1;
  }

  return Array.from(buckets.values())
    .map((bucket) => {
      const averageGapScore = roundScoreMetric(bucket.scoreSum / bucket.totalPrograms);
      return {
        contractorName: bucket.contractorName,
        agencies: Array.from(bucket.agencies).sort(),
        totalPrograms: bucket.totalPrograms,
        verifiedCount: bucket.verifiedCount,
        needsReviewCount: bucket.needsReviewCount,
        anomalyCount: bucket.anomalyCount,
        verifiedPct: computeVerifiedPct(bucket.verifiedCount, bucket.totalPrograms),
        totalBudgetAllocated: bucket.totalBudgetAllocated,
        averageGapScore,
        riskStatus: deriveVerificationStatus(averageGapScore),
      };
    })
    .sort(
      (left, right) =>
        right.averageGapScore - left.averageGapScore ||
        right.totalPrograms - left.totalPrograms
    );
}

export function buildPreviewScorecard(
  programs: GovernancePreviewProgram[]
): AgencyScorecardDto[] {
  const buckets = new Map<
    string,
    {
      agency: GovernancePreviewProgram["agency"];
      totalPrograms: number;
      verifiedCount: number;
      needsReviewCount: number;
      anomalyCount: number;
      postHandoverDecayCount: number;
      clarificationTotal: number;
      scoreSum: number;
    }
  >();

  for (const program of programs) {
    let bucket = buckets.get(program.agency.id);
    if (!bucket) {
      bucket = {
        agency: program.agency,
        totalPrograms: 0,
        verifiedCount: 0,
        needsReviewCount: 0,
        anomalyCount: 0,
        postHandoverDecayCount: 0,
        clarificationTotal: 0,
        scoreSum: 0,
      };
      buckets.set(program.agency.id, bucket);
    }

    bucket.totalPrograms += 1;
    bucket.scoreSum += program.realityGapScore;
    if (program.verificationStatus === "verified") bucket.verifiedCount += 1;
    else if (program.verificationStatus === "needs_review") bucket.needsReviewCount += 1;
    else bucket.anomalyCount += 1;

    if (program.alerts.some((alert) => alert.ruleCode === "POST_HANDOVER_DECAY")) {
      bucket.postHandoverDecayCount += 1;
    }
    if (program.pendingClarification) {
      bucket.clarificationTotal += 1;
    }
  }

  return Array.from(buckets.values())
    .map((bucket) => ({
      agencyId: bucket.agency.id,
      agencyName: bucket.agency.name,
      region: bucket.agency.region,
      agencyType: bucket.agency.agencyType,
      totalPrograms: bucket.totalPrograms,
      verifiedCount: bucket.verifiedCount,
      needsReviewCount: bucket.needsReviewCount,
      anomalyCount: bucket.anomalyCount,
      postHandoverDecayCount: bucket.postHandoverDecayCount,
      clarificationTotal: bucket.clarificationTotal,
      clarificationResolvedCount: 0,
      averageGapScore: roundScoreMetric(bucket.scoreSum / bucket.totalPrograms),
    }))
    .sort((left, right) => left.averageGapScore - right.averageGapScore);
}

export function computeScorecardSummary(
  agencies: AgencyScorecardDto[]
): ScorecardOverviewMetrics {
  let totalPrograms = 0;
  let totalVerified = 0;
  let totalPostHandoverDecay = 0;
  let clarificationTotal = 0;
  let clarificationResolved = 0;
  let weightedScoreSum = 0;

  for (const agency of agencies) {
    totalPrograms += agency.totalPrograms;
    totalVerified += agency.verifiedCount;
    totalPostHandoverDecay += agency.postHandoverDecayCount;
    clarificationTotal += agency.clarificationTotal;
    clarificationResolved += agency.clarificationResolvedCount;
    weightedScoreSum += agency.averageGapScore * agency.totalPrograms;
  }

  return {
    agencyCount: agencies.length,
    totalPrograms,
    totalVerified,
    overallVerifiedPct: computeVerifiedPct(totalVerified, totalPrograms),
    totalPostHandoverDecay,
    clarificationTotal,
    clarificationResolved,
    overallClarificationPct: computeClarificationResolutionPct(
      clarificationResolved,
      clarificationTotal
    ),
    averageGapScore:
      totalPrograms > 0 ? roundScoreMetric(weightedScoreSum / totalPrograms) : 0,
  };
}
