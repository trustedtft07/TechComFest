import { ClaimFlow } from "@/components/claim/ClaimFlow";
import { ClaimHero } from "@/components/claim/ClaimHero";
import { DistributionMonitor } from "@/components/claim/DistributionMonitor";
import { Reveal } from "@/components/ui/Reveal";
import { fetchApi } from "@/lib/api";
import type { ProgramDetailResponse, ProgramListResponse } from "@/types";

export const dynamic = "force-dynamic";

async function loadFeaturedAidProgram() {
  const { programs } = await fetchApi<ProgramListResponse>("/api/programs?type=aid&sort=budget_desc");
  const featured = programs
    .filter(({ aidSummary }) => aidSummary)
    .sort((a, b) => (b.aidSummary?.totalPackages ?? 0) - (a.aidSummary?.totalPackages ?? 0))[0];
  if (!featured) return null;
  return (await fetchApi<ProgramDetailResponse>(`/api/programs/${featured.id}`)).program;
}

type ClaimPageProps = {
  searchParams: Promise<{ code?: string }>;
};

export default async function ClaimPage({ searchParams }: ClaimPageProps) {
  const [{ code }, program] = await Promise.all([
    searchParams,
    loadFeaturedAidProgram(),
  ]);

  const sampleDistribution =
    program?.aidDistributions.find((item) => item.claimStatus === "unclaimed") ??
    program?.aidDistributions[0] ??
    null;

  return (
    <>
      <ClaimHero
        monitoredPackages={program?.aidSummary?.totalPackages ?? 0}
        sampleCoupon={
          program && sampleDistribution
            ? {
                programTitle: program.title,
                claimCode: sampleDistribution.claimCode,
                recipientMasked: sampleDistribution.recipientMasked,
                regionSubarea: sampleDistribution.regionSubarea,
                unitValue: program.actualUnitCost,
              }
            : null
        }
      />
      <Reveal>
        <ClaimFlow initialCode={typeof code === "string" ? code : undefined} />
      </Reveal>
      {program && (
        <Reveal>
          <DistributionMonitor program={program} />
        </Reveal>
      )}
    </>
  );
}
