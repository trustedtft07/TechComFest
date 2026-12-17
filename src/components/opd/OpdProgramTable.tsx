"use client";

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
  "grid min-w-[1000px] grid-cols-[290px_210px_170px_230px_minmax(0,1fr)] items-center px-8";
const ACTION_BASE =
  "rounded-xl border-[1.5px] px-[18px] py-2.5 text-[15px] font-semibold whitespace-nowrap";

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
  if (program.verificationStatus === "anomaly") {
    return (
      <Pill tone="bata">
        Skor {score}, {needsAnswer ? "wajib klarifikasi" : "menunggu auditor"}
      </Pill>
    );
  }
  if (program.verificationStatus === "needs_review") {
    return (
      <Pill tone="kunyit">
        Skor {score}, {needsAnswer ? "perlu klarifikasi" : "menunggu auditor"}
      </Pill>
    );
  }
  return <Pill tone="outline">Skor {score}, sesuai target</Pill>;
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
    <section className="page-x flex flex-col gap-7 pt-20 pb-[88px]">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div className="flex flex-col gap-2">
          <h2 className="font-serif text-4xl font-bold text-biru-tua">
            Program yang kamu kelola
          </h2>
          <p className="text-[17px] text-teks-redup">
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
                "rounded-xl border-[1.5px] px-5 py-[11px] text-base font-semibold transition-colors duration-150",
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

      <div className="overflow-x-auto rounded-3xl border-[1.5px] border-garis-tegas">
        <div
          role="table"
          aria-label="Program yang dikelola"
          className="min-w-[1000px]"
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
            return (
              <div
                key={program.id}
                role="row"
                className={cn(ROW_GRID, "border-t border-garis py-[18px] transition-colors duration-150 hover:bg-latar/70")}
              >
                <span role="cell" className="flex flex-col gap-1 pr-4">
                  <span className="text-[19px] leading-[1.3] font-bold text-teks">
                    {cleanDisplayName(program.title)}
                  </span>
                  <span className="text-[15px] font-medium text-teks-redup">
                    {program.code}
                  </span>
                </span>
                <span role="cell" className="flex flex-col gap-1">
                  <span className="text-lg font-bold text-teks">
                    {formatRupiahShort(program.budgetAllocated)}
                  </span>
                  <span className="text-[15px] font-medium text-teks-redup">
                    cair {Math.round(program.disbursementPct)}%
                  </span>
                </span>
                <span role="cell" className="flex flex-col gap-1">
                  <span className="text-xl font-extrabold text-biru-utama">
                    {Math.round(program.officialProgressPct)}%
                  </span>
                  <ProgressBar
                    value={program.officialProgressPct}
                    label={`Progres fisik ${cleanDisplayName(program.title)}`}
                    trackClass="bg-biru-muda"
                    className="w-[110px]"
                  />
                </span>
                <span role="cell">
                  <StatusPill program={program} needsAnswer={needsAnswer} />
                </span>
                <span
                  role="cell"
                  className="flex flex-wrap justify-end gap-2.5"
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
