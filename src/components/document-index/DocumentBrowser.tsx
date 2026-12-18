"use client";

import { ArrowRight, MagnifyingGlass, Funnel } from "@phosphor-icons/react";
import * as Dialog from "@radix-ui/react-dialog";
import Image from "next/image";
import { Fragment, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/StateMessage";
import { Pager } from "@/components/ui/Pager";
import { cn } from "@/lib/cn";
import {
  cleanDisplayName,
  formatRupiahShort,
  VERIFICATION_STATUS_SHORT_LABELS,
} from "@/lib/format";
import { getProgramGap, getProgramPhotoUrl } from "@/lib/program-view";
import type { ProgramSummaryDto, VerificationStatus } from "@/types";

const PAGE_SIZE = 5;
const POPULAR_TERMS = ["Jembatan", "Puskesmas", "Aspal", "Bibit"];

const TYPE_OPTIONS = [
  { value: "all", label: "Semua" },
  { value: "infrastructure", label: "Infrastruktur" },
  { value: "aid", label: "Bantuan" },
] as const;

const STATUS_STYLES: Record<VerificationStatus, string> = {
  verified: "bg-biru-muda text-biru-utama",
  needs_review: "bg-[#f5ecd7] text-[#8a6a1f]",
  anomaly: "bg-anomali-latar text-bata",
};

const SCORE_LEGEND = [
  {
    range: "0-29",
    name: "Sesuai",
    note: "Dana sebanding bukti",
    tone: "bg-biru-utama text-white",
  },
  {
    range: "30-64",
    name: "Perlu cek",
    note: "Ada selisih sedang",
    tone: "bg-kunyit text-biru-tua",
  },
  {
    range: "65+",
    name: "Anomali",
    note: "Wajib klarifikasi",
    tone: "bg-bata text-white",
  },
] as const;

const SORTS = {
  score: {
    label: "Skor celah tertinggi",
    compare: (a: ProgramSummaryDto, b: ProgramSummaryDto) =>
      b.realityGapScore - a.realityGapScore,
  },
  budget: {
    label: "Anggaran terbesar",
    compare: (a: ProgramSummaryDto, b: ProgramSummaryDto) =>
      b.budgetAllocated - a.budgetAllocated,
  },
  title: {
    label: "Judul A-Z",
    compare: (a: ProgramSummaryDto, b: ProgramSummaryDto) =>
      a.title.localeCompare(b.title, "id"),
  },
} as const;

type SortKey = keyof typeof SORTS;
type TypeFilter = (typeof TYPE_OPTIONS)[number]["value"];
type Draft = {
  type: TypeFilter;
  agency: string | null;
  status: VerificationStatus | null;
  sort: SortKey;
};

const DEFAULT_DRAFT: Draft = {
  type: "all",
  agency: null,
  status: null,
  sort: "score",
};

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

function matchesDocumentQuery(program: ProgramSummaryDto, query: string): boolean {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return true;

  const codeLower = program.code.toLowerCase();
  const searchableFields = [
    codeLower,
    cleanDisplayName(program.title).toLowerCase(),
    program.regionName.toLowerCase(),
    program.category.toLowerCase(),
    cleanDisplayName(program.agency.name).toLowerCase(),
  ];

  return tokens.every((token) => {
    if (codeLower.includes(token)) return true;
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const wordStart = new RegExp(`(?:^|[\\s\\-/&(),.])${escaped}`, "i");
    return searchableFields.some((field) => wordStart.test(field));
  });
}

function MiniBar({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "utama" | "bata";
}) {
  return (
    <div className="flex items-center gap-2.5 text-xs text-teks-redup">
      <span className="w-16 shrink-0">{label}</span>
      <span className="h-1.5 w-20 overflow-hidden rounded-full bg-biru-muda xl:w-28">
        <span
          className={cn(
            "animate-bar block h-full rounded-full",
            tone === "utama" ? "bg-biru-utama" : "bg-bata",
          )}
          style={{ width: `${Math.min(100, value)}%` }}
        />
      </span>
      <span className="font-bold tabular-nums text-teks">{Math.round(value)}%</span>
    </div>
  );
}

const SCORE_FILTERS: { label: string; value: VerificationStatus | null }[] = [
  { label: "Semua", value: null },
  { label: "Wajib klarifikasi", value: "anomaly" },
  { label: "Perlu dicek", value: "needs_review" },
  { label: "Sesuai", value: "verified" },
];

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "min-h-11 rounded-full border-[1.5px] px-4 py-2 text-sm font-semibold",
        active
          ? "border-biru-utama bg-biru-utama text-white"
          : "border-garis-tegas bg-white text-biru-tua",
      )}
    >
      {children}
    </button>
  );
}

