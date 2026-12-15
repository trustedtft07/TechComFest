import { cn } from "@/lib/cn";
import type { PublicImpactOverviewDto } from "@/types";

export function ExploreHeader({ overview }: { overview: PublicImpactOverviewDto }) {
  const counters = [
    { value: overview.totalPrograms, label: "program", tone: "text-biru-utama" },
    { value: overview.needsReviewCount + overview.anomalyCount, label: "perlu diperiksa", tone: "text-bata" },
    { value: overview.verifiedCount, label: "sesuai target", tone: "text-biru-utama" },
  ];

  return (
    <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
      <div className="flex max-w-[760px] flex-col gap-2.5">
        <h1 className="font-serif text-[32px] font-bold text-biru-tua sm:text-[44px]">
          Jelajah dan peta program
        </h1>
        <p className="text-base text-teks-redup">
          Temukan proyek dan bantuan di sekitarmu, lalu lihat apakah dana yang cair sudah
          sebanding dengan wujud di lapangan.
        </p>
      </div>
      <dl className="flex gap-3">
        {counters.map(({ value, label, tone }) => (
          <div
            key={label}
            className="flex flex-col items-center gap-0.5 rounded-[18px] border border-garis bg-white px-[22px] py-3.5"
          >
            <dt className="sr-only">{label}</dt>
            <dd className={cn("text-[28px] leading-normal font-extrabold", tone)}>{value}</dd>
            <span aria-hidden="true" className="text-xs font-medium whitespace-nowrap text-teks-redup">
              {label}
            </span>
          </div>
        ))}
      </dl>
    </div>
  );
}
