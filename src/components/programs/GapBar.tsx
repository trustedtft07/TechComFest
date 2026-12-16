import type { ProgramGap } from "@/lib/program-view";

export function GapBar({ gap }: { gap: ProgramGap }) {
  const { actualPct, expectedPct, actualLabel, expectedLabel } = gap;

  return (
    <div className="flex flex-1 flex-col gap-2">
      <div
        role="img"
        aria-label={`${actualLabel} ${actualPct}%, ${expectedLabel} ${expectedPct}%`}
        className="relative h-3 max-w-[250px] overflow-hidden rounded-md bg-biru-muda"
      >
        <div
          className="absolute inset-y-0 bg-bata"
          style={{ left: `${actualPct}%`, width: `${Math.max(0, expectedPct - actualPct)}%` }}
        />
        <div className="absolute inset-y-0 left-0 bg-biru-utama" style={{ width: `${actualPct}%` }} />
      </div>
      <p className="text-sm leading-[1.45] whitespace-pre text-teks">
        {actualLabel} {actualPct}%{"  |  "}
        {expectedLabel} {expectedPct}%
      </p>
    </div>
  );
}
