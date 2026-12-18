"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import { cn } from "@/lib/cn";
import { cleanDisplayName } from "@/lib/format";
import type { ProgramSummaryDto } from "@/types";

const INDONESIA_CENTER: L.LatLngTuple = [-2.5, 118];
const USER_ZOOM = 13;

type ProgramMapProps = {
  programs: ProgramSummaryDto[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  className?: string;
};

const PIN_COLORS = {
  verified: "#2b6b6b",
  needs_review: "#9a7228",
  anomaly: "#9e3f29",
} as const;

const INFRA_ICON_SVG =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-5h6v5"/></svg>';
const AID_ICON_SVG =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5"/><path d="M12 12v9"/><path d="M12 12L4 7.5"/></svg>';

function createPinIcon(program: ProgramSummaryDto, selected: boolean): L.DivIcon {
  const color = PIN_COLORS[program.verificationStatus];
  const size = selected ? 48 : 38;
  const radius = program.programType === "aid" ? "12px" : "9999px";
  const ring = selected
    ? "box-shadow:0 0 0 5px rgba(255,255,255,.92),0 8px 20px rgba(20,40,47,.32);"
    : "box-shadow:0 3px 10px rgba(20,40,47,.25);";
  const glyph = program.programType === "aid" ? AID_ICON_SVG : INFRA_ICON_SVG;

  return L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<span style="display:flex;width:${size}px;height:${size}px;align-items:center;justify-content:center;border-radius:${radius};border:2.5px solid #fff;background:${color};${ring}">${glyph}</span>`,
  });
}

export function ProgramMap({ programs, selectedId, onSelect, className }: ProgramMapProps) {
  const [map, setMap] = useState<L.Map | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  const bounds = useMemo(
    () => (programs.length > 0 ? L.latLngBounds(programs.map((p) => [p.latitude, p.longitude])) : null),
    [programs]
  );

  useEffect(() => {
    if (map && bounds) map.fitBounds(bounds, { padding: [64, 64], maxZoom: 14 });
  }, [map, bounds]);

  useEffect(() => {
    const selected = programs.find((program) => program.id === selectedId);
    if (map && selected) map.panTo([selected.latitude, selected.longitude]);
  }, [map, programs, selectedId]);

  function locateUser() {
    setLocationError(null);
    if (!("geolocation" in navigator)) {
      setLocationError("Browser ini tidak mendukung akses lokasi GPS.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => map?.flyTo([coords.latitude, coords.longitude], USER_ZOOM),
      () => setLocationError("Lokasi tidak dapat diakses. Izinkan akses lokasi di browser.")
    );
  }

  return (
    <div
      className={cn(
        "relative z-0 isolate overflow-hidden rounded-[32px] bg-linear-to-br from-biru-muda from-0% to-biru-langit to-70%",
        className
      )}
    >
      <MapContainer
        ref={setMap}
        center={INDONESIA_CENTER}
        zoom={5}
        zoomControl={false}
        scrollWheelZoom={false}
        className="size-full"
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        {programs.map((program) => (
          <Marker
            key={program.id}
            position={[program.latitude, program.longitude]}
            icon={createPinIcon(program, program.id === selectedId)}
            title={cleanDisplayName(program.title)}
            eventHandlers={{ click: () => onSelect(program.id) }}
          />
        ))}
      </MapContainer>

      <button
        type="button"
        onClick={locateUser}
        className="absolute top-4 left-4 z-[1000] min-h-11 rounded-xl bg-white px-4 text-sm font-semibold text-biru-utama shadow-sm sm:top-6 sm:left-6 sm:px-5"
      >
        Lokasi saya
      </button>
      <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2 sm:top-6 sm:right-6">
        <button
          type="button"
          aria-label="Perbesar peta"
          onClick={() => map?.zoomIn()}
          className="flex size-11 items-center justify-center rounded-xl bg-white text-xl font-bold text-biru-tua shadow-sm"
        >
          +
        </button>
        <button
          type="button"
          aria-label="Perkecil peta"
          onClick={() => map?.zoomOut()}
          className="flex size-11 items-center justify-center rounded-xl bg-white text-xl font-bold text-biru-tua shadow-sm"
        >
          -
        </button>
      </div>
      <ul className="absolute right-4 bottom-9 left-4 z-[1000] flex flex-wrap gap-x-4 gap-y-1.5 rounded-xl bg-white/95 px-4 py-2.5 text-xs font-medium text-teks shadow-sm sm:right-auto sm:bottom-6 sm:left-6 sm:gap-[18px] sm:px-5 sm:py-3 sm:text-[13px]">
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded-full bg-biru-utama" aria-hidden="true" />
          Sesuai
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded-full bg-kunyit-tua" aria-hidden="true" />
          Perlu dicek
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded-full bg-bata" aria-hidden="true" />
          Anomali
        </li>
        <li className="hidden items-center gap-1.5 border-l border-garis pl-3 text-teks-redup sm:flex">
          Bulat: Infrastruktur, Kotak: Bantuan
        </li>
      </ul>
      {locationError && (
        <p role="status" className="absolute bottom-24 left-4 z-[1000] max-w-xs rounded-xl bg-white px-4 py-2 text-[13px] text-bata shadow-sm sm:left-6">
          {locationError}
        </p>
      )}
    </div>
  );
}
