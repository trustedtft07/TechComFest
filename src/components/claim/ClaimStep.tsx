import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type StepTone = "done" | "active" | "upcoming";

const BADGE_STYLES: Record<StepTone, string> = {
  done: "bg-biru-utama text-white",
  active: "bg-kunyit text-biru-tua",
  upcoming: "border-[1.5px] border-garis-tegas bg-white text-teks-redup",
};

type ClaimStepProps = {
  number: number;
  title: string;
  tone: StepTone;
  last?: boolean;
  children: ReactNode;
};

export function ClaimStep({
  number,
  title,
  tone,
  last = false,
  children,
}: ClaimStepProps) {
  return (
    <li className="flex gap-6">
      <div className="flex w-12 shrink-0 flex-col items-center">
        <span
          className={cn(
            "flex size-12 items-center justify-center rounded-full text-xl font-extrabold",
            BADGE_STYLES[tone],
          )}
        >
          {number}
        </span>
        {!last && <span className="w-0.5 flex-1 bg-garis-tegas" />}
      </div>
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col gap-4 pt-1",
          !last && "pb-8 sm:pb-11",
        )}
      >
        <h3 className="font-serif text-[26px] font-bold text-biru-tua">
          {title}
        </h3>
        {children}
      </div>
    </li>
  );
}
