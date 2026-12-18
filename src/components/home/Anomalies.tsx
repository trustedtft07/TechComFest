import Link from "next/link";
import { GapBar } from "@/components/programs/GapBar";
import { Button } from "@/components/ui/Button";
import { cleanDisplayName } from "@/lib/format";
import { getProgramGap } from "@/lib/program-view";
import type { ProgramSummaryDto } from "@/types";

export function Anomalies({ programs }: { programs: ProgramSummaryDto[] }) {
  return (
    <section className="page-x flex flex-col gap-12 bg-latar py-20 sm:py-24 lg:flex-row lg:gap-16 lg:py-32">
      <div className="flex flex-col gap-5 lg:w-[360px] lg:shrink-0">
        <h2 className="text-[30px] sm:text-[38px] leading-[1.12] font-extrabold tracking-[-0.76px] text-biru-indigo">
          Ada yang janggal di sekitarmu?
        </h2>
        <p className="text-lg leading-[1.45] text-teks-redup">
          Ini proyek dan bantuan dengan selisih terbesar antara uang yang cair
          dan hasil di lapangan.
        </p>
        <div className="flex flex-col items-start gap-3.5 rounded-tl-[64px] rounded-tr-[28px] rounded-br-[28px] rounded-bl-[28px] bg-biru-utama p-7">
          <p className="text-[22px] leading-tight font-extrabold text-white">
            Menemukan yang tidak sesuai di desamu?
          </p>
          <p className="leading-[1.45] text-biru-muda">
            Kirim foto dan lokasinya. Kami teruskan ke instansi yang bertanggung
            jawab.
          </p>
          <Button
            href="/jelajah"
            variant="light"
            className="rounded-[14px] px-7 py-[15px] text-base"
          >
            Laporkan temuan
          </Button>
        </div>
      </div>

      <ul className="flex flex-1 flex-col gap-3.5">
        {programs.map((program) => {
          const gap = getProgramGap(program);
          return (
            <li key={program.id}>
              <Link
                href={`/programs/${program.id}`}
                className="lift grid grid-cols-[1fr_auto] gap-x-3 gap-y-3 rounded-[22px] border border-transparent bg-white px-5 py-[18px] hover:border-biru-utama/35 sm:flex sm:flex-row sm:items-center sm:gap-7 sm:px-7 sm:py-[22px]"
              >
                <div className="col-start-1 row-start-1 flex flex-col gap-0.5 sm:w-[250px] sm:shrink-0">
                  <span className="text-[19px] leading-tight font-bold text-biru-indigo">
                    {cleanDisplayName(program.title)}
                  </span>
                  <span className="text-[15px] leading-[1.45] text-teks-redup">
                    {program.regionName}
                  </span>
                </div>
                <div className="col-span-2 row-start-2 sm:contents">
                  <GapBar gap={gap} />
                </div>
                <div className="col-start-2 row-start-1 flex shrink-0 flex-col items-end text-right sm:w-24 sm:items-center sm:text-center">
                  <span className="text-[32px] leading-none font-extrabold tracking-[-0.64px] tabular-nums text-biru-indigo sm:text-[40px]">
                    {gap.gapPoints > 0 ? gap.gapPoints : Math.round(program.realityGapScore)}
                  </span>
                  <span className="text-sm leading-[1.45] text-teks-redup">
                    {gap.gapPoints > 0 ? "poin selisih" : "skor celah"}
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
