"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuditDecisionPanel } from "@/components/auditor/AuditDecisionPanel";
import {
  AuditQueue,
  QUEUE_PAGE_SIZE,
  type QueueFilter,
  type QueueItem,
} from "@/components/auditor/AuditQueue";
import { AuditorSummary } from "@/components/auditor/AuditorSummary";
import { BulkImport } from "@/components/auditor/BulkImport";
import { RoleGate } from "@/components/panel/RoleGate";
import { latestClarificationByProgram } from "@/lib/clarification";
import { ErrorState, SkeletonRows } from "@/components/ui/StateMessage";
import { paginate } from "@/components/ui/Pager";
import { useApiData } from "@/lib/use-api-data";
import { useProgramDetails } from "@/lib/use-program-details";
import type {
  ClarificationListResponse,
  ProgramListResponse,
  SessionUser,
} from "@/types";

function AuditorWorkspace({ user }: { user: SessionUser }) {
  const router = useRouter();
  const programsQuery = useApiData<ProgramListResponse>("/api/programs");
  const clarificationsQuery = useApiData<ClarificationListResponse>(
    "/api/clarifications",
  );
  const [filter, setFilter] = useState<QueueFilter>("all");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailTick, setDetailTick] = useState(0);

  const programs = programsQuery.data?.programs ?? [];
  const latestByProgram = latestClarificationByProgram(
    clarificationsQuery.data?.clarifications ?? [],
  );
  const flagged = programs
    .filter(({ verificationStatus }) => verificationStatus !== "verified")
    .sort((a, b) => b.realityGapScore - a.realityGapScore);
  const filteredPrograms = flagged.filter(
    (program) =>
      filter === "all" ||
      (filter === "anomaly" && program.verificationStatus === "anomaly") ||
      (filter === "needs_review" && program.verificationStatus === "needs_review"),
  );
  const currentSlice = paginate(filteredPrograms, page, QUEUE_PAGE_SIZE);
  const firstClarifiedOnPage = currentSlice.items.find(({ id }) =>
    latestByProgram.has(id),
  );
  const firstClarifiedOverall = filteredPrograms.find(({ id }) =>
    latestByProgram.has(id),
  );
  const activeSelectedId =
    selectedId && filteredPrograms.some(({ id }) => id === selectedId)
      ? selectedId
      : (firstClarifiedOnPage?.id ?? currentSlice.items[0]?.id ?? null);
  const detailIds = Array.from(
    new Set([
      ...currentSlice.items.map(({ id }) => id),
      ...(activeSelectedId ? [activeSelectedId] : []),
    ]),
  );
  const details = useProgramDetails(detailIds, detailTick);

  const error = programsQuery.error ?? clarificationsQuery.error;
  if (error)
    return (
      <div className="page-x py-16">
        <ErrorState
          title="Data gagal dimuat"
          text={error}
          onRetry={() => {
            programsQuery.reload();
            clarificationsQuery.reload();
          }}
        />
      </div>
    );
  if (!programsQuery.data || !clarificationsQuery.data)
    return (
      <div className="page-x py-16">
        <SkeletonRows rows={4} label="Memuat antrean pemeriksaan" />
      </div>
    );

  const rankById = new Map(flagged.map((program, index) => [program.id, index + 1]));
  const visiblePageItems: QueueItem[] = currentSlice.items.map((program) => ({
    rank: rankById.get(program.id) ?? 1,
    program,
    alerts: details[program.id]?.gapAlerts ?? [],
    latest: latestByProgram.get(program.id),
  }));
  const selectedProgram =
    filteredPrograms.find(({ id }) => id === activeSelectedId) ?? null;
  const selected: QueueItem | null = selectedProgram
    ? {
        rank: rankById.get(selectedProgram.id) ?? 1,
        program: selectedProgram,
        alerts: details[selectedProgram.id]?.gapAlerts ?? [],
        latest: latestByProgram.get(selectedProgram.id),
      }
    : null;

  const cases = [...latestByProgram.values()];
  const decided = cases.filter(
    ({ auditorDecision }) => auditorDecision !== "pending",
  );
  const { overview } = programsQuery.data;

  function reload() {
    programsQuery.reload();
    clarificationsQuery.reload();
    setDetailTick((value) => value + 1);
    router.refresh();
  }

  return (
    <>
      <AuditorSummary
        title={user.agencyName ?? "Inspektorat"}
        stats={{
          anomalyCount: overview.anomalyCount,
          needsReviewCount: overview.needsReviewCount,
          pendingCount: cases.length - decided.length,
          decidedCount: decided.length,
          acceptedCount: decided.filter(
            ({ auditorDecision }) => auditorDecision === "accepted",
          ).length,
          caseCount: cases.length,
          queueSize: overview.anomalyCount + overview.needsReviewCount,
        }}
      />
      <section className="page-x flex flex-col gap-10 border-t border-garis pt-12 pb-20 lg:flex-row lg:items-start lg:gap-12 lg:pt-20 lg:pb-28">
        <AuditQueue
          items={visiblePageItems}
          total={filteredPrograms.length}
          page={currentSlice.page}
          filter={filter}
          selectedId={selected?.program.id ?? null}
          onFilter={(nextFilter) => {
            setFilter(nextFilter);
            setPage(1);
          }}
          onPageChange={setPage}
          onSelect={setSelectedId}
        />
        <AuditDecisionPanel
          item={selected}
          onSaved={reload}
          nextClarifiedProgramId={
            selected && !selected.latest
              ? (firstClarifiedOverall?.id ?? null)
              : null
          }
          onSelectProgram={(programId) => {
            const idx = filteredPrograms.findIndex(({ id }) => id === programId);
            if (idx >= 0) setPage(Math.floor(idx / QUEUE_PAGE_SIZE) + 1);
            setSelectedId(programId);
          }}
        />
      </section>
      <BulkImport onImported={reload} />
    </>
  );
}

export function AuditorPanel() {
  return (
    <RoleGate role="auditor" panelName="Panel Auditor" nextPath="/auditor">
      {(user) => <AuditorWorkspace user={user} />}
    </RoleGate>
  );
}
