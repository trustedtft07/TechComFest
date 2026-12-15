import Image from "next/image";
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
    { value: `Rp ${budget.amount}`, unit: budget.unit, note: "total anggaran dipantau" },
    {
      value: String(overview.totalPrograms),
      unit: "program",
      note: `${overview.infrastructureCount} infrastruktur dan ${overview.aidCount} bantuan`,
    },
    {
      value: String(overview.needsReviewCount + overview.anomalyCount),
      unit: "temuan",
      note: "perlu diperiksa",
    },
    { value: String(answeredCount), unit: "jawaban", note: "sudah diberikan instansi" },
  ];

  return (
    <section className="page-x relative flex flex-col items-center gap-11 overflow-hidden py-[88px] text-center">
      <Image src="/images/hero.jpg" alt="" fill sizes="100vw" className="-z-20 object-cover" />
      <div className="absolute inset-0 -z-10 bg-biru-tua/90" />
      <div className="flex flex-col gap-2.5">
        <h2 className="font-serif text-[40px] leading-[1.12] font-bold tracking-[-0.4px] text-white">
          SaksiDana dalam angka
        </h2>
        <p className="leading-[1.4] text-biru-muda">
          Dataset Simulasi, diperbarui untuk keperluan demonstrasi
        </p>
      </div>
      <dl className="grid w-full gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ value, unit, note }, index) => (
          <div
            key={note}
            className={`flex flex-col items-center gap-2 bg-white px-7 py-[30px] ${CARD_RADII[index % 2]}`}
          >
            <dt className="flex flex-col items-center gap-0.5 whitespace-nowrap">
              <span className="text-5xl leading-none font-extrabold tracking-[-1.68px] text-biru-utama sm:text-[56px]">
                {value}
              </span>
              <span className="text-xl leading-[1.4] font-semibold text-biru-indigo">{unit}</span>
            </dt>
            <dd className="text-[15px] leading-[1.4] text-teks-redup">{note}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
