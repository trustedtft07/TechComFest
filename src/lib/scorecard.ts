import { deriveVerificationStatus } from "@/lib/reality-gap";
import type {
  AgencyScorecardDto,
  ProgramSummaryDto,
  ProgramType,
  VerificationStatus,
} from "@/types";

export const MATCH_TARGET_PCT = 80;

export type RankedAgency = AgencyScorecardDto & {
  rank: number;
  matchPct: number;
  programTypes: ProgramType[];
};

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

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function getAgencyMatchPct({
  verifiedCount,
  totalPrograms,
}: Pick<AgencyScorecardDto, "verifiedCount" | "totalPrograms">): number {
  return totalPrograms ? (verifiedCount / totalPrograms) * 100 : 0;
}

export function rankAgencies(
  scorecard: AgencyScorecardDto[],
  programs: ProgramSummaryDto[],
): RankedAgency[] {
  const typesByAgency = new Map<string, Set<ProgramType>>();
  for (const { agency, programType } of programs) {
    typesByAgency.set(
      agency.id,
      (typesByAgency.get(agency.id) ?? new Set()).add(programType),
    );
  }

  return scorecard
    .map((agency) => ({
      ...agency,
      matchPct: getAgencyMatchPct(agency),
      programTypes: [...(typesByAgency.get(agency.agencyId) ?? [])],
    }))
    .sort(
      (a, b) => b.matchPct - a.matchPct || a.agencyName.localeCompare(b.agencyName),
    )
    .map((agency, index) => ({ ...agency, rank: index + 1 }));
}

export function buildContractorScorecard(
  programs: ProgramSummaryDto[],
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
      const averageGapScore = roundOneDecimal(bucket.scoreSum / bucket.totalPrograms);
      return {
        contractorName: bucket.contractorName,
        agencies: Array.from(bucket.agencies).sort(),
        totalPrograms: bucket.totalPrograms,
        verifiedCount: bucket.verifiedCount,
        needsReviewCount: bucket.needsReviewCount,
        anomalyCount: bucket.anomalyCount,
        verifiedPct: roundOneDecimal(
          (bucket.verifiedCount / bucket.totalPrograms) * 100,
        ),
        totalBudgetAllocated: bucket.totalBudgetAllocated,
        averageGapScore,
        riskStatus: deriveVerificationStatus(averageGapScore),
      };
    })
    .sort(
      (left, right) =>
        right.averageGapScore - left.averageGapScore ||
        right.totalPrograms - left.totalPrograms ||
        left.contractorName.localeCompare(right.contractorName, "id"),
    );
}
