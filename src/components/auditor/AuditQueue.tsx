"use client";

import Link from "next/link";
import { Pager } from "@/components/ui/Pager";
import { Pill } from "@/components/ui/Pill";
import { cn } from "@/lib/cn";
import { cleanDisplayName, formatDate, formatRupiahShort } from "@/lib/format";
import { AUDITOR_DECISION_LABELS, GAP_RULE_SHORT_LABELS } from "@/lib/labels";
import type {
  ClarificationQueueItemDto,
  GapAlertDto,
  ProgramSummaryDto,
} from "@/types";

export const QUEUE_PAGE_SIZE = 5;

export type QueueFilter = "all" | "anomaly" | "needs_review";

const FILTERS: { value: QueueFilter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "anomaly", label: "Anomali" },
  { value: "needs_review", label: "Perlu cek" },
];

export type QueueItem = {
  rank: number;
  program: ProgramSummaryDto;
  alerts: GapAlertDto[];
  latest: ClarificationQueueItemDto | undefined;
};

type AuditQueueProps = {
  items: QueueItem[];
  total: number;
  page: number;
  filter: QueueFilter;
  selectedId: string | null;
  onFilter: (filter: QueueFilter) => void;
  onPageChange: (page: number) => void;
  onSelect: (programId: string) => void;
};

function describeProgress(
  latest: ClarificationQueueItemDto | undefined,
): string {
  if (!latest) return "Belum ada klarifikasi OPD";
  if (latest.auditorDecision === "pending")
    return `Klarifikasi OPD ${formatDate(latest.createdAt)}`;
  return `Diputuskan: ${AUDITOR_DECISION_LABELS[latest.auditorDecision]}`;
}

function QueueCard({
  item,
  selected,
  onSelect,
}: {
  item: QueueItem;
  selected: boolean;
  onSelect: () => void;
}) {
  const { rank, program, alerts, latest } = item;
  const score = Math.round(program.realityGapScore);

  return (
    <li
      className={cn(
        "flex flex-col gap-[18px] rounded-3xl bg-white p-5 transition-[border-color,box-shadow] duration-200 sm:p-7",
        selected
          ? "border-[2.5px] border-biru-utama shadow-[0_8px_22px_#0f295c12]"
          : "border-[1.5px] border-garis-tegas hover:border-biru-utama/50",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-serif text-[28px] font-bold tabular-nums text-biru-utama sm:text-[30px]">
            #{rank}
          </span>
          <span className="text-[15px] font-medium text-teks-redup">
            {program.code} {cleanDisplayName(program.agency.name)}
          </span>
        </div>
        {program.verificationStatus === "anomaly" ? (
          <Pill tone="bata" className="py-[7px] pr-4 pl-4">
            Skor {score}, anomali
          </Pill>
        ) : (
          <Pill tone="kunyit" className="py-[7px] pr-4 pl-4">
            Skor {score}, perlu cek
          </Pill>
        )}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <h3 className="min-w-0 flex-1 font-serif text-[21px] leading-[1.25] font-bold text-biru-tua sm:text-[22px]">
          <Link href={`/programs/${program.id}`} className="hover:text-biru-utama hover:underline">
            {cleanDisplayName(program.title)}
          </Link>
        </h3>
        <span className="shrink-0 text-[20px] font-extrabold tabular-nums text-biru-utama sm:text-[22px]">
          {formatRupiahShort(program.budgetAllocated)}
        </span>
      </div>
      {alerts.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {alerts.map(({ id, ruleCode, scoreWeight }) => (
            <li
              key={id}
              className="rounded-[10px] border border-garis bg-latar px-[13px] py-[7px] text-[15px] font-medium text-teks"
            >
              {GAP_RULE_SHORT_LABELS[ruleCode]} +{Math.round(scoreWeight)}
            </li>
          ))}
        </ul>
      )}
      <div className="h-px bg-garis" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-base font-medium text-teks-redup">
          {describeProgress(latest)}
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/programs/${program.id}`}
            className="inline-flex min-h-11 items-center rounded-xl border border-garis-tegas px-4 text-[15px] font-semibold text-biru-tua hover:border-biru-utama hover:text-biru-utama"
          >
            Lihat detail
          </Link>
          <button
            type="button"
            aria-pressed={selected}
            onClick={onSelect}
            className={cn(
              "min-h-11 rounded-xl border-[1.5px] border-biru-utama px-[22px] py-2.5 text-base font-semibold",
              selected
                ? "bg-biru-utama text-white"
                : "text-biru-utama hover:bg-biru-muda",
            )}
          >
            {selected ? "Sedang ditinjau" : "Tinjau kasus"}
          </button>
        </div>
      </div>
    </li>
  );
}

export function AuditQueue({
  items,
  total,
  page,
  filter,
  selectedId,
  onFilter,
  onPageChange,
  onSelect,
}: AuditQueueProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-[28px] font-bold text-biru-tua sm:text-[32px]">
          Antrean pemeriksaan
        </h2>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => onFilter(value)}
              className={cn(
                "min-h-11 rounded-xl border-[1.5px] px-4 py-2 text-[15px] font-semibold transition-colors duration-150 sm:px-[18px]",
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
      {items.length === 0 ? (
        <p className="rounded-3xl border-[1.5px] border-garis-tegas px-7 py-10 text-center text-base text-teks-redup">
          Tidak ada kasus pada antrean ini.
        </p>
      ) : (
        <ul className="flex flex-col gap-5">
          {items.map((item) => (
            <QueueCard
              key={item.program.id}
              item={item}
              selected={item.program.id === selectedId}
              onSelect={() => onSelect(item.program.id)}
            />
          ))}
        </ul>
      )}
      <Pager
        page={page}
        pageSize={QUEUE_PAGE_SIZE}
        total={total}
        noun="kasus"
        onChange={onPageChange}
      />
    </div>
  );
}
