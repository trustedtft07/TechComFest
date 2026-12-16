"use client";

import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { formatCoordinates, formatDate } from "@/lib/format";
import { CONDITION_LABELS } from "@/lib/labels";
import type { CitizenVerificationDto } from "@/types";

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });
}

export function CitizenReportList({ reports }: { reports: CitizenVerificationDto[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(reports[0]?.id ?? null);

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
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={cn(
                  "rounded-lg px-3 py-[5px] text-sm font-bold text-white",
                  report.conditionStatus === "matches_spec" ? "bg-biru-utama" : "bg-bata"
                )}
              >
                {CONDITION_LABELS[report.conditionStatus]}
              </span>
              <span className="flex-1 text-[15px] font-semibold text-biru-tua">
                {report.isWithinRadius
                  ? `Radius ${report.distanceMeters} m dari proyek`
                  : `Di luar radius, ${report.distanceMeters} m dari proyek`}
              </span>
              <span className="text-sm font-medium whitespace-nowrap text-teks-redup">{formatDate(report.createdAt)}</span>
            </div>
            <p className="text-[15px] text-teks">{report.comment}</p>
            {expanded && (
              <div className="relative h-[150px] overflow-hidden rounded-[14px]">
                <Image
                  src={report.photoUrl}
                  alt="Foto laporan warga di lokasi proyek"
                  fill
                  sizes="(min-width: 1024px) 480px, 100vw"
                  className="object-cover"
                />
                <span className="absolute bottom-2.5 left-2.5 rounded-lg bg-biru-tua px-2.5 py-1.5 text-sm font-medium text-white">
                  {formatDate(report.createdAt)} {formatTime(report.createdAt)} | {formatCoordinates(report.latitude, report.longitude)}
                </span>
              </div>
            )}
            <div className="flex items-center gap-2.5">
              <p className="flex-1 text-sm text-teks-redup">
                Pelapor: warga setempat (anonim)
                {report.isSimulatedLocation && ", lokasi simulasi"}
              </p>
              <Button
                variant={expanded ? "outline" : "primary"}
                aria-expanded={expanded}
                onClick={() => setExpandedId(expanded ? null : report.id)}
                className="rounded-[10px] border-[1.5px] px-3.5 py-2"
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
