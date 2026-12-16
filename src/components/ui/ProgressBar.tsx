import { cn } from "@/lib/cn";

const FILL_TONES = {
  utama: "bg-biru-utama",
  bata: "bg-bata",
  kunyit: "bg-kunyit-tua",
} as const;

type ProgressBarProps = {
  value: number;
  tone?: keyof typeof FILL_TONES;
  label: string;
  heightClass?: string;
  trackClass?: string;
  className?: string;
};

export function ProgressBar({
  value,
  tone = "utama",
  label,
  heightClass = "h-2",
  trackClass = "bg-garis",
  className,
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn(
        "overflow-hidden rounded",
        trackClass,
        heightClass,
        className,
      )}
    >
      <div
        className={cn("animate-bar h-full", FILL_TONES[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
