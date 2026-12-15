import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { cn } from "@/lib/cn";
import { currentPeriodLabel } from "@/lib/format";
import type { RankedAgency } from "@/lib/scorecard";

export type ScorecardTotals = {
  agencyCount: number;
  programCount: number;
  averagePct: number;
  decayCount: number;
};

const PODIUM_SLOTS = [
  { index: 1, height: "lg:h-[230px]" },
  { index: 0, height: "lg:h-[316px]" },
  { index: 2, height: "lg:h-[206px]" },
];

function Podium({ agencies }: { agencies: RankedAgency[] }) {
  const slots = PODIUM_SLOTS.filter(({ index }) => agencies[index]);

  return (
    <div className="flex w-full flex-col gap-3.5 lg:w-[498px] lg:shrink-0">
      <p className="text-[17px] font-semibold text-kunyit">
        Papan peringkat · {currentPeriodLabel()}
      </p>
      <ol className="flex items-end gap-3">
        {slots.map(({ index, height }) => {
          const agency = agencies[index];
          const leading = index === 0;
          return (
            <li
              key={agency.agencyId}
              className={cn(
                "flex min-h-[200px] flex-1 flex-col justify-end gap-1 rounded-t-[22px] p-4",
                height,
                leading
                  ? "bg-kunyit text-biru-tua"
                  : "border border-b-0 border-white/40 bg-white/14 text-white",
              )}
            >
              <span className="font-serif text-[30px] leading-none font-bold">
                #{agency.rank}
              </span>
              <span className="text-[15px] leading-[1.25] font-bold">
                {agency.agencyName}
              </span>
              <span className="font-serif text-[38px] leading-none font-bold">
                {Math.round(agency.matchPct)}%
              </span>
              <span className="text-[13px]">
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
      value: totals.agencyCount,
      label: "instansi dinilai",
      alert: false,
    },
    {
      icon: "ikon-program",
      value: totals.programCount,
      label: "program dipantau",
      alert: false,
    },
    {
      icon: "ikon-grafik",
      value: `${Math.round(totals.averagePct)}%`,
      label: "rata-rata realisasi",
      alert: false,
    },
    {
      icon: "ikon-peringatan",
      value: totals.decayCount,
      label: "kasus rusak dini",
      alert: true,
    },
  ];

  return (
    <dl className="grid rounded-[26px] border-[1.5px] border-garis-tegas bg-white py-[26px] sm:grid-cols-2 lg:grid-cols-4">
      {items.map(({ icon, value, label, alert }) => (
        <div
          key={label}
          className="flex items-center gap-4 px-7 py-3 lg:border-l-[1.5px] lg:border-garis lg:py-0 lg:first:border-l-0"
        >
          <span
            className={cn(
              "flex size-14 shrink-0 items-center justify-center rounded-2xl",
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
            <dd
              className={cn(
                "font-serif text-[38px] leading-[1.05] font-bold",
                alert ? "text-bata" : "text-biru-tua",
              )}
            >
              {value}
            </dd>
            <dt className="text-[15px] font-medium text-teks-redup">{label}</dt>
          </div>
        </div>
      ))}
    </dl>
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
    <section className="relative bg-latar">
      <div className="absolute inset-x-0 top-0 bottom-[60px] overflow-hidden rounded-br-[80px] bg-biru-tua lg:rounded-br-[140px]">
        <Image
          src="/images/masuk/foto.jpg"
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-linear-to-r from-[#174040f5] via-[#174040c7] via-55% to-[#17404059]" />
      </div>
      <div className="page-x relative flex flex-col gap-12 pt-14 pb-0 lg:pt-[100px]">
        <div className="flex flex-col items-start justify-between gap-10 lg:flex-row lg:gap-12">
          <div className="flex max-w-[600px] flex-col items-start gap-[22px] lg:pt-[30px]">
            <SectionLabel tone="light">Rapor instansi</SectionLabel>
            <h1 className="font-serif text-[40px] leading-[1.14] font-bold text-white sm:text-[56px]">
              Instansi mana yang uangnya sudah jadi wujud?
            </h1>
            <p className="text-[19px] leading-normal text-white/90">
              Skor kecocokan antara dana yang cair dan bukti di lapangan,
              ditambah seberapa cepat instansi menjawab klarifikasi. Dataset
              Simulasi.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                href="#rekapitulasi"
                className="gap-2.5 rounded-[14px] bg-kunyit px-[26px] py-4 text-[17px] font-bold text-biru-tua hover:bg-kunyit/85"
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
                className="rounded-[14px] border-[1.5px] px-[26px] py-4 text-[17px]"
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
