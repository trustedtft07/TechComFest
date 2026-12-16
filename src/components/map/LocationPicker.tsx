"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Circle,
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { useEffect } from "react";

type Coordinates = { latitude: number; longitude: number };

type LocationPickerProps = {
  value: Coordinates;
  radiusMeters: number;
  onChange: (value: Coordinates) => void;
};

const PICKED_ZOOM = 15;
const COORDINATE_DIGITS = 6;

const PIN_ICON = L.divIcon({
  className: "",
  iconSize: [36, 36],
  iconAnchor: [18, 18],
  html: '<span style="display:flex;width:36px;height:36px;align-items:center;justify-content:center;border-radius:9999px;background:#9e3f29;box-shadow:0 0 0 5px rgba(255,255,255,.85)"><span style="width:12px;height:12px;border-radius:9999px;border:3px solid #fff"></span></span>',
});

function ClickToPick({ onChange }: Pick<LocationPickerProps, "onChange">) {
  useMapEvents({
    click: ({ latlng }) =>
      onChange({
        latitude: Number(latlng.lat.toFixed(COORDINATE_DIGITS)),
        longitude: Number(latlng.lng.toFixed(COORDINATE_DIGITS)),
      }),
  });
  return null;
}

function FollowValue({ value }: Pick<LocationPickerProps, "value">) {
  const map = useMap();
  useEffect(() => {
    map.setView(
      [value.latitude, value.longitude],
      Math.max(map.getZoom(), PICKED_ZOOM),
    );
  }, [map, value.latitude, value.longitude]);
  return null;
}

export function LocationPicker({
  value,
  radiusMeters,
  onChange,
}: LocationPickerProps) {
  const center: L.LatLngTuple = [value.latitude, value.longitude];

  return (
    <div className="flex flex-col gap-2">
      <div className="relative h-[260px] overflow-hidden rounded-2xl border-[1.5px] border-garis-tegas">
        <MapContainer
          center={center}
          zoom={PICKED_ZOOM}
          scrollWheelZoom={false}
          className="size-full"
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          />
          <Circle
            center={center}
            radius={radiusMeters}
            pathOptions={{
              color: "#9e3f29",
              dashArray: "6 6",
              fillOpacity: 0.12,
            }}
          />
          <Marker position={center} icon={PIN_ICON} />
          <ClickToPick onChange={onChange} />
          <FollowValue value={value} />
        </MapContainer>
        <span className="pointer-events-none absolute top-3 left-3 z-[1000] rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-biru-tua shadow">
          Ketuk peta untuk memindahkan titik
        </span>
      </div>
    </div>
  );
}
