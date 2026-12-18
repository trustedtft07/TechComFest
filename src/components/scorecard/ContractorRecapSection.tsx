"use client";

import Link from "next/link";
import { useState } from "react";
import { Pager, paginate } from "@/components/ui/Pager";
import { Pill } from "@/components/ui/Pill";
import { SectionLabel } from "@/components/ui/SectionLabel";
import {
  cleanDisplayName,
  formatRupiahShort,
  VERIFICATION_STATUS_SHORT_LABELS,
} from "@/lib/format";
import type { ContractorScorecardRow } from "@/lib/scorecard";

const PAGE_SIZE = 6;

function RiskPill({ row }: { row: ContractorScorecardRow }) {
  const label = VERIFICATION_STATUS_SHORT_LABELS[row.riskStatus];
  if (row.riskStatus === "anomaly") {
    return (
      <Pill tone="bata" className="tabular-nums">
        {label} ({Math.round(row.averageGapScore)})
      </Pill>
    );
  }
  if (row.riskStatus === "needs_review") {
    return (
      <Pill tone="kunyit" className="tabular-nums">
        {label} ({Math.round(row.averageGapScore)})
      </Pill>
    );
  }
  return (
    <Pill tone="outline-utama" className="tabular-nums">
      {label} ({Math.round(row.averageGapScore)})
    </Pill>
  );
}

export function ContractorRecapSection({
  contractors,
}: {
  contractors: ContractorScorecardRow[];
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  if (contractors.length === 0) return null;

  const trimmed = query.trim().toLowerCase();
  const visible = trimmed
    ? contractors.filter(
        ({ contractorName, agencies }) =>
          contractorName.toLowerCase().includes(trimmed) ||
          agencies.some((name) => name.toLowerCase().includes(trimmed)),
      )
    : contractors;
  const current = paginate(visible, page, PAGE_SIZE);

  return (
    <section
      id="pelaksana"
      className="page-x flex scroll-mt-28 flex-col gap-7 overflow-x-clip bg-latar py-16 lg:gap-10 lg:py-28"
    >
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div className="flex max-w-[640px] flex-col gap-2">
          <SectionLabel>Rekam jejak pelaksana</SectionLabel>
          <h2 className="font-serif text-[28px] leading-[1.15] font-bold text-biru-tua sm:text-[36px]">
            Kontraktor dan penyalur yang menangani proyek
          </h2>
          <p className="text-base text-teks-redup">
            Diurutkan dari rata-rata skor celah tertinggi agar pelaksana dengan
            temuan berulang mudah diawasi publik.
          </p>
        </div>
        <label className="w-full max-w-[320px]">
          <span className="sr-only">Cari kontraktor atau penyalur</span>
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Cari kontraktor atau dinas..."
            className="min-h-11 w-full rounded-xl border-[1.5px] border-garis-tegas bg-white px-4 py-2.5 text-[15px] text-teks placeholder:text-teks-redup"
          />
        </label>
      </div>

      {visible.length === 0 ? (
        <p className="rounded-3xl border-[1.5px] border-garis-tegas bg-white px-6 py-10 text-center text-base text-teks-redup">
          Tidak ada pelaksana yang cocok dengan pencarianmu.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {current.items.map((row) => (
            <li
              key={row.contractorName}
              className="lift flex flex-col gap-4 rounded-3xl border-[1.5px] border-garis-tegas bg-white p-6 hover:border-biru-utama/50"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <h3 className="font-serif text-xl leading-[1.25] font-bold text-biru-tua">
                    {cleanDisplayName(row.contractorName)}
                  </h3>
                  <p className="truncate text-sm text-teks-redup">
                    {row.agencies.map(cleanDisplayName).join(", ")}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <RiskPill row={row} />
              </div>
              <dl className="grid grid-cols-3 gap-2 border-t border-garis pt-4 text-sm tabular-nums">
                <div className="flex flex-col">
                  <dt className="text-xs text-teks-redup">Program</dt>
                  <dd className="font-bold text-biru-tua">{row.totalPrograms}</dd>
                </div>
                <div className="flex flex-col">
                  <dt className="text-xs text-teks-redup">Sesuai</dt>
                  <dd className="font-bold text-biru-utama">
                    {Math.round(row.verifiedPct)}%
                  </dd>
                </div>
                <div className="flex flex-col">
                  <dt className="text-xs text-teks-redup">Pagu</dt>
                  <dd className="font-bold text-teks">
                    {formatRupiahShort(row.totalBudgetAllocated)}
                  </dd>
                </div>
              </dl>
              <Link
                href={`/jelajah?search=${encodeURIComponent(row.contractorName)}`}
                className="mt-auto inline-flex min-h-11 items-center justify-center rounded-xl border border-biru-utama px-4 text-sm font-semibold text-biru-utama hover:bg-biru-muda"
              >
                Lihat proyek di peta
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Pager
        page={current.page}
        pageSize={PAGE_SIZE}
        total={visible.length}
        noun="pelaksana"
        onChange={setPage}
      />
    </section>
  );
}
