"use client";

import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import { ProgramMiniCard } from "@/components/explore/ProgramMiniCard";
import { SelectedProgramPanel } from "@/components/explore/SelectedProgramPanel";
import { Button } from "@/components/ui/Button";
import { Pager, paginate } from "@/components/ui/Pager";
import { getProgramGap } from "@/lib/program-view";
import type { ProgramSummaryDto } from "@/types";

const ProgramMap = dynamic(
  () => import("@/components/map/ProgramMap").then((mod) => mod.ProgramMap),
  {
    ssr: false,
    loading: () => (
      <p className="p-6 text-teks-redup">Memuat peta program...</p>
    ),
  },
);

const RELATED_LIMIT = 4;

type ProgramExplorerProps = {
  programs: ProgramSummaryDto[];
  header: ReactNode;
  filters: ReactNode;
};

function pickHighestAnomaly(programs: ProgramSummaryDto[]): ProgramSummaryDto | null {
  return (
    [...programs].sort(
      (a, b) =>
        b.realityGapScore - a.realityGapScore ||
        getProgramGap(b).gapPoints - getProgramGap(a).gapPoints,
    )[0] ?? null
  );
}

export function ProgramExplorer({
  programs,
  header,
  filters,
}: ProgramExplorerProps) {
  const [selectedId, setSelectedId] = useState(() => pickHighestAnomaly(programs)?.id ?? null);
  const [relatedPage, setRelatedPage] = useState(1);
  const selected =
    programs.find((program) => program.id === selectedId) ?? pickHighestAnomaly(programs);
  const related = selected
    ? programs.filter(
        (program) =>
          program.regionName === selected.regionName &&
          program.id !== selected.id,
      )
    : [];
  const regionPrograms = related.length + 1;
  const regionFlagged = [...related, ...(selected ? [selected] : [])].filter(
    (program) => program.verificationStatus !== "verified",
  ).length;

  return (
    <>
      <section className="page-x flex flex-col gap-6 bg-latar pt-8 pb-10 lg:pt-12 lg:pb-14">
        {header}
        {filters}
        {selected ? (
          <div className="flex flex-col gap-6 lg:h-[600px] lg:flex-row">
            <ProgramMap
              programs={programs}
              selectedId={selected.id}
              onSelect={setSelectedId}
              className="h-[320px] lg:h-full lg:flex-1"
            />
            <SelectedProgramPanel key={selected.id} program={selected} />
          </div>
        ) : (
          <div className="flex flex-col items-start gap-3.5 rounded-[32px] border border-garis bg-white p-10">
            <h2 className="font-serif text-2xl font-bold text-biru-tua">
              Tidak ada program yang cocok
            </h2>
            <p className="text-teks-redup">
              Coba kata kunci lain atau longgarkan filter wilayah, jenis, dan
              status.
            </p>
            <Button href="/jelajah">Hapus semua filter</Button>
          </div>
        )}
      </section>

      {selected && (
        <section className="page-x flex flex-col gap-6 pt-10 pb-12 lg:gap-7 lg:pt-14 lg:pb-[72px]">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex flex-col gap-1.5">
              <h2 className="font-serif text-[26px] font-bold text-biru-tua sm:text-[32px]">
                Program lain di {selected.regionName}
              </h2>
              <p className="text-[15px] text-teks-redup">
                Wilayah dari program yang sedang kamu lihat di peta.{" "}
                {regionPrograms} program, {regionFlagged} perlu diperiksa.
                Dataset Simulasi.
              </p>
            </div>
          </div>
          {related.length > 0 ? (
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {paginate(related, relatedPage, RELATED_LIMIT).items.map(
                (program) => (
                  <li key={program.id} className="flex flex-col [&>a]:flex-1">
                    <ProgramMiniCard program={program} />
                  </li>
                ),
              )}
            </ul>
          ) : (
            <p className="text-teks-redup">
              Belum ada program lain yang tercatat di wilayah ini.
            </p>
          )}
          <Pager
            page={paginate(related, relatedPage, RELATED_LIMIT).page}
            pageSize={RELATED_LIMIT}
            total={related.length}
            noun="program"
            onChange={setRelatedPage}
          />
        </section>
      )}
    </>
  );
}
