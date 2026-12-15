"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import { cn } from "@/lib/cn";
import type { ProgramSummaryDto } from "@/types";

const INDONESIA_CENTER: L.LatLngTuple = [-2.5, 118];
const USER_ZOOM = 13;

type ProgramMapProps = {
  programs: ProgramSummaryDto[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  className?: string;
};

function createPinIcon(program: ProgramSummaryDto, selected: boolean): L.DivIcon {
  const color = program.verificationStatus === "verified" ? "#2b6b6b" : "#b5523a";
  const size = selected ? 56 : 44;
  const ring = selected ? "box-shadow:0 0 0 6px rgba(255,255,255,.85);" : "";

  return L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<span style="display:flex;width:${size}px;height:${size}px;align-items:center;justify-content:center;border-radius:9999px;background:${color};${ring}"><span style="width:${size / 3}px;height:${size / 3}px;border-radius:9999px;border:3px solid #fff"></span></span>`,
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
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => map?.flyTo([coords.latitude, coords.longitude], USER_ZOOM),
      () => setLocationError("Lokasi tidak dapat diakses. Izinkan akses lokasi di browser.")
    );
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[32px] bg-linear-to-br from-biru-muda from-0% to-biru-langit to-70%",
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
            title={program.title}
            eventHandlers={{ click: () => onSelect(program.id) }}
          />
        ))}
      </MapContainer>

      <button
        type="button"
        onClick={locateUser}
        className="absolute top-6 left-6 z-[1000] min-h-11 rounded-xl bg-white px-5 text-sm font-semibold text-biru-utama"
      >
        Lokasi saya
      </button>
      <div className="absolute top-6 right-6 z-[1000] flex flex-col gap-2">
        <button
          type="button"
          aria-label="Perbesar peta"
          onClick={() => map?.zoomIn()}
          className="flex size-11 items-center justify-center rounded-xl bg-white text-xl font-bold text-biru-tua"
        >
          +
        </button>
        <button
          type="button"
          aria-label="Perkecil peta"
          onClick={() => map?.zoomOut()}
          className="flex size-11 items-center justify-center rounded-xl bg-white text-xl font-bold text-biru-tua"
        >
          -
        </button>
      </div>
      <ul className="absolute bottom-6 left-6 z-[1000] flex gap-[18px] rounded-xl bg-white px-5 py-3 text-[13px] font-medium text-teks">
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-full bg-biru-utama" aria-hidden="true" />
          Sesuai target
        </li>
        <li className="flex items-center gap-2">
          <span className="size-3 rounded-full bg-bata" aria-hidden="true" />
          Perlu diperiksa
        </li>
      </ul>
      {locationError && (
        <p role="status" className="absolute bottom-20 left-6 z-[1000] max-w-xs rounded-xl bg-white px-4 py-2 text-[13px] text-bata">
          {locationError}
        </p>
      )}
    </div>
  );
}
