import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const TONES = {
  bata: "bg-bata text-white",
  kunyit: "bg-kunyit text-biru-tua",
  outline: "border-[1.5px] border-garis-tegas text-teks-redup",
  "outline-utama": "border-[1.5px] border-biru-utama text-biru-utama",
} as const;

type PillProps = {
  tone: keyof typeof TONES;
  children: ReactNode;
  className?: string;
};

export function Pill({ tone, children, className }: PillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[20px] px-3.5 py-1.5 text-[15px] leading-normal font-bold whitespace-nowrap",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
