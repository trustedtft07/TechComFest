import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { CountUp } from "@/components/ui/CountUp";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { cn } from "@/lib/cn";
import { cleanDisplayName, currentPeriodLabel } from "@/lib/format";
import type { RankedAgency } from "@/lib/scorecard";

export type ScorecardTotals = {
  agencyCount: number;
  programCount: number;
  averagePct: number;
  decayCount: number;
};

const PODIUM_SLOTS = [
  { index: 1, height: "order-2 lg:order-none lg:h-[252px]", delay: 60 },
  { index: 0, height: "order-1 lg:order-none lg:h-[320px]", delay: 140 },
  { index: 2, height: "order-3 lg:order-none lg:h-[224px]", delay: 220 },
];

function Podium({ agencies }: { agencies: RankedAgency[] }) {
  const slots = PODIUM_SLOTS.filter(({ index }) => agencies[index]);

  return (
    <div className="flex w-full flex-col gap-3.5 lg:w-[498px] lg:shrink-0">
      <p className="animate-fade-up text-[17px] font-semibold text-kunyit">
        Papan peringkat ({currentPeriodLabel()})
      </p>
      <ol className="flex flex-col gap-3 lg:flex-row lg:items-end">
        {slots.map(({ index, height, delay }) => {
          const agency = agencies[index];
          const leading = index === 0;
          return (
            <li
              key={agency.agencyId}
              style={{ animationDelay: `${delay}ms` }}
              className={cn(
                "animate-podium relative grid grid-cols-[auto_1fr_auto] items-center gap-x-4 overflow-hidden rounded-2xl px-5 py-4 lg:flex lg:min-h-[210px] lg:flex-1 lg:flex-col lg:items-stretch lg:justify-start lg:gap-1.5 lg:rounded-t-[22px] lg:rounded-b-none lg:px-4 lg:pt-5 lg:pb-6",
                height,
                leading
                  ? "bg-kunyit text-biru-tua lg:bg-transparent lg:bg-[linear-gradient(180deg,#e7d2a3_0%,#dac08c_58%,rgba(218,192,140,0.42)_82%,rgba(218,192,140,0)_100%)]"
                  : "bg-white text-biru-tua lg:bg-transparent lg:bg-[linear-gradient(180deg,rgba(255,255,255,0.22)_0%,rgba(255,255,255,0.12)_55%,rgba(255,255,255,0.03)_84%,rgba(255,255,255,0)_100%)] lg:text-white",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-0 hidden rounded-t-[22px] border border-b-0 lg:block",
                  leading
                    ? "border-white/45 [mask-image:linear-gradient(to_bottom,black_0%,transparent_65%)]"
                    : "border-white/30 [mask-image:linear-gradient(to_bottom,black_0%,black_48%,transparent_100%)]",
                )}
              />
              <span className="relative row-span-2 font-serif text-[28px] leading-none font-bold tabular-nums lg:row-auto lg:text-[30px]">
                #{agency.rank}
              </span>
              <span className="relative min-w-0 text-base leading-[1.25] font-bold lg:text-[15px]">
                {cleanDisplayName(agency.agencyName)}
              </span>
              <span className="relative row-span-2 font-serif text-[30px] leading-none font-bold tabular-nums lg:row-auto lg:text-[38px]">
                <CountUp value={Math.round(agency.matchPct)} />%
              </span>
              <span
                className={cn(
                  "relative text-[13px] tabular-nums",
                  leading ? "text-biru-tua/85" : "text-teks-redup lg:text-white/85",
                )}
              >
                {agency.verifiedCount} dari {agency.totalPrograms} sesuai
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function SummaryStrip({ totals }: { totals: ScorecardTotals }) {
  const items = [
    {
      icon: "ikon-instansi-besar",
      value: <CountUp value={totals.agencyCount} />,
      label: "instansi dinilai",
      alert: false,
    },
    {
      icon: "ikon-program",
      value: <CountUp value={totals.programCount} />,
      label: "program dipantau",
      alert: false,
    },
    {
      icon: "ikon-grafik",
      value: (
        <>
          <CountUp value={Math.round(totals.averagePct)} />%
        </>
      ),
      label: "rata-rata realisasi",
      alert: false,
    },
    {
      icon: "ikon-peringatan",
      value: <CountUp value={totals.decayCount} />,
      label: "kasus rusak dini",
      alert: true,
    },
  ];

  return (
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-0 lg:rounded-[26px] lg:border-[1.5px] lg:border-garis-tegas lg:bg-white lg:py-[26px]">
      {items.map(({ icon, value, label, alert }) => (
        <li
          key={label}
          className="flex flex-col items-start gap-1 rounded-2xl border border-garis bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:gap-4 lg:rounded-none lg:border-0 lg:border-l-[1.5px] lg:border-garis lg:bg-transparent lg:px-7 lg:py-0 lg:shadow-none lg:first:border-l-0"
        >
          <span
            className={cn(
              "hidden size-14 shrink-0 items-center justify-center rounded-2xl lg:flex",
              alert ? "bg-anomali-latar" : "bg-biru-muda",
            )}
          >
            <Image
              src={`/images/rapor/${icon}.svg`}
              alt=""
              width={28}
              height={28}
            />
          </span>
          <div className="flex flex-col">
            <p
              className={cn(
                "font-serif text-[28px] leading-[1.05] font-bold tabular-nums sm:text-[32px] lg:text-[38px]",
                alert ? "text-bata" : "text-biru-tua",
              )}
            >
              {value}
            </p>
            <p className="text-sm font-medium text-teks-redup lg:text-[15px]">
              {label}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ScorecardHero({
  agencies,
  totals,
}: {
  agencies: RankedAgency[];
  totals: ScorecardTotals;
}) {
  return (
    <section className="relative overflow-x-clip bg-latar">
      <div className="absolute inset-x-0 top-0 bottom-[60px] overflow-hidden rounded-br-[80px] bg-biru-tua lg:rounded-br-[140px]">
        <Image
          src="/images/jembatan.webp"
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-linear-to-r from-[#174040fa] via-[#174040d8] via-55% to-[#17404080]" />
        <div className="absolute inset-0 bg-linear-to-t from-[#174040] via-[#174040bd] via-32% to-transparent" />
      </div>
      <div className="page-x relative flex flex-col gap-8 pt-10 pb-0 lg:gap-12 lg:pt-[100px]">
        <div className="flex flex-col items-start justify-between gap-10 lg:flex-row lg:gap-12">
          <div className="animate-fade-up flex max-w-[600px] flex-col items-start gap-[22px] lg:pt-[30px]">
            <SectionLabel tone="light">Rapor instansi</SectionLabel>
            <h1 className="font-serif text-[32px] leading-[1.14] font-bold text-white sm:text-[56px]">
              Instansi mana yang uangnya sudah jadi wujud?
            </h1>
            <p className="text-[17px] leading-normal text-white/90 sm:text-[19px]">
              Skor kecocokan antara dana yang cair dan bukti di lapangan,
              ditambah seberapa cepat instansi menjawab klarifikasi.
            </p>
            <div className="flex w-full flex-col gap-3 pt-2 sm:w-auto sm:flex-row">
              <Button
                href="#rekapitulasi"
                variant="accent"
                className="w-full justify-center gap-2.5 rounded-[14px] px-[26px] py-4 text-[17px] font-bold"
              >
                Lihat rekapitulasi
                <Image
                  src="/images/rapor/panah-kunyit.svg"
                  alt=""
                  width={18}
                  height={18}
                />
              </Button>
              <Button
                href="#cara-menilai"
                variant="outline-light"
                className="w-full justify-center rounded-[14px] border-[1.5px] px-[26px] py-4 text-[17px]"
              >
                Cara kami menilai
              </Button>
            </div>
          </div>
          <Podium agencies={agencies} />
        </div>
        <SummaryStrip totals={totals} />
      </div>
    </section>
  );
}
