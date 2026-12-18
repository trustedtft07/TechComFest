"use client";

import Link from "next/link";
import { useState } from "react";
import { Pager, paginate } from "@/components/ui/Pager";
import { Pill } from "@/components/ui/Pill";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { cn } from "@/lib/cn";
import { cleanDisplayName, formatRupiahShort } from "@/lib/format";
import type { ProgramSummaryDto } from "@/types";

const PAGE_SIZE = 5;

type StatusFilter = "all" | "clarify" | "verified";

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "clarify", label: "Perlu klarifikasi" },
  { value: "verified", label: "Sesuai" },
];

const ROW_GRID =
  "grid min-w-[1080px] grid-cols-[minmax(230px,1.35fr)_165px_145px_minmax(220px,1fr)_minmax(210px,auto)] items-center gap-4 px-7";
const ACTION_BASE =
  "inline-flex min-h-11 items-center justify-center rounded-xl border-[1.5px] px-4 py-2.5 text-[15px] font-semibold whitespace-nowrap transition-colors duration-150";

type OpdProgramTableProps = {
  programs: ProgramSummaryDto[];
  clarificationIds: ReadonlySet<string>;
  onUpdate: (programId: string) => void;
  onClarify: (programId: string) => void;
};

function StatusPill({
  program,
  needsAnswer,
}: {
  program: ProgramSummaryDto;
  needsAnswer: boolean;
}) {
  const score = Math.round(program.realityGapScore);
  const pillClass = "max-w-full whitespace-normal text-[13px] sm:text-sm";
  if (program.verificationStatus === "anomaly") {
    return (
      <Pill tone="bata" className={pillClass}>
        Skor {score}, {needsAnswer ? "wajib klarifikasi" : "menunggu auditor"}
      </Pill>
    );
  }
  if (program.verificationStatus === "needs_review") {
    return (
      <Pill tone="kunyit" className={pillClass}>
        Skor {score}, {needsAnswer ? "perlu klarifikasi" : "menunggu auditor"}
      </Pill>
    );
  }
  return (
    <Pill tone="outline" className={pillClass}>
      Skor {score}, sesuai target
    </Pill>
  );
}

function OpdProgramCard({
  program,
  needsAnswer,
  onUpdate,
  onClarify,
}: {
  program: ProgramSummaryDto;
  needsAnswer: boolean;
  onUpdate: (programId: string) => void;
  onClarify: (programId: string) => void;
}) {
  const title = cleanDisplayName(program.title);

  return (
    <li className="flex min-w-0 flex-col gap-3.5 rounded-[22px] border-[1.5px] border-garis-tegas bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-teks-redup">
          {program.code}
        </span>
        <StatusPill program={program} needsAnswer={needsAnswer} />
      </div>
      <Link
        href={`/programs/${program.id}`}
        className="text-lg leading-snug font-bold text-biru-tua hover:text-biru-utama hover:underline"
      >
        {title}
      </Link>
      <div className="grid grid-cols-2 gap-3 rounded-2xl bg-latar p-3.5">
        <div className="flex min-w-0 flex-col gap-0.5 tabular-nums">
          <span className="text-xs font-medium text-teks-redup">Anggaran</span>
          <span className="text-base font-bold text-teks">
            {formatRupiahShort(program.budgetAllocated)}
          </span>
          <span className="text-xs font-medium text-teks-redup">
            cair {Math.round(program.disbursementPct)}%
          </span>
        </div>
        <div className="flex min-w-0 flex-col gap-1 tabular-nums">
          <span className="text-xs font-medium text-teks-redup">
            Progres fisik
          </span>
          <span className="text-base font-extrabold text-biru-utama">
            {Math.round(program.officialProgressPct)}%
          </span>
          <ProgressBar
            value={program.officialProgressPct}
            label={`Progres fisik ${title}`}
            trackClass="bg-biru-muda"
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-2.5 pt-0.5">
        <a
          href="#unggah-progres"
          onClick={() => onUpdate(program.id)}
          className={cn(
            ACTION_BASE,
            "flex-1 border-biru-utama bg-white text-biru-utama hover:bg-biru-muda",
          )}
        >
          {needsAnswer ? "Update" : "Update progres"}
        </a>
        {needsAnswer && (
          <a
            href="#klarifikasi"
            onClick={() => onClarify(program.id)}
            className={cn(
              ACTION_BASE,
              "flex-1 border-biru-utama bg-biru-utama text-white hover:bg-biru-indigo",
            )}
          >
            Klarifikasi
          </a>
        )}
      </div>
    </li>
  );
}

