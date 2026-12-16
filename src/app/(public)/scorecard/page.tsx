import type { Metadata } from "next";
import { GovernanceShell } from "@/components/governance/GovernanceShell";
import { ScorecardWorkspace } from "@/components/programs/ScorecardWorkspace";

export const metadata: Metadata = {
  title: "Accountability Scorecard OPD & Kontraktor | Saksidana",
  description:
    "Rapor performa akuntabilitas instansi pemerintah dan pelaksana proyek berdasarkan persentase program Terbukti Nyata, temuan Rusak Dini, dan penyelesaian klarifikasi.",
};

export default function AccountabilityScorecardPage() {
  return (
    <GovernanceShell
      activePath="/scorecard"
      title="Accountability Scorecard OPD & Pelaksana"
      description="Rapor rekam jejak instansi dan kontraktor pelaksana berdasarkan rasio program Terbukti Nyata, temuan Rusak Dini pasca-serah terima, serta penyelesaian klarifikasi resmi."
    >
      <ScorecardWorkspace />
    </GovernanceShell>
  );
}
