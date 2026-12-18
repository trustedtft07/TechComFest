import { notFound } from "next/navigation";
import { DocumentSheet } from "@/components/program-document/DocumentSheet";
import { DocumentSidebar } from "@/components/program-document/DocumentSidebar";
import { ApiError, fetchApi } from "@/lib/api";
import type { ProgramDetailResponse } from "@/types";

export const dynamic = "force-dynamic";

type DocumentPageProps = { params: Promise<{ id: string }> };

async function loadProgram(id: string) {
  try {
    return (await fetchApi<ProgramDetailResponse>(`/api/programs/${encodeURIComponent(id)}`)).program;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

export default async function ProgramDocumentPage({ params }: DocumentPageProps) {
  const program = await loadProgram((await params).id);

  return (
    <div className="page-x flex flex-col gap-10 bg-latar pt-12 pb-20 sm:pt-14 sm:pb-24 lg:pt-20 lg:pb-28 xl:flex-row xl:gap-12 print:bg-white print:p-0">
      <DocumentSheet program={program} />
      <DocumentSidebar program={program} />
    </div>
  );
}
