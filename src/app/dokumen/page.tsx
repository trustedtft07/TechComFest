import type { Metadata } from "next";
import Link from "next/link";
import { fetchApi } from "@/lib/api";
import { formatRupiahShort } from "@/lib/format";
import type { ProgramListResponse } from "@/types";

export const metadata: Metadata = { title: "Dokumen Program" };

export default async function DocumentIndexPage() {
  const { programs } = await fetchApi<ProgramListResponse>("/api/programs?sort=budget_desc");

  return (
    <div className="page-x flex flex-col gap-8 bg-latar py-14 xl:pb-24">
      <div className="flex max-w-[760px] flex-col gap-2.5">
        <p className="flex items-center gap-2.5 text-[17px] font-semibold text-biru-utama">
          <span className="size-3 rounded-full bg-kunyit" />
          Dokumen program
        </p>
        <h1 className="font-serif text-[36px] font-bold text-biru-tua sm:text-[44px]">Baca dokumen tiap program</h1>
        <p className="text-[17px] text-teks-redup">
          Anggaran, pencairan, dan bukti foto dirangkum dalam satu lembar yang siap dicetak. Dataset Simulasi.
        </p>
      </div>
      <ul className="flex flex-col overflow-hidden rounded-[20px] border-[1.5px] border-garis-tegas bg-white">
        {programs.map(({ id, code, title, agency, budgetAllocated }) => (
          <li key={id} className="border-t border-garis first:border-t-0">
            <Link
              href={`/programs/${id}/dokumen`}
              className="flex min-h-11 flex-col gap-1 px-6 py-[18px] hover:bg-biru-muda sm:flex-row sm:items-center sm:gap-6"
            >
              <span className="text-[15px] font-bold text-biru-utama sm:w-28">{code}</span>
              <span className="flex-1 text-[19px] font-bold text-biru-tua">{title}</span>
              <span className="text-base text-teks-redup">{agency.name}</span>
              <span className="text-base font-semibold text-teks sm:w-28 sm:text-right">{formatRupiahShort(budgetAllocated)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
