import Image from "next/image";
import type { Metadata } from "next";
import { LoginCard } from "@/components/auth/LoginCard";
import { LoginSidePanel } from "@/components/auth/LoginSidePanel";
import { fetchApi } from "@/lib/api";
import { sanitizeNextPath } from "@/lib/navigation";
import type { ProgramListResponse } from "@/types";

export const metadata: Metadata = { title: "Masuk" };
export const dynamic = "force-dynamic";

type LoginPageProps = {
  searchParams: Promise<{ next?: string; authError?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next, authError } = await searchParams;
  let programCount = 0;
  try {
    const { overview } = await fetchApi<ProgramListResponse>("/api/programs");
    programCount = overview.totalPrograms;
  } catch {
    programCount = 0;
  }

  return (
    <div className="relative flex flex-col bg-latar xl:min-h-[920px] xl:flex-row xl:items-start">
      <Image
        src="/images/peta-indonesia.svg"
        alt=""
        fill
        sizes="100vw"
        className="pointer-events-none object-cover opacity-55"
      />
      <LoginSidePanel programCount={programCount} />
      <div className="relative flex flex-col gap-1.5 px-5 pt-8 xl:hidden">
        <h1 className="font-serif text-[28px] leading-[1.2] font-bold text-biru-tua">Masuk ke SaksiDana</h1>
        <p className="text-base text-teks-redup">Satu akun untuk memantau dan menindaklanjuti.</p>
      </div>
      <div className="relative flex flex-1 justify-center px-5 py-6 xl:justify-start xl:py-[71px] xl:pl-[120px]">
        <LoginCard nextPath={sanitizeNextPath(next)} authError={authError} />
      </div>
    </div>
  );
}
