import type { Metadata } from "next";
import { ExploreHeader } from "@/components/explore/ExploreHeader";
import { FilterPanel, type ExploreFilters } from "@/components/explore/FilterPanel";
import { ProgramExplorer } from "@/components/explore/ProgramExplorer";
import { fetchApi } from "@/lib/api";
import type { ProgramListResponse } from "@/types";

export const metadata: Metadata = { title: "Jelajah dan Peta Program" };

const FILTER_KEYS = ["search", "region", "type", "status", "agencyId"] as const;

type JelajahPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function JelajahPage({ searchParams }: JelajahPageProps) {
  const params = await searchParams;
  const filters: ExploreFilters = {};
  const query = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = params[key];
    if (typeof value === "string" && value) {
      filters[key] = value;
      query.set(key, value);
    }
  }

  const [filtered, all] = await Promise.all([
    fetchApi<ProgramListResponse>(`/api/programs?${query}`),
    query.size > 0 ? fetchApi<ProgramListResponse>("/api/programs") : null,
  ]);
  const regions = [...new Set((all ?? filtered).programs.map((program) => program.regionName))].sort();

  return (
    <ProgramExplorer
      key={query.toString()}
      programs={filtered.programs}
      header={<ExploreHeader overview={filtered.overview} />}
      filters={<FilterPanel filters={filters} regions={regions} />}
    />
  );
}
