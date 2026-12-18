"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AidBatchGenerator } from "@/components/opd/AidBatchGenerator";
import { ClarificationForm } from "@/components/opd/ClarificationForm";
import { OpdProgramTable } from "@/components/opd/OpdProgramTable";
import { OpdSummary } from "@/components/opd/OpdSummary";
import { ProgressUpdateForm } from "@/components/opd/ProgressUpdateForm";
import { RoleGate } from "@/components/panel/RoleGate";
import { ErrorState, SkeletonRows } from "@/components/ui/StateMessage";
import { SectionLabel } from "@/components/ui/SectionLabel";
import {
  latestClarificationByProgram,
  needsClarification,
} from "@/lib/clarification";
import { useApiData } from "@/lib/use-api-data";
import type {
  ClarificationListResponse,
  ProgramListResponse,
  ScorecardResponse,
  SessionUser,
} from "@/types";

function Notice({ children }: { children: string }) {
  return (
    <p
      role="status"
      className="page-x flex min-h-[60vh] items-center justify-center py-20 text-center text-[17px] text-teks-redup"
    >
      {children}
    </p>
  );
}

function OpdWorkspace({ user }: { user: SessionUser }) {
  const router = useRouter();
  const programsQuery = useApiData<ProgramListResponse>(
    user.agencyId ? `/api/programs?agencyId=${user.agencyId}` : null,
  );
  const clarificationsQuery = useApiData<ClarificationListResponse>(
    "/api/clarifications",
  );
  const scorecardQuery = useApiData<ScorecardResponse>("/api/scorecard");
  const [progressId, setProgressId] = useState<string | null>(null);
  const [clarifyId, setClarifyId] = useState<string | null>(null);

  if (!user.agencyId)
    return (
      <Notice>
        Akunmu belum terhubung ke instansi, jadi belum ada program yang bisa
        dikelola.
      </Notice>
    );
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
        <SkeletonRows rows={4} label="Memuat panel instansimu" />
      </div>
    );

  const programs = [...programsQuery.data.programs].sort(
    (a, b) => b.realityGapScore - a.realityGapScore,
  );
  const latestByProgram = latestClarificationByProgram(
    clarificationsQuery.data.clarifications,
  );
  const pendingPrograms = programs.filter((program) =>
    needsClarification(program, latestByProgram.get(program.id)),
  );
  const agencyScore = scorecardQuery.data?.scorecard.find(
    ({ agencyId }) => agencyId === user.agencyId,
  );

  function reload() {
    programsQuery.reload();
    clarificationsQuery.reload();
    scorecardQuery.reload();
    router.refresh();
  }

  return (
    <>
      <div data-print-hidden>
        <OpdSummary
          agencyName={user.agencyName ?? "Instansi"}
          programs={programs}
          pendingPrograms={pendingPrograms}
          answeredCount={agencyScore?.clarificationResolvedCount ?? 0}
          clarificationTotal={agencyScore?.clarificationTotal ?? 0}
        />
        <OpdProgramTable
          programs={programs}
          clarificationIds={new Set(pendingPrograms.map(({ id }) => id))}
          onUpdate={setProgressId}
          onClarify={setClarifyId}
        />
        <section className="page-x flex flex-col gap-12 bg-latar py-20 lg:py-28">
          <div className="flex flex-col gap-2.5">
            <SectionLabel>Tindakan</SectionLabel>
            <h2 className="font-serif text-[30px] sm:text-[40px] leading-[1.12] font-bold text-biru-tua">
              Perbarui progres dan jawab klarifikasi
            </h2>
          </div>
          <div className="grid gap-8 lg:grid-cols-2">
            <ProgressUpdateForm
              programs={programs}
              selectedId={progressId ?? programs[0]?.id ?? ""}
              onSelect={setProgressId}
              onSaved={reload}
            />
            <ClarificationForm
              programs={pendingPrograms}
              latestByProgram={latestByProgram}
              selectedId={clarifyId ?? pendingPrograms[0]?.id ?? ""}
              onSelect={setClarifyId}
              onSaved={reload}
            />
          </div>
        </section>
      </div>
      <AidBatchGenerator programs={programs} onGenerated={reload} />
    </>
  );
}

export function OpdPanel() {
  return (
    <RoleGate role="agency_admin" panelName="Panel OPD" nextPath="/opd">
      {(user) => <OpdWorkspace user={user} />}
    </RoleGate>
  );
}
