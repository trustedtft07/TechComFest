import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AuditTrail } from "@/components/program-detail/AuditTrail";
import { EvidenceSection } from "@/components/program-detail/EvidenceSection";
import { ProgramHero } from "@/components/program-detail/ProgramHero";
import { ReviewSummary } from "@/components/program-detail/ReviewSummary";
import { VerificationForm } from "@/components/program-detail/VerificationForm";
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

export async function generateMetadata({ params }: ProgramPageProps): Promise<Metadata> {
  const { id } = await params;
  const program = await loadProgram(id);
  return { title: program.title };
}

export default async function ProgramPage({ params }: ProgramPageProps) {
  const { id } = await params;
  const program = await loadProgram(id);

  return (
    <>
      <ProgramHero program={program} />
      <ReviewSummary program={program} />
      <EvidenceSection program={program} />
      <VerificationForm program={program} />
      <div className="mt-10">
        <AuditTrail program={program} />
      </div>
    </>
  );
}
