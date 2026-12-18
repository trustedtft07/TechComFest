"use client";

import { Button } from "@/components/ui/Button";
import { canActAsCitizen, ROLE_PANEL_LINK } from "@/lib/navigation";
import { useSession } from "@/lib/use-session";

export function ProgramHeroPrimaryAction() {
  const { user } = useSession();
  const panel = user && !canActAsCitizen(user) ? ROLE_PANEL_LINK[user.role] : undefined;

  if (panel) {
    return (
      <Button href={panel.href} className="w-full px-7 py-[13px] text-base">
        Buka {panel.label}
      </Button>
    );
  }

  return (
    <Button href="#verifikasi" className="w-full px-7 py-[13px] text-base">
      Kirim verifikasi lapangan
    </Button>
  );
}

export function CitizenReportPrompt({ count }: { count: number }) {
  const { user } = useSession();
  const citizenCanReport = canActAsCitizen(user);

  if (count > 0) {
    return (
      <p className="text-[15px] text-teks-redup">
        {count} laporan dari warga sekitar, terverifikasi GPS.
        {citizenCanReport && " Mau melapor sendiri? Pakai form verifikasi di bawah."}
      </p>
    );
  }

  return (
    <>
      <p className="text-[15px] text-teks-redup">
        Belum ada laporan warga untuk program ini.
        {citizenCanReport && " Kamu bisa jadi yang pertama lewat form verifikasi di bawah."}
      </p>
      {citizenCanReport && (
        <Button href="#verifikasi" className="mt-5 self-start">
          Kirim laporan pertama
        </Button>
      )}
    </>
  );
}
