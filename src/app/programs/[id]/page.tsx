import { notFound } from "next/navigation";
import { AuditTrail } from "@/components/program-detail/AuditTrail";
import { EvidenceSection } from "@/components/program-detail/EvidenceSection";
import { ProgramHero } from "@/components/program-detail/ProgramHero";
import { ReviewSummary } from "@/components/program-detail/ReviewSummary";
import { VerificationForm } from "@/components/program-detail/VerificationForm";
import { Reveal } from "@/components/ui/Reveal";
import { ApiError, fetchApi } from "@/lib/api";
import type { ProgramDetailResponse } from "@/types";

export const dynamic = "force-dynamic";

type ProgramPageProps = { params: Promise<{ id: string }> };

async function loadProgram(id: string) {
  try {
    return (await fetchApi<ProgramDetailResponse>(`/api/programs/${encodeURIComponent(id)}`)).program;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

export default async function ProgramPage({ params }: ProgramPageProps) {
  const { id } = await params;
  const program = await loadProgram(id);

  return (
    <>
      <ProgramHero program={program} />
      <Reveal>
        <ReviewSummary program={program} />
      </Reveal>
      <Reveal>
        <EvidenceSection program={program} />
      </Reveal>
      <Reveal>
        <VerificationForm program={program} />
      </Reveal>
      <Reveal className="mt-10">
        <AuditTrail program={program} />
      </Reveal>
    </>
  );
}
