"use client";

import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { formatCoordinates, formatDate } from "@/lib/format";
import { CONDITION_LABELS } from "@/lib/labels";
import { resolveProgramPhoto } from "@/lib/program-view";
import type { CitizenVerificationDto, ProgramSummaryDto } from "@/types";

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });
}

export function CitizenReportList({
  reports,
  program,
}: {
  reports: CitizenVerificationDto[];
  program?: Pick<ProgramSummaryDto, "programType" | "category" | "title">;
}) {
  const latestId = reports[0]?.id ?? null;
  const [selection, setSelection] = useState<{
    forLatestId: string | null;
    id: string | null;
  }>({ forLatestId: latestId, id: latestId });
  const expandedId =
    selection.forLatestId === latestId ? selection.id : latestId;

  return (
    <ul className="flex flex-col gap-3.5 pt-5">
      {reports.map((report) => {
        const expanded = report.id === expandedId;
        return (
          <li
            key={report.id}
            className={cn(
              "flex flex-col gap-3 rounded-[18px] border-[1.5px] p-[18px]",
              expanded ? "border-biru-utama bg-biru-muda" : "border-garis-tegas bg-white"
            )}
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
              <div className="flex items-center justify-between gap-2 sm:contents">
                <span
                  className={cn(
                    "rounded-lg px-3 py-[5px] text-sm font-bold text-white",
                    report.conditionStatus === "matches_spec" ? "bg-biru-utama" : "bg-bata"
                  )}
                >
                  {CONDITION_LABELS[report.conditionStatus]}
                </span>
                <span className="text-sm font-medium whitespace-nowrap text-teks-redup sm:order-3">
                  {formatDate(report.createdAt)}
                </span>
              </div>
              <span className="text-[15px] font-semibold text-biru-tua sm:order-2 sm:flex-1">
                {report.isWithinRadius
                  ? `Radius ${report.distanceMeters} m dari proyek`
                  : `Di luar radius, ${report.distanceMeters} m dari proyek`}
              </span>
            </div>
            <p className="text-[15px] text-teks">{report.comment}</p>
            {expanded && (
              <div className="relative h-[160px] overflow-hidden rounded-[14px]">
                <Image
                  src={resolveProgramPhoto(report.photoUrl, program)}
                  alt="Foto laporan warga di lokasi proyek"
                  fill
                  sizes="(min-width: 1024px) 480px, 100vw"
                  className="object-cover"
                />
                <span className="absolute bottom-2.5 left-2.5 rounded-lg bg-biru-tua/90 px-2.5 py-1.5 text-xs font-medium text-white sm:text-sm">
                  {formatDate(report.createdAt)} {formatTime(report.createdAt)} | {formatCoordinates(report.latitude, report.longitude)}
                </span>
              </div>
            )}
            <div className="flex flex-col items-start gap-2.5 sm:flex-row sm:items-center">
              <p className="flex-1 text-sm text-teks-redup">
                Pelapor: warga setempat (anonim)
                {report.isSimulatedLocation && ", titik uji lokasi"}
              </p>
              <Button
                variant={expanded ? "outline" : "primary"}
                aria-expanded={expanded}
                onClick={() =>
                  setSelection({
                    forLatestId: latestId,
                    id: expanded ? null : report.id,
                  })
                }
                className="w-full rounded-[10px] border-[1.5px] px-3.5 py-2 sm:w-auto"
              >
                {expanded ? "Ringkas" : "Baca laporan lengkap"}
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
