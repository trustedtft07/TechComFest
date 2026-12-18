import { ScorecardChart } from "@/components/scorecard/ScorecardChart";
import { RingChart } from "@/components/ui/RingChart";
import { cleanDisplayName } from "@/lib/format";
import { MATCH_TARGET_PCT, type RankedAgency } from "@/lib/scorecard";

type ScorecardComparisonProps = {
  agencies: RankedAgency[];
  averagePct: number;
};

function AverageCard({ agencies, averagePct }: ScorecardComparisonProps) {
  const needsAttention = agencies.filter(
    ({ matchPct }) => matchPct < MATCH_TARGET_PCT,
  );
  const watchlist = agencies
    .filter(({ postHandoverDecayCount }) => postHandoverDecayCount > 0)
    .sort((a, b) => b.postHandoverDecayCount - a.postHandoverDecayCount)
    .slice(0, 3);
  const onTarget = averagePct >= MATCH_TARGET_PCT;

  return (
    <aside className="flex flex-col gap-[18px] rounded-tl-[80px] rounded-tr-[28px] sm:rounded-tl-[120px] rounded-br-[28px] rounded-bl-[28px] bg-biru-tua p-6 text-white sm:p-9 lg:w-[420px] lg:shrink-0">
      <p className="text-sm font-bold tracking-[1.4px] opacity-70">
        RATA-RATA REALISASI
      </p>
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:gap-5 sm:text-left">
        <RingChart
          value={averagePct}
          label={`Rata-rata realisasi ${Math.round(averagePct)} persen`}
          size={150}
          tone="kunyit"
          onDark
        >
          <span className="text-[45px] font-extrabold tabular-nums">
            {Math.round(averagePct)}%
          </span>
        </RingChart>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <p className="font-serif text-xl font-bold">
            {onTarget ? "Mencapai" : "Di bawah"} target {MATCH_TARGET_PCT}%
          </p>
          <p className="text-[15px] leading-[1.45] opacity-85 tabular-nums">
            {needsAttention.length} dari {agencies.length} instansi perlu
            pengawasan lebih.
          </p>
        </div>
      </div>
      {watchlist.length > 0 && (
        <>
          <div className="h-px bg-biru-langit opacity-35" />
          <h3 className="text-lg font-bold text-kunyit">Perlu pengawasan</h3>
          <ul className="flex flex-col gap-[18px]">
            {watchlist.map((agency) => (
              <li
                key={agency.agencyId}
                className="flex items-center justify-between gap-3 rounded-[14px] bg-biru-indigo px-4 py-3.5"
              >
                <span className="text-base font-bold">
                  {cleanDisplayName(agency.agencyName)}
                </span>
                <span className="shrink-0 rounded-xl bg-bata px-3 py-[5px] text-[13px] font-bold tabular-nums">
                  {agency.postHandoverDecayCount} kasus
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </aside>
  );
}

export function ScorecardComparison({
  agencies,
  averagePct,
}: ScorecardComparisonProps) {
  return (
    <section className="page-x flex flex-col gap-8 overflow-x-clip bg-latar pt-14 pb-16 lg:flex-row lg:gap-10 lg:pt-20 lg:pb-28">
      <div className="flex min-w-0 flex-1 flex-col gap-5 rounded-[28px] border-[1.5px] border-garis-tegas bg-white p-5 sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex max-w-[520px] flex-col gap-1">
            <h2 className="font-serif text-2xl leading-[1.2] font-bold text-biru-tua sm:text-[28px]">
              Instansi mana yang wujud fisiknya paling sesuai dengan dana cair?
            </h2>
            <p className="text-base text-teks-redup">
              Garis putus-putus menandai batas minimal target {MATCH_TARGET_PCT}%.
            </p>
          </div>
          <ul className="flex flex-wrap gap-4 text-sm font-medium text-teks sm:flex-col sm:gap-1.5 sm:text-[15px]">
            <li className="flex items-center gap-2">
              <span className="size-3 rounded-full bg-biru-utama" />
              {MATCH_TARGET_PCT}% ke atas
            </li>
            <li className="flex items-center gap-2">
              <span className="size-3 rounded-full bg-kunyit-tua" />
              Di bawah {MATCH_TARGET_PCT}%
            </li>
          </ul>
        </div>
        <ScorecardChart agencies={agencies} />
        <ul className="sr-only">
          {agencies.map((agency) => (
            <li key={agency.agencyId}>
              {cleanDisplayName(agency.agencyName)}: {Math.round(agency.matchPct)}% sesuai (
              {agency.verifiedCount} dari {agency.totalPrograms} program,{" "}
              {agency.postHandoverDecayCount} rusak dini)
            </li>
          ))}
        </ul>
      </div>
      <AverageCard agencies={agencies} averagePct={averagePct} />
    </section>
  );
}