function MobileDocumentCard({ program }: { program: ProgramSummaryDto }) {
  return (
    <li className="flex flex-col gap-3 rounded-3xl border-[1.5px] border-garis-tegas bg-white p-5 lg:hidden">
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full bg-biru-muda px-3 py-1 text-[13px] font-semibold text-biru-tua">
          {program.code}
        </span>
        <span
          className={cn(
            "rounded-full px-3 py-1 text-[13px] font-bold",
            STATUS_STYLES[program.verificationStatus],
          )}
        >
          Skor {Math.round(program.realityGapScore)}
        </span>
      </div>
      <h3 className="font-serif text-xl leading-tight font-bold text-biru-tua">
        {cleanDisplayName(program.title)}
      </h3>
      <p className="text-[15px] text-teks-redup">
        {cleanDisplayName(program.agency.name)}
      </p>
      <Button
        href={`/programs/${program.id}/dokumen`}
        variant="outline"
        className="w-full border-[1.5px]"
      >
        Buka dokumen
      </Button>
    </li>
  );
}

function DocumentRow({ program }: { program: ProgramSummaryDto }) {
  const gap = getProgramGap(program);
  return (
    <li className="group lift hidden flex-wrap items-center gap-4 rounded-3xl border-[1.5px] border-garis bg-white p-4 hover:border-biru-utama/40 lg:flex xl:flex-nowrap">
      <div className="relative h-24 w-[108px] shrink-0 overflow-hidden rounded-2xl xl:w-[130px]">
        <Image
          src={getProgramPhotoUrl(program)}
          alt=""
          fill
          sizes="130px"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-biru-tua px-2.5 py-1 font-bold text-white">
            {program.code}
          </span>
          <span className="text-teks-redup">
            {cleanDisplayName(program.agency.name)}
          </span>
        </p>
        <h3 className="font-serif text-xl leading-tight font-bold text-biru-tua">
          {cleanDisplayName(program.title)}
        </h3>
        <div className="flex flex-wrap items-end gap-x-5 gap-y-1">
          <span className="text-base font-bold tabular-nums text-teks">
            {formatRupiahShort(program.budgetAllocated)}
          </span>
          <div className="flex flex-col gap-1">
            <MiniBar
              label="Dana cair"
              value={program.disbursementPct}
              tone="utama"
            />
            <MiniBar label="Bukti fisik" value={gap.actualPct} tone="bata" />
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <div
          className={cn(
            "flex w-[92px] shrink-0 flex-col items-center justify-center rounded-2xl px-2.5 py-2.5 text-center",
            STATUS_STYLES[program.verificationStatus],
          )}
        >
          <span className="font-serif text-[28px] leading-none font-bold tabular-nums">
            {Math.round(program.realityGapScore)}
          </span>
          <span className="mt-1 text-[11px] leading-tight font-bold">
            {VERIFICATION_STATUS_SHORT_LABELS[program.verificationStatus]}
          </span>
        </div>
        <Button
          href={`/programs/${program.id}/dokumen`}
          variant="outline"
          className="shrink-0 gap-2 border-[1.5px] px-3.5 xl:px-4"
        >
          Buka dokumen <ArrowRight size={14} weight="bold" aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}

export function DocumentBrowser({
  programs,
  initialQuery,
}: {
  programs: ProgramSummaryDto[];
  initialQuery: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [agencies, setAgencies] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<VerificationStatus[]>([]);
  const [sort, setSort] = useState<SortKey>("score");
  const [page, setPage] = useState(1);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(DEFAULT_DRAFT);

  const agencyOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { agency } of programs)
      counts.set(agency.name, (counts.get(agency.name) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [programs]);

  const visible = programs
    .filter(
      (program) =>
        (typeFilter === "all" || program.programType === typeFilter) &&
        (agencies.length === 0 || agencies.includes(program.agency.name)) &&
        (statuses.length === 0 ||
          statuses.includes(program.verificationStatus)) &&
        matchesDocumentQuery(program, query),
    )
    .sort(SORTS[sort].compare);

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageItems = visible.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  function change<T>(setter: (value: T) => void, value: T) {
    setter(value);
    setPage(1);
  }

  const activeFilters =
    Number(typeFilter !== "all") +
    Number(agencies.length > 0) +
    Number(statuses.length > 0);

  function openSheet(open: boolean) {
    setSheetOpen(open);
    if (!open) return;
    setDraft({
      type: typeFilter,
      agency: agencies[0] ?? null,
      status: statuses[0] ?? null,
      sort,
    });
  }

  function applyDraft() {
    setTypeFilter(draft.type);
    setAgencies(draft.agency ? [draft.agency] : []);
    setStatuses(draft.status ? [draft.status] : []);
    setSort(draft.sort);
    setPage(1);
    setSheetOpen(false);
  }

  function reset() {
    setQuery("");
    setTypeFilter("all");
    setAgencies([]);
    setStatuses([]);
    setPage(1);
  }

  return (
    <>
      <section className="page-x flex flex-col gap-3.5 bg-biru-muda py-10 lg:hidden">
        <p className="text-sm font-bold tracking-[0.04em] text-biru-utama uppercase">
          Dokumen program
        </p>
        <h1 className="font-serif text-[30px] leading-[1.12] font-bold text-biru-tua">
          Dokumen yang bisa dicetak
        </h1>
        <p className="text-base leading-normal text-teks-redup">
          Setiap program punya satu lembar dokumen A4: ringkasan, rincian
          termin, dan jejak laporan warga.
        </p>
      </section>

      <section className="page-x flex flex-col gap-4 bg-latar pt-7 pb-4 lg:hidden">
        <label className="flex items-center gap-3 rounded-2xl border-[1.5px] border-garis-tegas bg-white px-4 focus-within:border-biru-utama focus-within:ring-2 focus-within:ring-biru-utama">
          <MagnifyingGlass
            size={18}
            className="text-teks-redup"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => change(setQuery, event.target.value)}
            placeholder="Cari kode atau judul program"
            aria-label="Cari dokumen"
            className="min-h-14 flex-1 bg-transparent text-base text-teks placeholder:text-teks-redup focus:outline-none"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2.5">
          <Dialog.Root open={sheetOpen} onOpenChange={openSheet}>
            <Dialog.Trigger className="min-h-11 rounded-2xl border-[1.5px] border-biru-utama bg-white px-5 text-[15px] font-bold text-biru-utama">
              Filter{activeFilters > 0 && ` (${activeFilters})`}
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="animate-overlay fixed inset-0 z-[1300] bg-biru-tua/60" />
              <Dialog.Content className="animate-dialog fixed inset-x-0 bottom-0 z-[1301] flex max-h-[88vh] flex-col gap-5 overflow-y-auto rounded-t-[28px] bg-white px-5 pt-3 pb-0 focus:outline-none">
                <span
                  aria-hidden
                  className="mx-auto h-1 w-10 rounded-full bg-garis-tegas"
                />
                <div className="flex items-center justify-between">
                  <Dialog.Title className="font-serif text-2xl font-bold text-biru-tua">
                    Filter dokumen
                  </Dialog.Title>
                  <button
                    type="button"
                    onClick={() => setDraft(DEFAULT_DRAFT)}
                    className="text-sm font-bold text-bata"
                  >
                    Atur ulang
                  </button>
                </div>
                <Dialog.Description className="sr-only">
                  Pilih instansi, jenis, skor celah, dan urutan dokumen.
                </Dialog.Description>
                <fieldset className="flex flex-col gap-2.5">
                  <legend className="pb-1 text-xs font-bold tracking-[1.2px] text-teks-redup uppercase">
                    Instansi
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    <Chip
                      active={draft.agency === null}
                      onClick={() => setDraft({ ...draft, agency: null })}
                    >
                      Semua
                    </Chip>
                    {agencyOptions.map(([name]) => (
                      <Chip
                        key={name}
                        active={draft.agency === name}
                        onClick={() => setDraft({ ...draft, agency: name })}
                      >
                        {cleanDisplayName(name)}
                      </Chip>
                    ))}
                  </div>
                </fieldset>
                <fieldset className="flex flex-col gap-2.5">
                  <legend className="pb-1 text-xs font-bold tracking-[1.2px] text-teks-redup uppercase">
                    Jenis
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {TYPE_OPTIONS.map(({ value, label }) => (
                      <Chip
                        key={value}
                        active={draft.type === value}
                        onClick={() => setDraft({ ...draft, type: value })}
                      >
                        {label}
                      </Chip>
                    ))}
                  </div>
                </fieldset>
                <fieldset className="flex flex-col gap-2.5">
                  <legend className="pb-1 text-xs font-bold tracking-[1.2px] text-teks-redup uppercase">
                    Skor celah
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {SCORE_FILTERS.map(({ label, value }) => (
                      <Chip
                        key={label}
                        active={draft.status === value}
                        onClick={() => setDraft({ ...draft, status: value })}
                      >
                        {label}
                      </Chip>
                    ))}
                  </div>
                </fieldset>
                <fieldset className="flex flex-col gap-2.5">
                  <legend className="pb-1 text-xs font-bold tracking-[1.2px] text-teks-redup uppercase">
                    Urutan
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(SORTS) as SortKey[]).map((key) => (
                      <Chip
                        key={key}
                        active={draft.sort === key}
                        onClick={() => setDraft({ ...draft, sort: key })}
                      >
                        {SORTS[key].label}
                      </Chip>
                    ))}
                  </div>
                </fieldset>
                <div className="sticky bottom-0 -mx-5 grid grid-cols-2 gap-3 border-t border-garis bg-white px-5 pt-3 pb-5">
                  <Dialog.Close className="min-h-12 rounded-2xl border-[1.5px] border-biru-utama font-bold text-biru-utama">
                    Batal
                  </Dialog.Close>
                  <button
                    type="button"
                    onClick={applyDraft}
                    className="min-h-12 rounded-2xl bg-biru-utama font-bold text-white"
                  >
                    Terapkan filter
                  </button>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          <Chip
            active={statuses.length === 0}
            onClick={() => change(setStatuses, [])}
          >
            Semua
          </Chip>
          <Chip
            active={statuses.length === 1 && statuses[0] === "anomaly"}
            onClick={() => change(setStatuses, ["anomaly"])}
          >
            Skor tinggi
          </Chip>
        </div>
        <p className="text-sm text-teks-redup">
          Menampilkan{" "}
          {visible.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}-
          {Math.min(visible.length, currentPage * PAGE_SIZE)} dari{" "}
          {visible.length} dokumen, urut {SORTS[sort].label.toLowerCase()}.
        </p>
      </section>

      <section className="page-x hidden flex-col items-start justify-between gap-12 bg-biru-tua py-16 lg:flex lg:flex-row lg:items-center lg:py-24">
        <div className="animate-fade-up flex max-w-[560px] flex-col gap-4">
          <p className="text-[15px] font-semibold tracking-[0.04em] text-kunyit uppercase sm:text-base">
            Dokumen program
          </p>
          <h1 className="font-serif text-[36px] leading-[1.1] font-bold text-white lg:text-[48px]">
            Semua dokumen program, bisa kamu baca sendiri.
          </h1>
          <p className="text-base leading-normal text-white/85">
            Setiap program punya lembar dokumen: anggaran, termin, bukti foto,
            dan skor celahnya. Cari, saring, lalu buka atau cetak.
          </p>
        </div>
        <div
          style={{ animationDelay: "100ms" }}
          className="animate-pop flex w-full max-w-[460px] flex-col gap-3 rounded-tl-[28px] rounded-tr-[90px] rounded-b-[28px] bg-white p-6"
        >
          <h2 className="font-serif text-xl font-bold text-biru-tua">
            Cari dokumen
          </h2>
          <label className="flex items-center gap-3 rounded-xl border-[1.5px] border-garis-tegas bg-latar px-4 focus-within:border-biru-utama focus-within:ring-2 focus-within:ring-biru-utama">
            <MagnifyingGlass
              size={18}
              className="text-teks-redup"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => change(setQuery, event.target.value)}
              placeholder="Kode, judul, desa, atau instansi"
              aria-label="Cari dokumen"
              className="min-h-12 flex-1 bg-transparent text-base text-teks placeholder:text-teks-redup focus:outline-none"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-teks-redup">
              Pencarian populer
            </span>
            {POPULAR_TERMS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => change(setQuery, term)}
                className="rounded-full border border-garis bg-biru-muda px-3 py-1 text-xs font-bold text-biru-tua hover:bg-biru-langit"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="page-x grid gap-8 bg-latar pt-4 pb-16 lg:grid-cols-[248px_1fr] lg:gap-10 lg:py-24 xl:grid-cols-[280px_1fr]">
        <aside className="hidden flex-col gap-5 lg:flex">
          <div className="flex flex-col gap-5 rounded-3xl border-[1.5px] border-garis bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-biru-tua">
                <Funnel size={18} weight="bold" aria-hidden="true" /> Saring
                dokumen
              </h2>
              <button
                type="button"
                onClick={reset}
                className="text-sm font-bold text-biru-utama"
              >
                Reset
              </button>
            </div>
            <fieldset className="flex flex-col gap-2">
              <legend className="pb-1 text-xs font-bold tracking-[1.2px] text-teks-redup uppercase">
                Jenis
              </legend>
              {TYPE_OPTIONS.map(({ value, label }) => (
                <label
                  key={value}
                  className="flex items-center gap-2.5 text-sm text-teks"
                >
                  <input
                    type="radio"
                    name="jenis"
                    checked={typeFilter === value}
                    onChange={() => change(setTypeFilter, value)}
                    className="size-4 accent-biru-utama"
                  />
                  {label}
                </label>
              ))}
            </fieldset>
            <fieldset className="flex flex-col gap-2">
              <legend className="pb-1 text-xs font-bold tracking-[1.2px] text-teks-redup uppercase">
                Instansi
              </legend>
              {agencyOptions.map(([name, count]) => (
                <label
                  key={name}
                  className="flex items-center gap-2.5 text-sm text-teks"
                >
                  <input
                    type="checkbox"
                    checked={agencies.includes(name)}
                    onChange={() => change(setAgencies, toggle(agencies, name))}
                    className="size-4 accent-biru-utama"
                  />
                  <span className="flex-1">{cleanDisplayName(name)}</span>
                  <span className="text-xs text-teks-redup">{count}</span>
                </label>
              ))}
            </fieldset>
            <fieldset className="flex flex-col gap-2">
              <legend className="pb-1 text-xs font-bold tracking-[1.2px] text-teks-redup uppercase">
                Status skor
              </legend>
              {(
                Object.keys(
                  VERIFICATION_STATUS_SHORT_LABELS,
                ) as VerificationStatus[]
              ).map((status) => (
                <label
                  key={status}
                  className="flex items-center gap-2.5 text-sm text-teks"
                >
                  <input
                    type="checkbox"
                    checked={statuses.includes(status)}
                    onChange={() =>
                      change(setStatuses, toggle(statuses, status))
                    }
                    className="size-4 accent-biru-utama"
                  />
                  {VERIFICATION_STATUS_SHORT_LABELS[status]}
                </label>
              ))}
            </fieldset>
          </div>
          <div className="flex flex-col gap-3 rounded-3xl rounded-tr-[64px] bg-biru-tua p-5 text-white">
            <h2 className="font-serif text-lg font-bold">Cara membaca skor</h2>
            <ul className="flex flex-col gap-2.5">
              {SCORE_LEGEND.map(({ range, name, note, tone }) => (
                <li key={range} className="flex items-center gap-3">
                  <span
                    className={cn(
                      "w-14 rounded-lg py-1 text-center text-xs font-bold",
                      tone,
                    )}
                  >
                    {range}
                  </span>
                  <span className="flex flex-col leading-tight">
                    <span className="text-sm font-bold">{name}</span>
                    <span className="text-xs text-white/70">{note}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-3 rounded-tl-[28px] rounded-tr-[28px] rounded-b-[28px] bg-kunyit p-5 lg:rounded-tr-[80px]">
            <h2 className="font-serif text-lg font-bold text-biru-tua">
              Belum paham isi dokumen?
            </h2>
            <p className="text-sm text-biru-tua">
              Panduan menjelaskan cara membaca anggaran, termin, dan bukti foto.
            </p>
            <Button
              href="/panduan"
              variant="dark"
              className="self-start px-5 py-2.5"
            >
              Buka panduan
            </Button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-5">
          <div className="hidden flex-wrap items-center justify-between gap-3 lg:flex">
            <p className="font-serif text-lg font-bold text-biru-tua">
              {visible.length} dokumen
            </p>
            <label className="flex items-center gap-2 text-sm text-teks-redup">
              Urut:
              <select
                value={sort}
                onChange={(event) =>
                  change(setSort, event.target.value as SortKey)
                }
                className="rounded-xl border-[1.5px] border-garis-tegas bg-white px-3 py-2 text-sm font-semibold text-teks"
              >
                {(Object.keys(SORTS) as SortKey[]).map((key) => (
                  <option key={key} value={key}>
                    {SORTS[key].label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {pageItems.length === 0 ? (
            <EmptyState
              title="Dokumen tidak ditemukan"
              text="Coba kata kunci lain atau longgarkan filter jenis, instansi, dan status."
              action={<Button onClick={reset}>Reset pencarian</Button>}
              className="bg-white"
            />
          ) : (
            <ul className="flex flex-col gap-5 sm:gap-6">
              {pageItems.map((program) => (
                <Fragment key={program.id}>
                  <MobileDocumentCard program={program} />
                  <DocumentRow program={program} />
                </Fragment>
              ))}
            </ul>
          )}
          <Pager
            page={currentPage}
            pageSize={PAGE_SIZE}
            total={visible.length}
            noun="dokumen"
            onChange={setPage}
          />
        </div>
      </section>
    </>
  );
}
