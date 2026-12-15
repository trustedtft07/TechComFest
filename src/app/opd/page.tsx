import type { Metadata } from "next";
import { OpdPanel } from "@/components/opd/OpdPanel";

export const metadata: Metadata = { title: "Panel OPD" };

export default function OpdPage() {
  return <OpdPanel />;
}
