import { AgencyReport } from "@/components/home/AgencyReport";
import { Anomalies } from "@/components/home/Anomalies";
import { CtaBanner } from "@/components/home/CtaBanner";
import { Hero } from "@/components/home/Hero";
import { Method } from "@/components/home/Method";
import { QuickMenu } from "@/components/home/QuickMenu";
import { Stats } from "@/components/home/Stats";
import { TopPrograms } from "@/components/home/TopPrograms";
import { TwoTracks } from "@/components/home/TwoTracks";
import { fetchApi } from "@/lib/api";
import { getProgramGap, getProgramPhotoUrl } from "@/lib/program-view";
import type { ProgramDetailResponse, ProgramListResponse, ScorecardResponse } from "@/types";

const ANOMALY_LIMIT = 4;
const TOP_PROGRAM_LIMIT = 6;
const REPORT_LIMIT = 3;

export default async function HomePage() {
  const [{ overview, programs }, { scorecard }] = await Promise.all([
    fetchApi<ProgramListResponse>("/api/programs?sort=budget_desc"),
    fetchApi<ScorecardResponse>("/api/scorecard"),
  ]);

  const topPrograms = programs.slice(0, TOP_PROGRAM_LIMIT);
  const details = await Promise.all(
    topPrograms.map(({ id }) => fetchApi<ProgramDetailResponse>(`/api/programs/${id}`))
  );
  const topItems = topPrograms.map((program, index) => ({
    program,
    photoUrl: getProgramPhotoUrl(program, details[index].program),
  }));

  const biggestGaps = [...programs]
    .sort((a, b) => getProgramGap(b).gapPoints - getProgramGap(a).gapPoints)
    .slice(0, ANOMALY_LIMIT);

  const bestAgencies = scorecard
    .filter(({ totalPrograms }) => totalPrograms > 0)
    .sort((a, b) => b.verifiedCount / b.totalPrograms - a.verifiedCount / a.totalPrograms)
    .slice(0, REPORT_LIMIT);

  const answeredCount = scorecard.reduce((sum, agency) => sum + agency.clarificationTotal, 0);

  return (
    <>
      <Hero totalPrograms={overview.totalPrograms} />
      <QuickMenu />
      <TwoTracks infrastructureCount={overview.infrastructureCount} aidCount={overview.aidCount} />
      <Anomalies programs={biggestGaps} />
      <Stats overview={overview} answeredCount={answeredCount} />
      <TopPrograms totalPrograms={overview.totalPrograms} items={topItems} />
      <Method />
      <AgencyReport agencies={bestAgencies} />
      <CtaBanner />
    </>
  );
}
