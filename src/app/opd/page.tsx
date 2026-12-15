import type { Metadata } from "next";
import { GovernanceShell } from "@/components/governance/GovernanceShell";
import { OpdWorkspace } from "@/components/governance/OpdWorkspace";

export const metadata: Metadata = {
  title: "Panel OPD | Saksidana",
  description:
    "Panel instansi pelaksana untuk menambah program, memperbarui progres 0%-100%, mencetak batch QR bantuan, dan mengirim klarifikasi resmi.",
};

export default function OpdPanelPage() {
  return (
    <GovernanceShell
      activePath="/opd"
      title="Panel Instansi / OPD"
      description="Kelola program instansi, unggah dokumentasi progres 0%-100%, terbitkan kartu QR bantuan siap cetak, dan kirim klarifikasi resmi ke jejak audit publik."
    >
      <OpdWorkspace />
    </GovernanceShell>
  );
}
