import Image from "next/image";
import type { ReactNode } from "react";
import {
  EvidenceViewer,
  type EvidencePhoto,
} from "@/components/program-detail/EvidenceViewer";
import { cn } from "@/lib/cn";
import { cleanDisplayName, formatDate } from "@/lib/format";
import { MILESTONE_LABELS, REQUIRED_MILESTONES } from "@/lib/labels";
import { checkProjectRadius } from "@/lib/geo";
import { daysSince, resolveProgramPhoto } from "@/lib/program-view";
import type { ProgramDetailDto } from "@/types";

function TimelineEntry({
  done,
  last,
  children,
}: {
  done: boolean;
  last: boolean;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-[18px]">
      <div className="flex w-6 shrink-0 flex-col items-center gap-1">
        <span
          className={cn(
            "size-6 shrink-0 rounded-full border-[3px]",
            done ? "border-biru-utama bg-biru-utama" : "border-bata bg-white",
          )}
        />
        {!last && <span className="w-[3px] flex-1 bg-garis-tegas" />}
      </div>
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col gap-2",
          !last && "pb-[30px]",
        )}
      >
        {children}
      </div>
    </li>
  );
}

export function EvidenceTimeline({ program }: { program: ProgramDetailDto }) {
  const updates = [...program.officialUpdates].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );
  const requiredStages = REQUIRED_MILESTONES[program.programType];
  const reported = new Set(updates.map(({ milestoneStage }) => milestoneStage));
  const missing = requiredStages.filter((stage) => !reported.has(stage));
  const lastUpdate = updates.at(-1);
  const daysSilent = lastUpdate ? daysSince(lastUpdate.createdAt) : null;
  const pastDeadline = daysSince(program.endDate) > 0;
  const photos: EvidencePhoto[] = updates.map((update) => ({
    id: update.id,
    url: resolveProgramPhoto(update.photoUrl, program),
    label: `Bukti dinas - ${MILESTONE_LABELS[update.milestoneStage]}`,
    createdAt: update.createdAt,
    latitude: update.latitude,
    longitude: update.longitude,
    radiusMeters: program.radiusMeters,
    ...(({ distanceMeters, isWithinRadius }) => ({
      distanceMeters,
      withinRadius: isWithinRadius,
    }))(
      checkProjectRadius(
        program.latitude,
        program.longitude,
        update.latitude,
        update.longitude,
        program.radiusMeters,
      ),
    ),
  }));
  const missingText = missing
    .map((stage) => MILESTONE_LABELS[stage])
    .join(" dan ");

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1 rounded-[28px] border-[1.5px] border-garis-tegas bg-white px-5 pt-6 pb-7 sm:px-7 sm:pt-7 sm:pb-8">
      <h3 className="font-serif text-[22px] font-bold text-biru-tua">
        Dokumentasi resmi dinas
      </h3>
      <p className="text-[15px] text-teks-redup">
        Pembaruan berkala dari pelaksana, masing-masing dengan lampiran bukti
      </p>

      <ol className="flex flex-1 flex-col pt-6">
        {updates.map((update, updateIndex) => (
          <TimelineEntry key={update.id} done last={false}>
            <p className="text-[15px] font-semibold text-biru-utama">
              {formatDate(update.createdAt)}
            </p>
            <p className="text-lg font-bold text-biru-tua">
              {MILESTONE_LABELS[update.milestoneStage]}, progres dilaporkan{" "}
              {Math.round(update.reportedProgressPct)}%
            </p>
            {update.note && (
              <p className="text-[15px] text-teks">{update.note}</p>
            )}
            <div className="flex flex-col gap-3 rounded-2xl border-[1.5px] border-garis-tegas bg-latar p-3 sm:flex-row sm:items-center sm:p-2.5 sm:pr-3.5">
              <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                <div className="relative h-[60px] w-[84px] shrink-0">
                  <Image
                    src={resolveProgramPhoto(update.photoUrl, program)}
                    alt={`Bukti foto ${MILESTONE_LABELS[update.milestoneStage]}`}
                    fill
                    sizes="84px"
                    className="rounded-[10px] object-cover"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
                  <p className="text-[15px] leading-snug font-bold text-biru-tua">
                    Foto bukti{" "}
                    {MILESTONE_LABELS[update.milestoneStage].toLowerCase()}
                  </p>
                  <p className="text-sm leading-snug text-teks-redup">
                    Diunggah {cleanDisplayName(update.createdByName)},{" "}
                    {formatDate(update.createdAt)}
                  </p>
                </div>
              </div>
              <EvidenceViewer
                photos={photos}
                startIndex={updateIndex}
                triggerClassName="w-full sm:w-auto"
              />
            </div>
          </TimelineEntry>
        ))}

        {missing.length > 0 && (
          <TimelineEntry done={false} last>
            <p className="text-[15px] font-semibold text-bata">
              {daysSilent === null
                ? "Belum ada pembaruan resmi"
                : `Belum ada pembaruan, ${daysSilent} hari sejak unggahan terakhir`}
            </p>
            <p className="text-lg font-bold text-biru-tua">{missingText}</p>
            <p className="text-[15px] text-teks">
              {lastUpdate
                ? `Tidak ada unggahan resmi sejak ${formatDate(lastUpdate.createdAt)}.`
                : "Belum ada unggahan resmi untuk program ini."}
            </p>
            <p className="rounded-[14px] border-[1.5px] border-dashed border-bata bg-white px-4 py-3.5 text-[15px] font-semibold text-bata">
              Belum ada lampiran bukti untuk tahap ini
            </p>
          </TimelineEntry>
        )}
      </ol>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-biru-muda px-4 py-4 sm:flex-nowrap sm:px-5">
        <span className={cn("text-2xl font-extrabold tabular-nums sm:text-[28px] sm:whitespace-nowrap", missing.length > 0 ? "text-bata" : "text-biru-utama")}>
          {requiredStages.length - missing.length} dari {requiredStages.length}
        </span>
        <p className="flex-1 text-[15px] text-biru-tua">
          Tahap punya lampiran bukti.
          {missing.length > 0 &&
            pastDeadline &&
            ` ${missingText} sudah melewati tenggat tanpa pembaruan.`}
        </p>
      </div>
    </div>
  );
}
