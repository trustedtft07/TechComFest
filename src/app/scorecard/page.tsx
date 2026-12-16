import type { Metadata } from "next";
import { AgencyRecapTable } from "@/components/scorecard/AgencyRecapTable";
import { ContractorRecapSection } from "@/components/scorecard/ContractorRecapSection";
import { ScorecardComparison } from "@/components/scorecard/ScorecardComparison";
import { ScorecardHero } from "@/components/scorecard/ScorecardHero";
import { ScorecardMethod } from "@/components/scorecard/ScorecardMethod";
import { fetchApi } from "@/lib/api";
import { buildContractorScorecard, rankAgencies } from "@/lib/scorecard";
import type { ProgramListResponse, ScorecardResponse } from "@/types";

export const metadata: Metadata = { title: "Rapor Instansi" };
export const dynamic = "force-dynamic";

export default async function ScorecardPage() {
  const [{ scorecard }, { overview, programs }] = await Promise.all([
    fetchApi<ScorecardResponse>("/api/scorecard"),
    fetchApi<ProgramListResponse>("/api/programs"),
  ]);
  const agencies = rankAgencies(scorecard, programs);
  const contractors = buildContractorScorecard(programs);
  const averagePct = agencies.length ? agencies.reduce((sum, { matchPct }) => sum + matchPct, 0) / agencies.length : 0;
  const totals = {
    agencyCount: agencies.length,
    programCount: overview.totalPrograms,
    averagePct,
    decayCount: agencies.reduce((sum, { postHandoverDecayCount }) => sum + postHandoverDecayCount, 0),
  };

  return (
    <>
      <ScorecardHero agencies={agencies} totals={totals} />
      <ScorecardComparison agencies={agencies} averagePct={averagePct} />
      <AgencyRecapTable agencies={agencies} />
      <ContractorRecapSection contractors={contractors} />
      <ScorecardMethod />
    </>
  );
}
