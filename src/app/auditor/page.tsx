import type { Metadata } from "next";
import { AuditorPanel } from "@/components/auditor/AuditorPanel";

export const metadata: Metadata = { title: "Panel Auditor" };

export default function AuditorPage() {
  return <AuditorPanel />;
}
