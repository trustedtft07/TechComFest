import Image from "next/image";
import { RingChart } from "@/components/ui/RingChart";
import { cn } from "@/lib/cn";
import { MATCH_TARGET_PCT, type RankedAgency } from "@/lib/scorecard";

type ScorecardComparisonProps = {
  agencies: RankedAgency[];
  averagePct: number;
};

function AgencyBar({ agency }: { agency: RankedAgency }) {
  const onTarget = agency.matchPct >= MATCH_TARGET_PCT;
  const decay = agency.postHandoverDecayCount;

  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 sm:flex">
      <span
        className={cn(
          "hidden size-12 shrink-0 items-center justify-center rounded-[14px] sm:flex",
          onTarget ? "bg-biru-muda" : "bg-anomali-latar",
        )}
      >
        <Image
          src={
            onTarget
              ? "/images/rapor/ikon-gedung.svg"
              : "/images/rapor/ikon-gedung-bata.svg"
          }
          alt=""
          width={24}
          height={24}
        />
      </span>
      <div className="order-1 flex flex-col gap-0.5 sm:order-none sm:w-[150px] sm:shrink-0">
        <p className="text-[17px] leading-normal font-bold text-biru-tua">
          {agency.agencyName}
        </p>
        <p
          className={cn(
            "hidden text-[13px] font-medium sm:block",
            decay > 0 ? "text-bata" : "text-teks-redup",
          )}
        >
          {decay} rusak dini
        </p>
      </div>
      <div
        role="progressbar"
        aria-label={`Realisasi ${agency.agencyName}`}
        aria-valuenow={Math.round(agency.matchPct)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="relative order-3 col-span-2 h-4 rounded-[10px] bg-biru-muda sm:order-none sm:col-auto sm:h-5 sm:min-w-[140px] sm:flex-1"
      >
        <div
          className={cn(
            "animate-bar h-full rounded-[10px]",
            onTarget ? "bg-biru-utama" : "bg-kunyit",
          )}
          style={{ width: `${agency.matchPct}%` }}
        />
        <span
          className="absolute -top-1.5 h-8 w-0.5 bg-biru-tua"
          style={{ left: `${MATCH_TARGET_PCT}%` }}
        />
      </div>
      <p
        className={cn(
          "order-2 text-xl font-extrabold sm:order-none sm:w-16 sm:shrink-0 sm:text-[26px]",
          onTarget ? "text-biru-utama" : "text-bata",
        )}
      >
        {Math.round(agency.matchPct)}%
      </p>
    </li>
  );
}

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
          <span className="text-[45px] font-extrabold">
            {Math.round(averagePct)}%
          </span>
        </RingChart>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <p className="font-serif text-xl font-bold">
            {onTarget ? "Mencapai" : "Di bawah"} target {MATCH_TARGET_PCT}%
          </p>
          <p className="text-[15px] leading-[1.45] opacity-85">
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
                <span className="text-base font-bold">{agency.agencyName}</span>
                <span className="shrink-0 rounded-xl bg-bata px-3 py-[5px] text-[13px] font-bold">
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
    <section className="page-x flex flex-col gap-6 bg-latar pt-10 pb-12 lg:flex-row lg:gap-8 lg:pt-14 lg:pb-24">
      <div className="flex min-w-0 flex-1 flex-col gap-[18px] rounded-[28px] border-[1.5px] border-garis-tegas bg-white p-6 sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-serif text-[30px] font-bold text-biru-tua">
              Realisasi per instansi
            </h2>
            <p className="text-base text-teks-redup">
              Garis tegak menandai batas {MATCH_TARGET_PCT}%.
            </p>
          </div>
          <ul className="flex gap-4 text-[15px] font-medium text-teks sm:flex-col sm:gap-1.5">
            <li className="flex items-center gap-2">
              <span className="size-3 rounded-full bg-biru-utama" />
              {MATCH_TARGET_PCT}% ke atas
            </li>
            <li className="flex items-center gap-2">
              <span className="size-3 rounded-full bg-kunyit" />
              Di bawah {MATCH_TARGET_PCT}%
            </li>
          </ul>
        </div>
        <ul className="flex flex-col gap-[18px]">
          {agencies.map((agency) => (
            <AgencyBar key={agency.agencyId} agency={agency} />
          ))}
        </ul>
      </div>
      <AverageCard agencies={agencies} averagePct={averagePct} />
    </section>
  );
}
