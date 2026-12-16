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
        "flex items-center gap-2.5 text-[17px] leading-normal font-semibold",
        TONE_CLASSES[tone],
        className,
      )}
    >
      <span className="size-3 rounded-full bg-kunyit" />
      {children}
    </p>
  );
}
