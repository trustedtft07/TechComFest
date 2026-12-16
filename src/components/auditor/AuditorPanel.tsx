"use client";

import { useState } from "react";
import { AuditDecisionPanel } from "@/components/auditor/AuditDecisionPanel";
import {
  AuditQueue,
  type QueueFilter,
  type QueueItem,
} from "@/components/auditor/AuditQueue";
import { AuditorSummary } from "@/components/auditor/AuditorSummary";
import { BulkImport } from "@/components/auditor/BulkImport";
import { RoleGate } from "@/components/panel/RoleGate";
import { latestClarificationByProgram } from "@/lib/clarification";
import { ErrorState, SkeletonRows } from "@/components/ui/StateMessage";
import { useApiData } from "@/lib/use-api-data";
import { useProgramDetails } from "@/lib/use-program-details";
import type {
  ClarificationListResponse,
  ProgramListResponse,
  SessionUser,
} from "@/types";

const QUEUE_LIMIT = 10;

function AuditorWorkspace({ user }: { user: SessionUser }) {
  const programsQuery = useApiData<ProgramListResponse>("/api/programs");
  const clarificationsQuery = useApiData<ClarificationListResponse>(
    "/api/clarifications",
  );
  const [filter, setFilter] = useState<QueueFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const programs = programsQuery.data?.programs ?? [];
  const latestByProgram = latestClarificationByProgram(
    clarificationsQuery.data?.clarifications ?? [],
  );
  const flagged = programs
    .filter(({ verificationStatus }) => verificationStatus !== "verified")
    .sort((a, b) => b.realityGapScore - a.realityGapScore)
    .slice(0, QUEUE_LIMIT);
  const details = useProgramDetails(flagged.map(({ id }) => id));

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

  const queue: QueueItem[] = flagged.map((program, index) => ({
    rank: index + 1,
    program,
    alerts: details[program.id]?.gapAlerts ?? [],
    latest: latestByProgram.get(program.id),
  }));
  const visible = queue.filter(
    ({ program }) =>
      filter === "all" || program.verificationStatus === "anomaly",
  );
  const selected =
    queue.find(({ program }) => program.id === selectedId) ??
    visible[0] ??
    null;

  const cases = [...latestByProgram.values()];
  const decided = cases.filter(
    ({ auditorDecision }) => auditorDecision !== "pending",
  );
  const { overview } = programsQuery.data;

  function reload() {
    programsQuery.reload();
    clarificationsQuery.reload();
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
      <section className="page-x flex flex-col gap-9 pt-20 pb-24 lg:flex-row">
        <AuditQueue
          items={visible}
          filter={filter}
          selectedId={selected?.program.id ?? null}
          onFilter={setFilter}
          onSelect={setSelectedId}
        />
        <AuditDecisionPanel item={selected} onSaved={reload} />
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
