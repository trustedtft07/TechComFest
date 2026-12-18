import Image from "next/image";
import { cleanDisplayName, formatDate, formatRupiahShort } from "@/lib/format";
import { MILESTONE_LABELS } from "@/lib/labels";
import {
  daysSince,
  getProgramGap,
  getProgramPhotoUrl,
  getScheduleStatus,
} from "@/lib/program-view";
import type { ProgramDetailDto } from "@/types";

function DataRow({
  label,
  children,
  alert = false,
}: {
  label: string;
  children: string;
  alert?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 border-t border-garis px-5 py-3.5 first:border-t-0 sm:px-6 sm:py-4 sm:flex-row sm:items-center sm:gap-6">
      <dt className="text-sm font-bold tracking-[1.12px] text-teks-redup uppercase sm:w-40 sm:shrink-0">
        {label}
      </dt>
      <dd
        className={
          alert
            ? "break-words text-base font-bold text-bata sm:text-lg"
            : "break-words text-base font-medium text-teks sm:text-lg"
        }
      >
        {children}
      </dd>
    </div>
  );
}

function FigureCard({
  label,
  value,
  dark = false,
}: {
  label: string;
  value: string;
  dark?: boolean;
}) {
  return (
    <div
      className={
        dark
          ? "flex min-w-0 flex-col gap-1.5 rounded-[18px] bg-biru-tua p-4 sm:p-[22px]"
          : "flex min-w-0 flex-col gap-1.5 rounded-[18px] border-[1.5px] border-garis-tegas bg-latar p-4 sm:p-[22px]"
      }
    >
      <span
        className={
          dark
            ? "text-xs font-semibold text-white/80 sm:text-[15px]"
            : "text-xs font-semibold text-teks-redup sm:text-[15px]"
        }
      >
        {label}
      </span>
      <span
        className={
          dark
            ? "font-serif text-2xl font-bold tabular-nums text-kunyit sm:text-[28px] lg:text-[32px]"
            : "font-serif text-2xl font-bold tabular-nums text-biru-tua sm:text-[28px] lg:text-[32px]"
        }
      >
        {value}
      </span>
    </div>
  );
}

export function DocumentSheet({ program }: { program: ProgramDetailDto }) {
  const gap = getProgramGap(program);
  const updates = [...program.officialUpdates].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );
  const schedule = getScheduleStatus(
    program.endDate,
    program.officialProgressPct,
  );
  const deadline = schedule.overdue
    ? `${formatDate(program.endDate)}, lewat ${daysSince(program.endDate)} hari`
    : `${formatDate(program.endDate)}, ${schedule.note.toLowerCase()}`;

  return (
    <article className="animate-fade-up flex min-w-0 flex-1 flex-col gap-[30px] rounded-3xl border-[1.5px] border-garis-tegas bg-white px-5 py-7 sm:px-16 sm:py-14 print:border-0 print:p-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px] font-bold tracking-[1.5px] text-biru-utama">
          DOKUMEN PROGRAM
        </p>
        <span className="rounded-[10px] bg-biru-tua px-3.5 py-2 text-[15px] font-bold text-white">
          {program.code}
        </span>
      </div>

      <h1 className="font-serif text-[32px] leading-[1.18] font-bold text-biru-tua sm:text-[44px]">
        {cleanDisplayName(program.title)}
      </h1>

      <div className="relative h-[240px] sm:h-[360px]">
        <Image
          src={getProgramPhotoUrl(program, program)}
          alt={`Foto program ${cleanDisplayName(program.title)}`}
          fill
          sizes="(min-width: 1280px) 760px, 100vw"
          className="rounded-[20px] rounded-tr-[110px] object-cover"
        />
      </div>

      <dl className="flex flex-col overflow-hidden rounded-2xl border-[1.5px] border-garis-tegas">
        <DataRow label="Lokasi">{program.regionName}</DataRow>
        <DataRow label="Instansi">{cleanDisplayName(program.agency.name)}</DataRow>
        <DataRow label="Pelaksana">{cleanDisplayName(program.contractorOrDistributor)}</DataRow>
        <DataRow label="Tenggat" alert={schedule.overdue}>
          {deadline}
        </DataRow>
      </dl>

      <h2 className="font-serif text-2xl font-bold text-biru-tua sm:text-[28px]">
        Anggaran dan pencairan
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <FigureCard
          dark
          label="Total anggaran"
          value={formatRupiahShort(program.budgetAllocated)}
        />
        <FigureCard
          label="Sudah cair"
          value={formatRupiahShort(program.budgetDisbursed)}
        />
        <FigureCard
          label="Terbukti di lapangan"
          value={`${Math.round(gap.actualPct)}%`}
        />
      </div>

      <div className="flex flex-col gap-2.5">
        <div
          className="relative h-[18px] overflow-hidden rounded-[9px] bg-biru-langit"
          role="img"
          aria-label={`Fisik ${Math.round(gap.actualPct)} persen, cair ${Math.round(program.disbursementPct)} persen`}
        >
          <span
            className="animate-bar absolute inset-y-0 left-0 bg-kunyit-tua"
            style={{ width: `${program.disbursementPct}%` }}
          />
          <span
            className="animate-bar absolute inset-y-0 left-0 bg-biru-tua"
            style={{ width: `${gap.actualPct}%`, animationDelay: "120ms" }}
          />
        </div>
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-base font-medium tabular-nums text-teks">
          <li className="flex items-center gap-2">
            <span className="size-3 rounded-full bg-biru-tua" />
            {gap.actualBarLabel} {Math.round(gap.actualPct)}%
          </li>
          <li className="flex items-center gap-2">
            <span className="size-3 rounded-full bg-kunyit-tua" />
            Cair {Math.round(program.disbursementPct)}%
          </li>
          {gap.gapPoints > 0 && (
            <li className="rounded-[18px] bg-bata px-3.5 py-1.5 text-[15px] font-bold text-white">
              Selisih {Math.round(gap.gapPoints)} poin
            </li>
          )}
        </ul>
      </div>

      <h2 className="font-serif text-2xl font-bold text-biru-tua sm:text-[28px]">
        Riwayat tahapan resmi
      </h2>
      {updates.length > 0 ? (
        <ul className="flex flex-col divide-y divide-garis">
          {updates.map((update) => (
            <li
              key={update.id}
              className="flex flex-col items-start gap-2.5 py-4 first:pt-0 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="text-lg font-bold text-teks">
                  {MILESTONE_LABELS[update.milestoneStage]}
                </p>
                <p className="text-sm text-teks-redup">
                  {formatDate(update.createdAt)}, diunggah {cleanDisplayName(update.createdByName)}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-biru-utama px-3.5 py-1.5 text-sm font-bold tabular-nums text-white">
                Progres {Math.round(update.reportedProgressPct)}%
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-garis-tegas bg-latar px-5 py-4 text-base text-teks-redup">
          Belum ada dokumentasi tahapan resmi yang diunggah instansi pelaksana.
        </p>
      )}

      <p className="text-[15px] leading-normal text-teks-redup">
        Lembar ringkasan publik SaksiDana berdasarkan catatan pencairan,
        dokumentasi dinas, dan verifikasi lapangan.
      </p>
    </article>
  );
}
