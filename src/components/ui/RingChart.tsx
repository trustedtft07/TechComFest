import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

const TONE_STROKES = {
  utama: "var(--color-biru-utama)",
  bata: "var(--color-bata)",
  kunyit: "var(--color-kunyit)",
} as const;

type RingChartProps = {
  value: number;
  label: string;
  size?: number;
  tone?: keyof typeof TONE_STROKES;
  onDark?: boolean;
  children?: ReactNode;
};

export function RingChart({
  value,
  label,
  size = 168,
  tone = "utama",
  onDark = false,
  children,
}: RingChartProps) {
  const clamped = Math.min(100, Math.max(0, value));
  const stroke = Math.round(size / 12);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={label}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
      >
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={onDark ? "rgb(255 255 255 / 0.2)" : "var(--color-biru-muda)"}
          strokeWidth={stroke}
        />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={
            tone === "kunyit" && !onDark
              ? "var(--color-kunyit-tua)"
              : TONE_STROKES[tone]
          }
          strokeWidth={stroke}
          strokeLinecap="round"
          className="animate-ring"
          style={{ "--ring-circumference": circumference } as CSSProperties}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped / 100)}
          transform={`rotate(-90 ${center} ${center})`}
        />
      </svg>
      <div
        className={cn(
          "absolute inset-0 flex flex-col items-center justify-center",
          !children &&
            "text-[40px] leading-none font-extrabold tracking-[-0.8px] text-biru-indigo",
        )}
      >
        {children ?? `${Math.round(clamped)}%`}
      </div>
    </div>
  );
}
