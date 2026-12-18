import Image from "next/image";
import type { ReactNode } from "react";
import {
  ResponseLetter,
  type ResponseLetterData,
} from "@/components/program-detail/ResponseLetter";
import { cn } from "@/lib/cn";
import { cleanDisplayName } from "@/lib/format";
import {
  AUDITOR_DECISION_LABELS,
  PROGRAM_STATUS_BY_DECISION,
} from "@/lib/labels";
import { resolveProgramPhoto } from "@/lib/program-view";
import type { ClarificationDto, ProgramDetailDto } from "@/types";

type TrailEntry = {
  key: string;
  at: string;
  actor: string;
  actorTone: "dinas" | "auditor";
  heading: string;
  body: string;
  evidenceUrl?: string | null;
  letter?: ResponseLetterData;
};

function buildTrail(program: ProgramDetailDto): TrailEntry[] {
  const entries = program.clarifications.flatMap(
    (item: ClarificationDto): TrailEntry[] => {
      const resolvedEvidence = item.evidencePhotoUrl
        ? resolveProgramPhoto(item.evidencePhotoUrl, program)
        : null;
      const response: TrailEntry = {
        key: `${item.id}-dinas`,
        at: item.createdAt,
        actor: cleanDisplayName(program.agency.name),
        actorTone: "dinas",
        heading: "Tanggapan resmi dinas",
        body: item.responseNote,
        evidenceUrl: resolvedEvidence,
        letter: {
          agencyName: cleanDisplayName(program.agency.name),
          programCode: program.code,
          programTitle: cleanDisplayName(program.title),
          sentAt: item.createdAt,
          body: item.responseNote,
          submittedBy: cleanDisplayName(item.submittedByName),
          evidenceUrl: resolvedEvidence,
        },
      };
      if (!item.reviewedAt) return [response];
      return [
        response,
        {
          key: `${item.id}-auditor`,
          at: item.reviewedAt,
          actor: cleanDisplayName(item.reviewedByName ?? "Auditor"),
          actorTone: "auditor",
          heading: AUDITOR_DECISION_LABELS[item.auditorDecision],
          body: item.auditorNote ?? "Auditor belum menambahkan catatan.",
        },
      ];
    },
  );
  return entries.sort((a, b) => a.at.localeCompare(b.at));
}

function currentStatus(program: ProgramDetailDto): string {
  const latest = [...program.clarifications].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  )[0];
  return latest
    ? PROGRAM_STATUS_BY_DECISION[latest.auditorDecision]
    : "Belum ada tanggapan dinas";
}

function EntryCard({ entry }: { entry: TrailEntry }): ReactNode {
  const date = new Date(entry.at);
  return (
    <>
      <div className="flex w-[110px] shrink-0 flex-col gap-0.5 whitespace-nowrap">
        <span className="text-[26px] leading-normal font-extrabold text-white">
          {date.toLocaleDateString("id-ID", { day: "numeric", month: "short" })}
        </span>
        <span className="text-[15px] font-medium text-biru-langit">
          {date.getFullYear()}
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-3.5 rounded-3xl bg-white px-8 py-7">
        <span
          className={cn(
            "rounded-[10px] px-3.5 py-1.5 text-[15px] font-bold text-biru-tua",
            entry.actorTone === "dinas" ? "bg-biru-muda" : "bg-kunyit",
          )}
        >
          {entry.actor}
        </span>
        <h3 className="font-serif text-2xl font-bold text-biru-tua">
          {entry.heading}
        </h3>
        <p className="text-[17px] text-teks">{entry.body}</p>
        {entry.letter && <ResponseLetter letter={entry.letter} />}
        {entry.evidenceUrl && (
          <a
            href={entry.evidenceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center rounded-xl border-[1.5px] border-biru-utama px-4 text-[15px] font-semibold text-biru-utama"
          >
            Buka bukti perbaikan
          </a>
        )}
      </div>
    </>
  );
}

export function AuditTrail({ program }: { program: ProgramDetailDto }) {
  const trail = buildTrail(program);

  return (
    <section className="page-x relative flex flex-col gap-12 overflow-hidden bg-biru-tua pt-16 pb-20 lg:pt-28 lg:pb-32">
      <Image
        src="/images/lingkaran-dekor.svg"
        alt=""
        width={560}
        height={560}
        className="pointer-events-none absolute -top-[220px] right-0 hidden max-w-none lg:block"
      />
      <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
        <div className="flex max-w-[760px] flex-col gap-2">
          <h2 className="font-serif text-[28px] font-bold text-white sm:text-4xl">
            Tanggapan dinas dan jejak audit
          </h2>
          <p className="text-[17px] text-biru-langit">
            Semua tanggapan resmi dicatat lengkap dengan tanggal dan keputusan
            auditor.
          </p>
        </div>
        <div className="flex flex-col gap-0.5 self-start rounded-[18px] bg-kunyit px-[22px] py-3.5 text-biru-tua">
          <span className="text-sm font-semibold">Status saat ini</span>
          <span className="text-lg font-extrabold">
            {currentStatus(program)}
          </span>
        </div>
      </div>

      {trail.length > 0 ? (
        <ol className="relative flex flex-col">
          {trail.map((entry, index) => (
            <li key={entry.key} className="flex gap-6">
              <div className="flex w-6 shrink-0 flex-col items-center gap-1">
                <span className="size-6 shrink-0 rounded-full bg-kunyit" />
                {index < trail.length - 1 && (
                  <span className="w-[3px] flex-1 bg-biru-utama" />
                )}
              </div>
              <div
                className={cn(
                  "flex min-w-0 flex-1 flex-col gap-4 sm:flex-row",
                  index < trail.length - 1 && "pb-7",
                )}
              >
                <EntryCard entry={entry} />
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="relative rounded-3xl bg-white px-8 py-7 text-[17px] text-teks">
          Belum ada tanggapan resmi dari {cleanDisplayName(program.agency.name)}. Tanggapan akan
          muncul di sini lengkap dengan tanggal dan keputusan auditor.
        </p>
      )}
    </section>
  );
}
