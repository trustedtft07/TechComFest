import { Button } from "@/components/ui/Button";
import { RingChart } from "@/components/ui/RingChart";
import { getAgencyMatchPct } from "@/lib/scorecard";
import type { AgencyScorecardDto } from "@/types";

const CARD_RADII = [
  "rounded-tl-[80px] rounded-tr-[28px] rounded-br-[28px] rounded-bl-[28px]",
  "rounded-[28px]",
  "rounded-tl-[28px] rounded-tr-[28px] rounded-br-[80px] rounded-bl-[28px]",
] as const;

export function AgencyReport({ agencies }: { agencies: AgencyScorecardDto[] }) {
  return (
    <section className="page-x flex flex-col gap-10 py-16">
      <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-2.5">
          <h2 className="font-serif text-[40px] leading-[1.12] font-bold tracking-[-0.4px] text-biru-indigo">
            Rapor instansi
          </h2>
          <div className="h-1.5 w-[252px] rounded-[3px] bg-kunyit" />
          <p className="text-[17px] leading-[1.4] text-teks-redup">
            Seberapa banyak program yang wujud fisiknya sesuai dengan dana yang cair.
          </p>
        </div>
        <Button href="/scorecard" variant="outline">
          Buka rapor lengkap
        </Button>
      </div>

      <ol className="grid gap-6 rounded-tl-[110px] rounded-tr-[48px] rounded-br-[110px] rounded-bl-[48px] bg-linear-to-r from-biru-muda to-biru-langit p-6 sm:p-10 lg:grid-cols-3">
        {agencies.map((agency, index) => {
          const matchPct = getAgencyMatchPct(agency);
          return (
            <li
              key={agency.agencyId}
              className={`flex flex-col items-center gap-3.5 bg-white px-7 py-8 ${CARD_RADII[index % CARD_RADII.length]}`}
            >
              <p className="text-sm leading-[1.4] font-semibold text-teks-redup">Peringkat {index + 1}</p>
              <RingChart value={matchPct} label={`${Math.round(matchPct)} persen program sesuai`} />
              <h3 className="text-center text-[22px] leading-[1.4] font-bold text-teks">{agency.agencyName}</h3>
              <p className="text-[15px] leading-[1.4] text-teks-redup">
                {agency.verifiedCount} dari {agency.totalPrograms} program sesuai
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
