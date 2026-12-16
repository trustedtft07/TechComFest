import { cn } from "@/lib/cn";

type SegmentBarProps = {
  intact: number;
  incomplete: number;
  pending: number;
  heightClass?: string;
  className?: string;
};

export function SegmentBar({
  intact,
  incomplete,
  pending,
  heightClass = "h-4",
  className,
}: SegmentBarProps) {
  const segments = [
    { count: intact, color: "bg-biru-utama" },
    { count: incomplete, color: "bg-bata" },
    { count: pending, color: "bg-garis-tegas" },
  ].filter(({ count }) => count > 0);

  return (
    <div
      className={cn(
        "flex gap-[3px] overflow-hidden rounded-full",
        heightClass,
        className,
      )}
      role="img"
      aria-label={`${intact} utuh, ${incomplete} kurang, ${pending} belum dikonfirmasi`}
    >
      {segments.map(({ count, color }) => (
        <span
          key={color}
          className={color}
          style={{ flexGrow: count, flexBasis: 0 }}
        />
      ))}
    </div>
  );
}
