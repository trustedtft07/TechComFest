import { ExploreHeader } from "@/components/explore/ExploreHeader";
import { FilterPanel, type ExploreFilters } from "@/components/explore/FilterPanel";
import { ProgramExplorer } from "@/components/explore/ProgramExplorer";
import { fetchApi } from "@/lib/api";
import type { ProgramListResponse } from "@/types";

export const dynamic = "force-dynamic";

const FILTER_KEYS = ["search", "region", "type", "category", "status", "sort", "agencyId"] as const;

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
  const sourcePrograms = (all ?? filtered).programs;
  const regions = [...new Set(sourcePrograms.map((program) => program.regionName))].sort();
  const categories = [...new Set(sourcePrograms.map((program) => program.category))].sort();
  const activeAgencyName = filters.agencyId
    ? sourcePrograms.find((program) => program.agency.id === filters.agencyId)?.agency.name
    : undefined;

  const hasActiveFilter = Boolean(
    filters.search ||
      filters.region ||
      filters.type ||
      filters.category ||
      filters.status ||
      filters.agencyId,
  );

  return (
    <ProgramExplorer
      key={query.toString()}
      programs={filtered.programs}
      hasActiveFilter={hasActiveFilter}
      header={<ExploreHeader overview={filtered.overview} />}
      filters={
        <FilterPanel
          filters={filters}
          regions={regions}
          categories={categories}
          activeAgencyName={activeAgencyName}
        />
      }
    />
  );
}
