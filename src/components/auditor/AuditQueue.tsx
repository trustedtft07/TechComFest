"use client";

import Link from "next/link";
import { useState } from "react";
import { Pager, paginate } from "@/components/ui/Pager";
import { Pill } from "@/components/ui/Pill";
import { cn } from "@/lib/cn";
import { formatDate, formatRupiahShort } from "@/lib/format";
import { AUDITOR_DECISION_LABELS, GAP_RULE_SHORT_LABELS } from "@/lib/labels";
import type {
  ClarificationQueueItemDto,
  GapAlertDto,
  ProgramSummaryDto,
} from "@/types";

const PAGE_SIZE = 5;

export type QueueFilter = "all" | "anomaly";

const FILTERS: { value: QueueFilter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "anomaly", label: "Anomali" },
];

export type QueueItem = {
  rank: number;
  program: ProgramSummaryDto;
  alerts: GapAlertDto[];
  latest: ClarificationQueueItemDto | undefined;
};

type AuditQueueProps = {
  items: QueueItem[];
  filter: QueueFilter;
  selectedId: string | null;
  onFilter: (filter: QueueFilter) => void;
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
        "flex flex-col gap-[18px] rounded-3xl bg-white p-7",
        selected
          ? "border-[2.5px] border-biru-utama"
          : "border-[1.5px] border-garis-tegas",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-serif text-[30px] font-bold text-biru-utama">
            #{rank}
          </span>
          <span className="text-[15px] font-medium text-teks-redup">
            {program.code} {program.agency.name}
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h3 className="min-w-0 flex-1 font-serif text-[22px] leading-[1.25] font-bold text-biru-tua">
          <Link href={`/programs/${program.id}`} className="hover:text-biru-utama hover:underline">
            {program.title}
          </Link>
        </h3>
        <span className="shrink-0 text-[22px] font-extrabold tabular-nums text-biru-utama">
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
  filter,
  selectedId,
  onFilter,
  onSelect,
}: AuditQueueProps) {
  const [page, setPage] = useState(1);
  const current = paginate(items, page, PAGE_SIZE);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-[32px] font-bold text-biru-tua">
          Antrean pemeriksaan
        </h2>
        <div className="flex gap-2">
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => {
                onFilter(value);
                setPage(1);
              }}
              className={cn(
                "min-h-11 rounded-xl border-[1.5px] px-[18px] py-2 text-[15px] font-semibold",
                filter === value
                  ? "border-biru-utama bg-biru-utama text-white"
                  : "border-garis-tegas bg-white text-biru-tua",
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
          {current.items.map((item) => (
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
        page={current.page}
        pageSize={PAGE_SIZE}
        total={items.length}
        noun="kasus"
        onChange={setPage}
      />
    </div>
  );
}
