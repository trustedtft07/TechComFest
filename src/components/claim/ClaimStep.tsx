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
    <li className="flex gap-3.5 sm:gap-6">
      <div className="flex w-9 shrink-0 flex-col items-center sm:w-12">
        <span
          className={cn(
            "flex size-9 items-center justify-center rounded-full text-base font-extrabold sm:size-12 sm:text-xl",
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
          !last && "pb-10 sm:pb-14",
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
