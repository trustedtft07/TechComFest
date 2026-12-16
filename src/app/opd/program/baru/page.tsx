import type { Metadata } from "next";
import { NewProgramScreen } from "@/components/opd/NewProgramScreen";

export const metadata: Metadata = { title: "Tambah program baru" };

export default function NewProgramPage() {
  return <NewProgramScreen />;
}