export function OpdProgramTable({
  programs,
  clarificationIds,
  onUpdate,
  onClarify,
}: OpdProgramTableProps) {
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);

  const visible = programs.filter(({ id, verificationStatus }) => {
    if (filter === "clarify") return clarificationIds.has(id);
    if (filter === "verified") return verificationStatus === "verified";
    return true;
  });

  const current = paginate(visible, page, PAGE_SIZE);

  return (
    <section className="page-x flex flex-col gap-7 border-t border-garis pt-16 pb-20 lg:gap-9 lg:pt-24 lg:pb-28">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div className="flex flex-col gap-2">
          <h2 className="font-serif text-[30px] leading-[1.14] font-bold text-biru-tua sm:text-4xl">
            Program yang kamu kelola
          </h2>
          <p className="text-base text-teks-redup sm:text-[17px]">
            Urut dari skor celah tertinggi.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => {
                setFilter(value);
                setPage(1);
              }}
              className={cn(
                "min-h-11 rounded-xl border-[1.5px] px-4 py-2.5 text-[15px] font-semibold transition-colors duration-150 sm:px-5 sm:text-base",
                filter === value
                  ? "border-biru-utama bg-biru-utama text-white"
                  : "border-garis-tegas bg-white text-biru-tua hover:border-biru-utama",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <ul className="flex flex-col gap-3.5 lg:hidden">
        {visible.length === 0 ? (
          <li className="rounded-3xl border-[1.5px] border-garis-tegas bg-white px-6 py-10 text-center text-base text-teks-redup">
            Tidak ada program pada filter ini.
          </li>
        ) : (
          current.items.map((program) => (
            <OpdProgramCard
              key={program.id}
              program={program}
              needsAnswer={clarificationIds.has(program.id)}
              onUpdate={onUpdate}
              onClarify={onClarify}
            />
          ))
        )}
      </ul>

      <div className="hidden overflow-x-auto rounded-3xl border-[1.5px] border-garis-tegas bg-white lg:block">
        <div
          role="table"
          aria-label="Program yang dikelola"
          className="min-w-[1080px]"
        >
          <div
            role="row"
            className={cn(
              ROW_GRID,
              "bg-biru-muda py-[18px] text-[15px] font-bold text-biru-tua",
            )}
          >
            <span role="columnheader">Program dan kode</span>
            <span role="columnheader">Anggaran dan cair</span>
            <span role="columnheader">Progres fisik</span>
            <span role="columnheader">Status celah</span>
            <span role="columnheader" className="text-right">
              Tindakan
            </span>
          </div>
          {visible.length === 0 && (
            <p className="border-t border-garis px-8 py-10 text-center text-base text-teks-redup">
              Tidak ada program pada filter ini.
            </p>
          )}
          {current.items.map((program) => {
            const needsAnswer = clarificationIds.has(program.id);
            const title = cleanDisplayName(program.title);
            return (
              <div
                key={program.id}
                role="row"
                className={cn(ROW_GRID, "border-t border-garis py-[18px] transition-colors duration-150 hover:bg-latar/70")}
              >
                <span role="cell" className="flex min-w-0 flex-col gap-1 pr-2">
                  <Link
                    href={`/programs/${program.id}`}
                    className="text-[18px] leading-[1.3] font-bold text-teks hover:text-biru-utama hover:underline"
                  >
                    {title}
                  </Link>
                  <span className="text-sm font-medium text-teks-redup">
                    {program.code}
                  </span>
                </span>
                <span role="cell" className="flex flex-col gap-1 tabular-nums">
                  <span className="text-lg font-bold text-teks">
                    {formatRupiahShort(program.budgetAllocated)}
                  </span>
                  <span className="text-[15px] font-medium text-teks-redup">
                    cair {Math.round(program.disbursementPct)}%
                  </span>
                </span>
                <span role="cell" className="flex flex-col gap-1 tabular-nums">
                  <span className="text-xl font-extrabold text-biru-utama">
                    {Math.round(program.officialProgressPct)}%
                  </span>
                  <ProgressBar
                    value={program.officialProgressPct}
                    label={`Progres fisik ${title}`}
                    trackClass="bg-biru-muda"
                    className="w-[110px]"
                  />
                </span>
                <span role="cell" className="min-w-0">
                  <StatusPill program={program} needsAnswer={needsAnswer} />
                </span>
                <span
                  role="cell"
                  className="flex flex-wrap justify-end gap-2"
                >
                  <a
                    href="#unggah-progres"
                    onClick={() => onUpdate(program.id)}
                    className={cn(
                      ACTION_BASE,
                      "border-biru-utama bg-white text-biru-utama hover:bg-biru-muda",
                    )}
                  >
                    {needsAnswer ? "Update" : "Update progres"}
                  </a>
                  {needsAnswer && (
                    <a
                      href="#klarifikasi"
                      onClick={() => onClarify(program.id)}
                      className={cn(
                        ACTION_BASE,
                        "border-biru-utama bg-biru-utama text-white hover:bg-biru-indigo",
                      )}
                    >
                      Klarifikasi
                    </a>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <Pager
        page={current.page}
        pageSize={PAGE_SIZE}
        total={visible.length}
        noun="program"
        onChange={setPage}
      />
    </section>
  );
}
