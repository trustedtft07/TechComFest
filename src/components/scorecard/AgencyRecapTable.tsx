"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Pager, paginate } from "@/components/ui/Pager";
import { Pill } from "@/components/ui/Pill";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { RingChart } from "@/components/ui/RingChart";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { cn } from "@/lib/cn";
import { cleanDisplayName } from "@/lib/format";
import { MATCH_TARGET_PCT, type RankedAgency } from "@/lib/scorecard";
import type { ProgramType } from "@/types";

const FILTERS: { value: ProgramType | "all"; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "infrastructure", label: "Infrastruktur" },
  { value: "aid", label: "Bantuan" },
];

const MOBILE_PAGE_SIZE = 3;
const DESKTOP_PAGE_SIZE = 6;

function answeredShare({
  clarificationResolvedCount,
  clarificationTotal,
}: RankedAgency) {
  return clarificationTotal
    ? (clarificationResolvedCount / clarificationTotal) * 100
    : 0;
}

function AgencyCard({ agency }: { agency: RankedAgency }) {
  const onTarget = agency.matchPct >= MATCH_TARGET_PCT;
  const decay = agency.postHandoverDecayCount;
  const displayName = cleanDisplayName(agency.agencyName);

  return (
    <li className="flex min-w-0 flex-col gap-3.5 rounded-[22px] border-[1.5px] border-garis-tegas bg-white p-[18px]">
      <div className="flex items-start gap-3">
        <RingChart
          value={agency.matchPct}
          label={`${Math.round(agency.matchPct)} persen program sesuai`}
          size={64}
          tone={onTarget ? "utama" : "kunyit"}
        >
          <span
            className={cn(
              "text-base font-extrabold tabular-nums",
              onTarget ? "text-biru-utama" : "text-bata",
            )}
          >
            {Math.round(agency.matchPct)}%
          </span>
        </RingChart>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-serif text-base font-bold text-kunyit-tua">
              #{agency.rank}
            </span>
            <Pill
              tone={decay > 0 ? "bata" : "outline"}
              className="shrink-0 px-3 py-1 text-[13px]"
            >
              {decay} kasus
            </Pill>
          </div>
          <span className="text-lg leading-snug font-bold text-biru-tua">
            {displayName}
          </span>
        </div>
      </div>
      <p className="text-[15px] font-medium text-teks">
        {agency.clarificationResolvedCount} dari {agency.clarificationTotal}{" "}
        dijawab
      </p>
      <ProgressBar
        value={answeredShare(agency)}
        label={`Klarifikasi dijawab ${displayName}`}
        trackClass="bg-biru-muda"
      />
      <Link
        href={`/jelajah?agencyId=${agency.agencyId}`}
        className="flex min-h-11 items-center justify-center rounded-xl border-[1.5px] border-biru-utama text-base font-bold text-biru-utama hover:bg-biru-muda"
      >
        Lihat program
      </Link>
    </li>
  );
}

const ROW_GRID =
  "grid min-w-[1080px] grid-cols-[72px_minmax(220px,1.4fr)_150px_140px_185px_minmax(160px,auto)] items-center gap-4 px-7";

export function AgencyRecapTable({ agencies }: { agencies: RankedAgency[] }) {
  const [filter, setFilter] = useState<ProgramType | "all">("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [desktopPage, setDesktopPage] = useState(1);

  const keyword = search.trim().toLowerCase();
  const visible = agencies.filter(
    ({ agencyName, programTypes }) =>
      (filter === "all" || programTypes.includes(filter)) &&
      agencyName.toLowerCase().includes(keyword),
  );

  const mobile = paginate(visible, page, MOBILE_PAGE_SIZE);
  const desktop = paginate(visible, desktopPage, DESKTOP_PAGE_SIZE);

  return (
    <section
      id="rekapitulasi"
      className="relative scroll-mt-28 overflow-hidden bg-latar lg:bg-biru-tua"
    >
      <Image
        src="/images/peta-indonesia.svg"
        alt=""
        width={760}
        height={276}
        className="pointer-events-none absolute inset-0 hidden size-full max-w-none object-cover brightness-0 invert opacity-10 lg:block"
      />
      <div className="page-x relative flex flex-col gap-7 pt-16 pb-16 lg:gap-10 lg:pt-28 lg:pb-28">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="flex flex-col gap-2.5">
            <SectionLabel tone="light-desktop">Rekapitulasi</SectionLabel>
            <h2 className="font-serif text-[30px] sm:text-[40px] leading-[1.12] font-bold text-biru-tua lg:text-white">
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
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
                setDesktopPage(1);
              }}
              placeholder="Cari instansi"
              className="w-full rounded-xl border-[1.5px] border-garis-tegas bg-white px-[18px] py-[11px] text-base text-teks placeholder:text-teks-redup lg:w-[200px] lg:border-white/40 lg:bg-white/8 lg:text-white/75 lg:placeholder:text-white/75"
            />
            {FILTERS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => {
                  setFilter(value);
                  setPage(1);
                  setDesktopPage(1);
                }}
                className={cn(
                  "rounded-xl border-[1.5px] px-5 py-[11px] text-base font-semibold transition-colors duration-150",
                  filter === value
                    ? "border-kunyit bg-kunyit text-biru-tua"
                    : "border-garis-tegas bg-white text-biru-tua hover:border-biru-utama lg:border-white/50 lg:bg-transparent lg:text-white lg:hover:border-white lg:hover:bg-white/10",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <ul className="flex flex-col gap-3.5 lg:hidden">
          {mobile.items.map((agency) => (
            <AgencyCard key={agency.agencyId} agency={agency} />
          ))}
          {visible.length === 0 && (
            <li className="py-6 text-center text-base text-teks-redup">
              Tidak ada instansi yang cocok dengan pencarianmu.
            </li>
          )}
        </ul>
        <div className="lg:hidden">
          <Pager
            page={mobile.page}
            pageSize={MOBILE_PAGE_SIZE}
            total={visible.length}
            noun="instansi"
            onChange={setPage}
          />
        </div>

        <div className="hidden overflow-x-auto rounded-[28px] border-[1.5px] border-garis-tegas bg-white lg:block">
          <div
            role="table"
            aria-label="Rekapitulasi akuntabilitas instansi"
            className="min-w-[1080px]"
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
            {desktop.items.map((agency) => {
              const onTarget = agency.matchPct >= MATCH_TARGET_PCT;
              const answeredPct = answeredShare(agency);
              return (
                <div
                  key={agency.agencyId}
                  role="row"
                  className={cn(ROW_GRID, "border-t border-garis py-3.5 transition-colors duration-150 hover:bg-latar/70")}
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
                      {cleanDisplayName(agency.agencyName)}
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
                      className="group inline-flex items-center gap-2 rounded-xl border-[1.5px] border-biru-utama px-4 py-2.5 text-[15px] font-semibold whitespace-nowrap text-biru-utama transition-colors duration-150 hover:bg-biru-muda"
                    >
                      Lihat program
                      <Image
                        src="/images/rapor/panah-biru.svg"
                        alt=""
                        width={16}
                        height={16}
                        className="transition-transform duration-150 group-hover:translate-x-0.5"
                      />
                    </Link>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="hidden lg:block">
          <Pager
            page={desktop.page}
            pageSize={DESKTOP_PAGE_SIZE}
            total={visible.length}
            noun="instansi"
            onDark
            onChange={setDesktopPage}
          />
        </div>
      </div>
    </section>
  );
}
