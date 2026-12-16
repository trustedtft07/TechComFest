import type { Metadata } from "next";
import { DocumentBrowser } from "@/components/document-index/DocumentBrowser";
import { fetchApi } from "@/lib/api";
import type { ProgramListResponse } from "@/types";

export const metadata: Metadata = { title: "Dokumen Program" };
export const dynamic = "force-dynamic";

export default async function DocumentIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const { programs } = await fetchApi<ProgramListResponse>("/api/programs");

  return <DocumentBrowser programs={programs} initialQuery={q ?? ""} />;
}
