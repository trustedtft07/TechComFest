"use client";

import * as Dialog from "@radix-ui/react-dialog";
import {
  CalendarBlank,
  CaretLeft,
  CaretRight,
  CheckCircle,
  Clock,
  MapPin,
  Target,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import Image from "next/image";
import {
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type TouchEvent,
} from "react";
import { cn } from "@/lib/cn";
import { formatCoordinates } from "@/lib/format";

export type EvidencePhoto = {
  id: string;
  url: string;
  label: string;
  createdAt: string;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  withinRadius: boolean;
  radiusMeters: number;
};

const SWIPE_MIN_PX = 50;

function Fact({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="text-kunyit">{icon}</span>
      <span className="flex flex-col">
        <span className="text-[10px] font-bold tracking-[1.2px] text-biru-langit uppercase">
          {label}
        </span>
        <span className="text-sm font-bold text-white">{value}</span>
      </span>
    </div>
  );
}

export function EvidenceViewer({
  photos,
  startIndex,
  triggerClassName,
}: {
  photos: EvidencePhoto[];
  startIndex: number;
  triggerClassName?: string;
}) {
  const [index, setIndex] = useState(startIndex);
  const touchStartX = useRef<number | null>(null);
  const photo = photos[index];
  const date = new Date(photo.createdAt);

  function move(step: number) {
    setIndex((current) => (current + step + photos.length) % photos.length);
  }

  function onTouchEnd(event: TouchEvent) {
    if (touchStartX.current === null) return;
    const delta = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) >= SWIPE_MIN_PX) move(delta < 0 ? 1 : -1);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowLeft") move(-1);
    if (event.key === "ArrowRight") move(1);
  }

  return (
    <Dialog.Root onOpenChange={(open) => open && setIndex(startIndex)}>
      <Dialog.Trigger
        className={cn(
          "flex min-h-11 items-center justify-center rounded-[10px] border-[1.5px] border-biru-utama bg-white px-3.5 text-[15px] font-semibold whitespace-nowrap text-biru-utama hover:bg-biru-muda",
          triggerClassName,
        )}
      >
        Buka bukti
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="animate-overlay fixed inset-0 z-[1300] bg-black/80" />
        <Dialog.Content
          onKeyDown={onKeyDown}
          onTouchStart={(event) => {
            touchStartX.current = event.touches[0].clientX;
          }}
          onTouchEnd={onTouchEnd}
          className="animate-dialog fixed inset-0 z-[1301] flex flex-col items-center justify-center gap-4 overflow-y-auto p-4 focus:outline-none"
        >
          <Dialog.Description className="sr-only">
            Foto bukti beserta waktu dan lokasi pengambilan.
          </Dialog.Description>
          <div className="flex w-full max-w-[880px] flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
              <Dialog.Title className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-biru-tua sm:px-4 sm:text-sm">
                {photo.label}
              </Dialog.Title>
              <span className="text-xs whitespace-nowrap text-white/80 sm:text-sm">
                Foto {index + 1} dari {photos.length}
              </span>
            </div>
            <Dialog.Close className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-4 text-sm font-bold text-white hover:bg-white/25">
              <X size={14} weight="bold" aria-hidden="true" /> Tutup
            </Dialog.Close>
          </div>
          <div className="relative flex w-full max-w-[880px] flex-col overflow-hidden rounded-3xl bg-biru-tua">
            <div className="relative h-[min(52vh,460px)] bg-black">
              <Image
                key={photo.id}
                src={photo.url}
                alt={photo.label}
                fill
                sizes="880px"
                className="animate-fade-up object-contain"
              />
            </div>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3 px-6 py-4">
              <Fact
                icon={<CalendarBlank size={18} weight="bold" />}
                label="Tanggal"
                value={date.toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              />
              <Fact
                icon={<Clock size={18} weight="bold" />}
                label="Waktu"
                value={`${date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(":", ".")} WIB`}
              />
              <Fact
                icon={<MapPin size={18} weight="bold" />}
                label="Koordinat"
                value={formatCoordinates(photo.latitude, photo.longitude)}
              />
              <Fact
                icon={<Target size={18} weight="bold" />}
                label="Jarak ke titik"
                value={`${photo.distanceMeters} m`}
              />
              <span
                className={cn(
                  "ml-auto flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold",
                  photo.withinRadius
                    ? "bg-biru-utama text-white"
                    : "bg-bata text-white",
                )}
              >
                {photo.withinRadius ? (
                  <CheckCircle size={16} weight="bold" aria-hidden="true" />
                ) : (
                  <WarningCircle size={16} weight="bold" aria-hidden="true" />
                )}
                {photo.withinRadius
                  ? `Dalam radius ${photo.radiusMeters} m`
                  : `Di luar radius ${photo.radiusMeters} m`}
              </span>
            </div>
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Foto sebelumnya"
                  onClick={() => move(-1)}
                  className="absolute top-[min(26vh,230px)] left-3 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-biru-tua hover:bg-white"
                >
                  <CaretLeft size={20} weight="bold" />
                </button>
                <button
                  type="button"
                  aria-label="Foto berikutnya"
                  onClick={() => move(1)}
                  className="absolute top-[min(26vh,230px)] right-3 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-biru-tua hover:bg-white"
                >
                  <CaretRight size={20} weight="bold" />
                </button>
              </>
            )}
          </div>
          {photos.length > 1 && (
            <p className="text-xs text-white/70 lg:hidden">
              Geser kiri atau kanan untuk foto lain
            </p>
          )}
          <div className="flex gap-2" aria-hidden="true">
            {photos.map(({ id }, dot) => (
              <span
                key={id}
                className={cn(
                  "h-2 rounded-full transition-all",
                  dot === index ? "w-6 bg-white" : "w-2 bg-white/40",
                )}
              />
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
