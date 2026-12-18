import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { CountUp } from "@/components/ui/CountUp";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { RingChart } from "@/components/ui/RingChart";
import { cleanDisplayName } from "@/lib/format";
import type { ProgramSummaryDto } from "@/types";

type OpdSummaryProps = {
  agencyName: string;
  programs: ProgramSummaryDto[];
  pendingPrograms: ProgramSummaryDto[];
  answeredCount: number;
  clarificationTotal: number;
};

function average(values: number[]): number {
  return values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : 0;
}

function joinScores(scores: number[]): string {
  return scores.length > 1
    ? `${scores.slice(0, -1).join(", ")} dan ${scores.at(-1)}`
    : String(scores[0]);
}

export function OpdSummary({
  agencyName,
  programs,
  pendingPrograms,
  answeredCount,
  clarificationTotal,
}: OpdSummaryProps) {
  const activePrograms = programs.filter(
    ({ officialProgressPct }) => officialProgressPct < 100,
  );
  const activeProgressPct = average(
    activePrograms.map(({ officialProgressPct }) => officialProgressPct),
  );
  const allocated = programs.reduce(
    (sum, { budgetAllocated }) => sum + budgetAllocated,
    0,
  );
  const disbursed = programs.reduce(
    (sum, { budgetDisbursed }) => sum + budgetDisbursed,
    0,
  );
  const disbursedPct = allocated ? (disbursed / allocated) * 100 : 0;
  const overallProgressPct = average(
    programs.map(({ officialProgressPct }) => officialProgressPct),
  );
  const waitingCount = Math.max(0, clarificationTotal - answeredCount);
  const answeredPct = clarificationTotal
    ? (answeredCount / clarificationTotal) * 100
    : 0;

  return (
    <>
      <section className="relative bg-biru-muda">
        <div className="page-x flex flex-col items-start gap-10 pt-14 pb-10 lg:min-h-[556px] lg:flex-row lg:items-start lg:justify-between lg:gap-12 lg:pt-24 lg:pb-[140px]">
          <div className="animate-fade-up flex max-w-[640px] flex-col items-start gap-5">
            <SectionLabel>Panel OPD</SectionLabel>
            <h1 className="font-serif text-[40px] leading-[1.16] font-bold text-biru-tua sm:text-[52px]">
              {cleanDisplayName(agencyName)}
            </h1>
            <p className="text-[19px] leading-normal text-[#3d5a60]">
              Perbarui progres fisik, jawab klarifikasi, dan buat kartu QR
              bantuan. Semua tindakan tercatat di jejak audit publik.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <span className="rounded-[20px] border-[1.5px] border-biru-tua px-4 py-2 text-[15px] font-semibold text-biru-tua">
                {programs.length} program dikelola
              </span>
              {pendingPrograms.length > 0 && (
                <span className="rounded-[20px] bg-bata px-4 py-2 text-[15px] font-semibold text-white">
                  {pendingPrograms.length} menunggu klarifikasi
                </span>
              )}
              <span className="rounded-[20px] border-[1.5px] border-biru-tua px-4 py-2 text-[15px] font-semibold text-biru-tua">
                Admin OPD
              </span>
            </div>
            <Button href="/opd/program/baru" className="gap-2 px-6 py-3.5">
              + Tambah program baru
            </Button>
          </div>
          <div
            style={{ animationDelay: "100ms" }}
            className="animate-pop relative hidden h-[260px] w-full overflow-hidden lg:block rounded-tl-[120px] rounded-tr-[36px] rounded-br-[36px] rounded-bl-[36px] lg:h-[360px] lg:w-[500px] lg:shrink-0 lg:rounded-tl-[180px]"
          >
            <Image
              src="/images/jembatan.webp"
              alt=""
              fill
              sizes="500px"
              className="object-cover"
              priority
            />
          </div>
        </div>
        <div
          style={{ animationDelay: "120ms" }}
          className="page-x animate-fade-up lg:absolute lg:inset-x-0 lg:bottom-[22px]"
        >
          <div className="flex flex-col items-start justify-between gap-5 rounded-3xl bg-biru-tua px-7 py-5 text-white lg:flex-row lg:items-center">
            <div className="flex items-center gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-bata text-2xl font-extrabold">
                !
              </span>
              <div className="flex flex-col gap-0.5">
                <p className="font-serif text-2xl font-bold">
                  {pendingPrograms.length} program menunggu jawaban OPD
                </p>
                <p className="text-base text-white/85">
                  {pendingPrograms.length > 0
                    ? `Skor celah ${joinScores(pendingPrograms.map(({ realityGapScore }) => Math.round(realityGapScore)))} menunggu klarifikasi resmi.`
                    : "Semua temuan sudah dijawab resmi. Tidak ada klarifikasi yang tertunda."}
                </p>
              </div>
            </div>
            {pendingPrograms.length > 0 && (
              <Button
                href="#klarifikasi"
                variant="accent"
                className="px-6 py-3.5 font-bold"
              >
                Jawab klarifikasi
              </Button>
            )}
          </div>
        </div>
      </section>

      <section className="page-x grid gap-6 pt-14 pb-12 sm:pt-16 sm:pb-16 lg:grid-cols-3 lg:pt-20 lg:pb-20 lg:[&>*]:min-h-[186px]">
        <div className="flex items-center gap-[22px] rounded-[26px] border-[1.5px] border-garis-tegas p-7">
          <RingChart
            value={activeProgressPct}
            label={`Rata-rata progres fisik ${Math.round(activeProgressPct)} persen`}
            size={92}
          >
            <span className="text-[26px] font-extrabold tabular-nums text-biru-tua">
              <CountUp value={Math.round(activeProgressPct)} />%
            </span>
          </RingChart>
          <div className="flex min-w-0 flex-col gap-1">
            <p className="font-serif text-[19px] font-bold text-biru-tua">
              Rata-rata progres fisik
            </p>
            <p className="text-[15px] text-teks-redup">
              {activePrograms.length} berjalan dari {programs.length} program
            </p>
          </div>
        </div>
        <div className="flex items-center gap-[22px] rounded-[26px] border-[1.5px] border-garis-tegas p-7">
          <RingChart
            value={answeredPct}
            label={`${answeredCount} dari ${clarificationTotal} klarifikasi disetujui auditor`}
            size={92}
            tone="kunyit"
          >
            <span className="text-[26px] font-extrabold tabular-nums text-biru-tua">
              {answeredCount}/{clarificationTotal}
            </span>
          </RingChart>
          <div className="flex min-w-0 flex-col gap-1">
            <p className="font-serif text-[19px] font-bold text-biru-tua">
              Klarifikasi disetujui
            </p>
            <p className="text-[15px] font-semibold text-bata">
              {waitingCount > 0
                ? `${waitingCount} menunggu putusan auditor`
                : "Semua sudah diputus auditor"}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-3 rounded-tl-[26px] rounded-tr-[64px] rounded-br-[26px] rounded-bl-[26px] bg-biru-muda p-7">
          <p className="font-serif text-[19px] font-bold text-biru-tua">
            Dana cair dibanding progres
          </p>
          <div className="flex flex-col gap-1.5">
            <p className="flex justify-between text-[15px] font-medium text-teks-redup">
              Dana cair
              <span className="text-base font-extrabold text-biru-tua">
                {Math.round(disbursedPct)}%
              </span>
            </p>
            <ProgressBar
              value={disbursedPct}
              label="Dana cair"
              heightClass="h-3"
              trackClass="bg-white"
              className="rounded-md"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <p className="flex justify-between text-[15px] font-medium text-teks-redup">
              Progres fisik
              <span className="text-base font-extrabold text-biru-tua">
                {Math.round(overallProgressPct)}%
              </span>
            </p>
            <ProgressBar
              value={overallProgressPct}
              label="Progres fisik"
              tone="kunyit"
              heightClass="h-3"
              trackClass="bg-white"
              className="rounded-md"
            />
          </div>
        </div>
      </section>
    </>
  );
}
