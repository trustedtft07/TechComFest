import type { AgencyScorecardDto, ProgramSummaryDto, ProgramType } from "@/types";

export const MATCH_TARGET_PCT = 80;

export type RankedAgency = AgencyScorecardDto & {
  rank: number;
  matchPct: number;
  programTypes: ProgramType[];
};

export function getAgencyMatchPct({ verifiedCount, totalPrograms }: Pick<AgencyScorecardDto, "verifiedCount" | "totalPrograms">): number {
  return totalPrograms ? (verifiedCount / totalPrograms) * 100 : 0;
}

export function rankAgencies(scorecard: AgencyScorecardDto[], programs: ProgramSummaryDto[]): RankedAgency[] {
  const typesByAgency = new Map<string, Set<ProgramType>>();
  for (const { agency, programType } of programs) {
    typesByAgency.set(agency.id, (typesByAgency.get(agency.id) ?? new Set()).add(programType));
  }

  return scorecard
    .map((agency) => ({
      ...agency,
      matchPct: getAgencyMatchPct(agency),
      programTypes: [...(typesByAgency.get(agency.agencyId) ?? [])],
    }))
    .sort((a, b) => b.matchPct - a.matchPct || a.agencyName.localeCompare(b.agencyName))
    .map((agency, index) => ({ ...agency, rank: index + 1 }));
}
