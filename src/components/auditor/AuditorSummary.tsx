import { PanelHero } from "@/components/panel/PanelHero";
import { CountUp } from "@/components/ui/CountUp";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { cn } from "@/lib/cn";
import { cleanDisplayName } from "@/lib/format";

export type AuditorStats = {
  anomalyCount: number;
  needsReviewCount: number;
  pendingCount: number;
  decidedCount: number;
  acceptedCount: number;
  caseCount: number;
  queueSize: number;
};

function share(part: number, whole: number): number {
  return whole ? (part / whole) * 100 : 0;
}

export function AuditorSummary({
  stats,
  title,
}: {
  stats: AuditorStats;
  title: string;
}) {
  const processedPct = share(stats.decidedCount, stats.caseCount);
  const acceptedPct = share(stats.acceptedCount, stats.caseCount);

  return (
    <>
      <PanelHero
        label="Panel Auditor"
        title={cleanDisplayName(title)}
        description="Antrean pemeriksaan otomatis, diurutkan dari skor celah realisasi tertinggi. Putuskan, lalu keputusanmu tercatat di jejak audit publik."
        aside={
          <dl className="grid w-full grid-cols-3 gap-2 font-bold text-white sm:flex sm:w-auto sm:gap-0">
            {[
              {
                value: stats.anomalyCount,
                label: "anomali aktif",
                accent: true,
              },
              {
                value: stats.needsReviewCount,
                label: "perlu cek",
                accent: false,
              },
              { value: stats.pendingCount, label: "menunggu", accent: false },
            ].map(({ value, label, accent }, index) => (
              <div
                key={label}
                className={cn(
                  "flex min-w-0 flex-col gap-1 px-2 sm:px-6 lg:px-8",
                  index > 0 && "border-l border-white/35",
                )}
              >
                <dd
                  className={cn(
                    "font-serif text-[44px] leading-none tabular-nums sm:text-[64px] lg:text-[80px]",
                    accent && "text-kunyit",
                  )}
                >
                  <CountUp value={value} />
                </dd>
                <dt className="text-sm font-semibold sm:text-[17px]">{label}</dt>
              </div>
            ))}
          </dl>
        }
      />

      <section className="page-x py-12 sm:py-16 lg:py-20">
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-0 lg:rounded-[28px] lg:border-[1.5px] lg:border-garis-tegas lg:bg-white">
          <div className="flex flex-col gap-1.5 rounded-2xl border-[1.5px] border-garis-tegas bg-white p-4 lg:rounded-none lg:border-y-0 lg:border-r-0 lg:border-l lg:border-garis lg:p-8 lg:first:border-l-0">
            <dd className="font-serif text-[32px] leading-none tabular-nums lg:text-[52px] font-bold text-biru-tua">
              {stats.decidedCount}/{stats.caseCount}
            </dd>
            <dt className="font-serif text-base font-bold text-biru-tua lg:text-lg">
              Klarifikasi sudah diputuskan
            </dt>
            <p className="text-[15px] font-semibold text-bata">
              {stats.pendingCount} klarifikasi menunggu
            </p>
          </div>
          <div className="flex flex-col gap-1.5 rounded-2xl border-[1.5px] border-garis-tegas bg-white p-4 lg:rounded-none lg:border-y-0 lg:border-r-0 lg:border-l lg:border-garis lg:p-8 lg:first:border-l-0">
            <dd className="font-serif text-[32px] leading-none tabular-nums lg:text-[52px] font-bold text-bata">
              <CountUp value={stats.anomalyCount} />
            </dd>
            <dt className="font-serif text-base font-bold text-biru-tua lg:text-lg">
              Anomali aktif
            </dt>
            <p className="text-[15px] text-teks-redup">Perlu keputusan audit</p>
          </div>
          {[
            { label: "Antrean diproses", value: processedPct, tone: "utama" },
            {
              label: "Temuan terverifikasi",
              value: acceptedPct,
              tone: "kunyit",
            },
          ].map(({ label, value, tone }) => (
            <div
              key={label}
              className="flex flex-col gap-1.5 rounded-2xl border-[1.5px] border-garis-tegas bg-white p-4 lg:rounded-none lg:border-y-0 lg:border-r-0 lg:border-l lg:border-garis lg:p-8 lg:first:border-l-0"
            >
              <dd className="font-serif text-[32px] leading-none tabular-nums lg:text-[52px] font-bold text-biru-tua">
                {Math.round(value)}%
              </dd>
              <dt className="font-serif text-base font-bold text-biru-tua lg:text-lg">
                {label}
              </dt>
              <ProgressBar
                value={value}
                label={label}
                tone={tone as "utama" | "kunyit"}
                heightClass="h-2.5"
                trackClass="bg-biru-muda"
                className="mt-1.5 rounded-md"
              />
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
