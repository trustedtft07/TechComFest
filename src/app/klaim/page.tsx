import type { Metadata } from "next";
import { ClaimFlow } from "@/components/claim/ClaimFlow";
import { ClaimHero } from "@/components/claim/ClaimHero";
import { DistributionMonitor } from "@/components/claim/DistributionMonitor";
import { fetchApi } from "@/lib/api";
import type { ProgramDetailResponse, ProgramListResponse } from "@/types";

export const metadata: Metadata = { title: "Klaim Bantuan" };

async function loadFeaturedAidProgram() {
  const { programs } = await fetchApi<ProgramListResponse>("/api/programs?type=aid&sort=budget_desc");
  const featured = programs
    .filter(({ aidSummary }) => aidSummary)
    .sort((a, b) => (b.aidSummary?.totalPackages ?? 0) - (a.aidSummary?.totalPackages ?? 0))[0];
  if (!featured) return null;
  return (await fetchApi<ProgramDetailResponse>(`/api/programs/${featured.id}`)).program;
}

export default async function ClaimPage() {
  const program = await loadFeaturedAidProgram();

  return (
    <>
      <ClaimHero monitoredPackages={program?.aidSummary?.totalPackages ?? 0} />
      <ClaimFlow />
      {program && <DistributionMonitor program={program} />}
    </>
  );
}
