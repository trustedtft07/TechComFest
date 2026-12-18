import Image from "next/image";
import { CountUp } from "@/components/ui/CountUp";
import { splitRupiahCompact } from "@/lib/format";
import type { PublicImpactOverviewDto } from "@/types";

type StatsProps = {
  overview: PublicImpactOverviewDto;
  answeredCount: number;
};

const CARD_RADII = [
  "rounded-tl-[56px] rounded-tr-[24px] rounded-br-[56px] rounded-bl-[24px]",
  "rounded-tl-[24px] rounded-tr-[56px] rounded-br-[24px] rounded-bl-[56px]",
] as const;

export function Stats({ overview, answeredCount }: StatsProps) {
  const budget = splitRupiahCompact(overview.totalBudgetAllocated);
  const cards = [
    {
      value: `Rp ${budget.amount}`,
      unit: budget.unit,
      note: "total anggaran dipantau",
    },
    {
      value: <CountUp value={overview.totalPrograms} />,
      unit: "program",
      note: `${overview.infrastructureCount} infrastruktur dan ${overview.aidCount} bantuan`,
    },
    {
      value: (
        <CountUp value={overview.needsReviewCount + overview.anomalyCount} />
      ),
      unit: "temuan",
      note: "perlu diperiksa",
    },
    {
      value: <CountUp value={answeredCount} />,
      unit: "jawaban",
      note: "sudah diberikan instansi",
    },
  ];

  return (
    <section className="page-x relative flex flex-col items-start gap-10 overflow-hidden py-20 text-left sm:items-center sm:gap-14 sm:py-24 sm:text-center lg:py-32">
      <Image
        src="/images/hero.webp"
        alt=""
        fill
        sizes="100vw"
        className="-z-20 object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-biru-tua/90" />
      <div className="flex flex-col gap-2.5">
        <h2 className="font-serif text-[30px] leading-[1.12] font-bold tracking-[-0.4px] text-white sm:text-[40px]">
          SaksiDana dalam angka
        </h2>
        <p className="leading-[1.4] text-biru-muda">
          Ringkasan anggaran, temuan lapangan, dan tindak lanjut instansi
        </p>
      </div>
      <dl className="grid w-full grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {cards.map(({ value, unit, note }, index) => (
          <div
            key={note}
            className={`lift flex flex-col items-start gap-2 bg-white px-5 py-6 sm:items-center sm:px-7 sm:py-[30px] ${CARD_RADII[index % 2]}`}
          >
            <dt className="flex flex-wrap items-baseline gap-x-1.5 whitespace-nowrap sm:flex-col sm:items-center sm:gap-0.5">
              <span className="text-[28px] leading-none font-extrabold tracking-[-0.84px] tabular-nums text-biru-utama sm:text-[56px] sm:tracking-[-1.68px]">
                {value}
              </span>
              <span className="text-base leading-[1.4] font-semibold text-biru-indigo sm:text-xl">
                {unit}
              </span>
            </dt>
            <dd className="text-[15px] leading-[1.4] text-teks-redup">
              {note}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
