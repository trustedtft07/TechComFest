import type { Metadata } from "next";
import { AuditorWorkspace } from "@/components/governance/AuditorWorkspace";
import { GovernanceShell } from "@/components/governance/GovernanceShell";

export const metadata: Metadata = {
  title: "Panel Auditor | Saksidana",
  description:
    "Antrean prioritas pemeriksaan berbasis Reality Gap Score, penetapan keputusan audit, dan impor data massal CSV/JSON.",
};

export default function AuditorPanelPage() {
  return (
    <GovernanceShell
      activePath="/auditor"
      title="Panel Auditor & Inspektorat"
      description="Pantau antrean prioritas pemeriksaan, tetapkan keputusan verifikasi audit atas klarifikasi OPD, dan impor data program massal CSV/JSON."
    >
      <AuditorWorkspace />
    </GovernanceShell>
  );
}
