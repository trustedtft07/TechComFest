import Image from "next/image";
import Link from "next/link";
import { ShareWhatsAppButton } from "@/components/program-detail/ShareWhatsAppButton";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { formatDate, formatRupiahShort } from "@/lib/format";
import {
  getProgramGap,
  getProgramPhotoUrl,
  getScheduleStatus,
} from "@/lib/program-view";
import type { ProgramDetailDto } from "@/types";

function KeyFigure({
  label,
  value,
  note,
  alert,
}: {
  label: string;
  value: string;
  note: string;
  alert?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 whitespace-nowrap lg:px-8 lg:first:pl-0 lg:[&:not(:first-child)]:border-l lg:[&:not(:first-child)]:border-garis">
      <dt className="text-[15px] font-medium text-teks-redup">{label}</dt>
      <dd
        className={cn(
          "text-[30px] leading-normal font-extrabold",
          alert ? "text-bata" : "text-teks",
        )}
      >
        {value}
      </dd>
      <dd className="text-[15px] font-medium text-teks-redup">{note}</dd>
    </div>
  );
}

export function ProgramHero({ program }: { program: ProgramDetailDto }) {
  const gap = getProgramGap(program);
  const schedule = getScheduleStatus(
    program.endDate,
    program.officialProgressPct,
  );

  return (
    <section className="pb-10 lg:pb-16">
      <div className="page-x relative flex min-h-[360px] flex-col items-start gap-4 overflow-hidden rounded-br-[80px] pt-6 pb-10 lg:min-h-[480px] lg:rounded-br-[140px] lg:pt-9 lg:pb-24 xl:pb-0">
        <Image
          src={getProgramPhotoUrl(program, program)}
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-[#174040f2] via-[#174040d1] via-50% to-[#1740401f]" />
        <Button
          href="/jelajah"
          variant="light"
          className="min-h-11 px-5 py-[11px] text-base text-biru-tua"
        >
          Kembali ke Jelajah dan peta
        </Button>
        <div className="mt-6 flex max-w-[960px] flex-col gap-4 lg:mt-14">
          <p className="text-base font-semibold text-kunyit">
            {program.code}, {program.category.toLowerCase()}
          </p>
          <h1 className="font-serif text-[28px] leading-[1.18] font-bold text-white sm:text-[52px]">
            {program.title}
          </h1>
          <p className="max-w-[640px] text-base leading-normal text-white/92 sm:text-[19px]">
            {program.targetSpec} oleh {program.contractorOrDistributor}, di
            bawah {program.agency.name}.
          </p>
        </div>
        <p className="rounded-full bg-kunyit px-4 py-2 text-base font-bold text-biru-tua xl:hidden">
          {gap.gapPoints} poin selisih
        </p>
        <div className="absolute top-[170px] right-[120px] hidden size-[168px] flex-col items-center justify-center rounded-full bg-kunyit text-biru-tua xl:flex">
          <span className="text-[58px] leading-normal font-extrabold">
            {gap.gapPoints}
          </span>
          <span className="text-base font-semibold">poin selisih</span>
        </div>
      </div>

      <div className="page-x relative lg:-mt-[70px]">
        <div className="flex flex-col gap-6 rounded-3xl border-[1.5px] border-garis-tegas bg-white px-6 py-6 lg:flex-row lg:items-center lg:py-6 lg:pr-7 lg:pl-9">
          <dl className="grid flex-1 gap-5 sm:grid-cols-3">
            <KeyFigure
              label="Total anggaran"
              value={formatRupiahShort(program.budgetAllocated)}
              note={`${program.targetVolume.toLocaleString("id-ID")} ${program.unitLabel}`}
            />
            <KeyFigure
              label="Dana dicairkan"
              value={formatRupiahShort(program.budgetDisbursed)}
              note={`${Math.round(program.disbursementPct)}% dari anggaran`}
            />
            <KeyFigure
              label="Jadwal kontrak"
              value={formatDate(program.endDate)}
              note={schedule.note}
              alert={schedule.overdue}
            />
          </dl>
          <div className="flex flex-col gap-2.5 lg:w-[300px] lg:shrink-0">
            <Button
              href="#verifikasi"
              className="w-full px-7 py-[13px] text-base"
            >
              Kirim verifikasi lapangan
            </Button>
            <ShareWhatsAppButton title={program.title} />
            <Link
              href={`/programs/${program.id}/dokumen`}
              className="flex min-h-11 items-center justify-center text-[15px] font-semibold text-biru-utama underline underline-offset-4"
            >
              Buka dokumen program
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
