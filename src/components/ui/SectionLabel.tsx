import { cn } from "@/lib/cn";

type SectionLabelProps = {
  children: string;
  tone?: "dark" | "light";
  className?: string;
};

export function SectionLabel({ children, tone = "dark", className }: SectionLabelProps) {
  return (
    <p
      className={cn(
        "flex items-center gap-2.5 text-[17px] leading-normal font-semibold",
        tone === "dark" ? "text-biru-utama" : "text-kunyit",
        className
      )}
    >
      <span className="size-3 rounded-full bg-kunyit" />
      {children}
    </p>
  );
}
