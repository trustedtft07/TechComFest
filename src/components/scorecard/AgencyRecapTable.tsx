"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Pill } from "@/components/ui/Pill";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { RingChart } from "@/components/ui/RingChart";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { cn } from "@/lib/cn";
import { MATCH_TARGET_PCT, type RankedAgency } from "@/lib/scorecard";
import type { ProgramType } from "@/types";

const FILTERS: { value: ProgramType | "all"; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "infrastructure", label: "Infrastruktur" },
  { value: "aid", label: "Bantuan" },
];

const ROW_GRID =
  "grid min-w-[1040px] grid-cols-[90px_290px_190px_190px_200px_minmax(0,1fr)] items-center px-8";

export function AgencyRecapTable({ agencies }: { agencies: RankedAgency[] }) {
  const [filter, setFilter] = useState<ProgramType | "all">("all");
  const [search, setSearch] = useState("");

  const keyword = search.trim().toLowerCase();
  const visible = agencies.filter(
    ({ agencyName, programTypes }) =>
      (filter === "all" || programTypes.includes(filter)) &&
      agencyName.toLowerCase().includes(keyword),
  );

  return (
    <section
      id="rekapitulasi"
      className="relative scroll-mt-6 overflow-hidden bg-biru-tua"
    >
      <Image
        src="/images/rapor/latar-cara.svg"
        alt=""
        width={1440}
        height={560}
        className="absolute top-0 left-0 h-full w-full max-w-none object-cover"
      />
      <div className="page-x relative flex flex-col gap-[30px] pt-[88px] pb-24">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="flex flex-col gap-2.5">
            <SectionLabel tone="light">Rekapitulasi</SectionLabel>
            <h2 className="font-serif text-[40px] leading-[1.12] font-bold text-white">
              Akuntabilitas tiap instansi
            </h2>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <label className="sr-only" htmlFor="cari-instansi">
              Cari instansi
            </label>
            <input
              id="cari-instansi"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari instansi"
              className="w-[200px] rounded-xl border-[1.5px] border-white/40 bg-white/8 px-[18px] py-[11px] text-base text-white/75 placeholder:text-white/75"
            />
            {FILTERS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                className={cn(
                  "rounded-xl border-[1.5px] px-5 py-[11px] text-base font-semibold",
                  filter === value
                    ? "border-kunyit bg-kunyit text-biru-tua"
                    : "border-white/50 bg-transparent text-white",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-[28px] border-[1.5px] border-garis-tegas bg-white">
          <div
            role="table"
            aria-label="Rekapitulasi akuntabilitas instansi"
            className="min-w-[1040px]"
          >
            <div
              role="row"
              className={cn(
                ROW_GRID,
                "bg-biru-muda py-4 text-[15px] font-bold text-biru-tua",
              )}
            >
              <span role="columnheader">Peringkat</span>
              <span role="columnheader">Instansi pelaksana</span>
              <span role="columnheader">Realisasi</span>
              <span role="columnheader">Rusak dini</span>
              <span role="columnheader">Klarifikasi</span>
              <span role="columnheader" aria-hidden />
            </div>
            {visible.length === 0 && (
              <p className="border-t border-garis px-8 py-10 text-center text-base text-teks-redup">
                Tidak ada instansi yang cocok dengan pencarianmu.
              </p>
            )}
            {visible.map((agency) => {
              const onTarget = agency.matchPct >= MATCH_TARGET_PCT;
              const answeredPct = agency.clarificationTotal
                ? (agency.clarificationResolvedCount /
                    agency.clarificationTotal) *
                  100
                : 0;
              return (
                <div
                  key={agency.agencyId}
                  role="row"
                  className={cn(ROW_GRID, "border-t border-garis py-3.5")}
                >
                  <span
                    role="cell"
                    className="font-serif text-[28px] font-bold text-biru-tua"
                  >
                    #{agency.rank}
                  </span>
                  <span role="cell" className="flex items-center gap-3 pr-4">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-biru-muda">
                      <Image
                        src="/images/rapor/ikon-gedung-kecil.svg"
                        alt=""
                        width={20}
                        height={20}
                      />
                    </span>
                    <span className="text-lg font-bold text-teks">
                      {agency.agencyName}
                    </span>
                  </span>
                  <span role="cell" className="flex items-center gap-3">
                    <RingChart
                      value={agency.matchPct}
                      label={`${Math.round(agency.matchPct)} persen program sesuai`}
                      size={44}
                      tone={onTarget ? "utama" : "kunyit"}
                    >
                      <span className="sr-only">
                        {Math.round(agency.matchPct)}%
                      </span>
                    </RingChart>
                    <span
                      className={cn(
                        "text-xl font-extrabold",
                        onTarget ? "text-biru-utama" : "text-bata",
                      )}
                    >
                      {Math.round(agency.matchPct)}%
                    </span>
                  </span>
                  <span role="cell">
                    <Pill
                      tone={
                        agency.postHandoverDecayCount > 0 ? "bata" : "outline"
                      }
                    >
                      {agency.postHandoverDecayCount} kasus
                    </Pill>
                  </span>
                  <span role="cell" className="flex flex-col gap-1.5">
                    <span className="text-[15px] font-medium text-teks">
                      {agency.clarificationResolvedCount} dari{" "}
                      {agency.clarificationTotal} dijawab
                    </span>
                    <ProgressBar
                      value={answeredPct}
                      label={`Klarifikasi dijawab ${agency.agencyName}`}
                      trackClass="bg-biru-muda"
                      className="w-[150px]"
                    />
                  </span>
                  <span role="cell" className="flex justify-end">
                    <Link
                      href={`/jelajah?agencyId=${agency.agencyId}`}
                      className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-biru-utama px-4 py-2.5 text-[15px] font-semibold whitespace-nowrap text-biru-utama hover:bg-biru-muda"
                    >
                      Lihat program
                      <Image
                        src="/images/rapor/panah-biru.svg"
                        alt=""
                        width={16}
                        height={16}
                      />
                    </Link>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
