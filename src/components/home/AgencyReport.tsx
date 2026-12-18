import { Button } from "@/components/ui/Button";
import { RingChart } from "@/components/ui/RingChart";
import { cleanDisplayName } from "@/lib/format";
import { getAgencyMatchPct } from "@/lib/scorecard";
import type { AgencyScorecardDto } from "@/types";

const CARD_RADII = [
  "rounded-tl-[80px] rounded-tr-[28px] rounded-br-[28px] rounded-bl-[28px]",
  "rounded-[28px]",
  "rounded-tl-[28px] rounded-tr-[28px] rounded-br-[80px] rounded-bl-[28px]",
] as const;

export function AgencyReport({ agencies }: { agencies: AgencyScorecardDto[] }) {
  return (
    <section className="page-x flex flex-col gap-12 py-20 sm:py-24 lg:py-32">
      <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-2.5">
          <h2 className="font-serif text-[30px] sm:text-[40px] leading-[1.12] font-bold tracking-[-0.4px] text-biru-indigo">
            Rapor instansi
          </h2>
          <div className="h-1.5 w-[252px] rounded-[3px] bg-kunyit" />
          <p className="text-[17px] leading-[1.4] text-teks-redup">
            Seberapa banyak program yang wujud fisiknya sesuai dengan dana yang
            cair.
          </p>
        </div>
        <Button href="/scorecard" variant="outline">
          Buka rapor lengkap
        </Button>
      </div>

      <ol className="grid grid-cols-1 gap-3.5 sm:gap-6 sm:rounded-tl-[110px] sm:rounded-tr-[48px] sm:rounded-br-[110px] sm:rounded-bl-[48px] sm:bg-linear-to-r sm:from-biru-muda sm:to-biru-langit sm:p-10 lg:grid-cols-3">
        {agencies.map((agency, index) => {
          const matchPct = getAgencyMatchPct(agency);
          const label = `${Math.round(matchPct)} persen program sesuai`;
          return (
            <li
              key={agency.agencyId}
              className={`lift flex items-center gap-3.5 rounded-[20px] border border-garis bg-white px-4 py-3.5 sm:flex-col sm:gap-3.5 sm:border-0 sm:px-7 sm:py-8 ${CARD_RADII[index % CARD_RADII.length]}`}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-biru-muda font-serif text-xl font-bold text-biru-utama sm:hidden">
                {index + 1}
              </span>
              <p className="hidden text-sm leading-[1.4] font-semibold text-teks-redup sm:block">
                Peringkat {index + 1}
              </p>
              <div className="hidden sm:block">
                <RingChart value={matchPct} label={label} />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-none sm:items-center">
                <h3 className="text-lg leading-[1.3] font-bold text-teks sm:text-center sm:text-[22px] sm:leading-[1.4]">
                  {cleanDisplayName(agency.agencyName)}
                </h3>
                <p className="text-sm leading-[1.4] text-teks-redup sm:text-[15px]">
                  {agency.verifiedCount} dari {agency.totalPrograms} program
                  sesuai
                </p>
              </div>
              <div className="sm:hidden">
                <RingChart value={matchPct} label={label} size={60}>
                  <span className="text-[17px] font-extrabold text-biru-tua">
                    {Math.round(matchPct)}%
                  </span>
                </RingChart>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
