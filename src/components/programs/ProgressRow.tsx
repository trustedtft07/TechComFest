import { ProgressBar } from "@/components/ui/ProgressBar";
import { cn } from "@/lib/cn";

type ProgressRowProps = {
  label: string;
  value: number;
  tone: "utama" | "bata";
  textClass: string;
  labelWidthClass: string;
  barClass: string;
  heightClass?: string;
};

export function ProgressRow({
  label,
  value,
  tone,
  textClass,
  labelWidthClass,
  barClass,
  heightClass,
}: ProgressRowProps) {
  return (
    <div className="flex w-full items-center gap-2.5">
      <span className={cn("shrink-0 leading-[1.4] text-teks-redup", textClass, labelWidthClass)}>
        {label}
      </span>
      <ProgressBar value={value} tone={tone} label={label} heightClass={heightClass} className={barClass} />
      <span className={cn("font-bold leading-[1.4] tabular-nums whitespace-nowrap text-teks", textClass)}>
        {Math.round(value)}%
      </span>
    </div>
  );
}
