import { cn } from "@/lib/cn";

const TONE_CLASSES = {
  dark: "text-biru-utama",
  light: "text-kunyit",
  "light-desktop": "text-biru-utama lg:text-kunyit",
} as const;

type SectionLabelProps = {
  children: string;
  tone?: "dark" | "light" | "light-desktop";
  className?: string;
};

export function SectionLabel({
  children,
  tone = "dark",
  className,
}: SectionLabelProps) {
  return (
    <p
      className={cn(
        "text-[15px] leading-normal font-semibold tracking-[0.04em] uppercase sm:text-base",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </p>
  );
}
