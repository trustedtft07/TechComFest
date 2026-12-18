"use client";

import { Html5Qrcode } from "html5-qrcode";
import { Camera, VideoCameraSlash } from "@phosphor-icons/react";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { DeviceIssue } from "@/components/ui/DeviceIssue";

type QrScannerProps = {
  active: boolean;
  onScan: (text: string) => void;
  onManualFallback?: () => void;
};

const SCAN_BOX_PX = 240;

async function waitForVideoSettle(regionId: string): Promise<void> {
  const video = document.getElementById(regionId)?.querySelector("video");
  if (!video || video.readyState >= 3) return;
  await new Promise<void>((resolve) => {
    const finish = () => {
      video.removeEventListener("playing", finish);
      video.removeEventListener("error", finish);
      video.removeEventListener("abort", finish);
      resolve();
    };
    video.addEventListener("playing", finish, { once: true });
    video.addEventListener("error", finish, { once: true });
    video.addEventListener("abort", finish, { once: true });
    window.setTimeout(finish, 600);
  });
}

export function QrScanner({ active, onScan, onManualFallback }: QrScannerProps) {
  const regionId = useId().replace(/:/g, "");
  const [phase, setPhase] = useState<"starting" | "ready" | "error">(() =>
    typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia)
      ? "starting"
      : "error",
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!active) return;
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      return;
    }

    const scanner = new Html5Qrcode(regionId);
    let mounted = true;
    let running = false;

    const startPromise = scanner
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: SCAN_BOX_PX, height: SCAN_BOX_PX } },
        (text) => {
          if (!mounted) return;
          mounted = false;
          onScan(text);
        },
        undefined,
      )
      .then(() => {
        running = true;
        if (mounted) setPhase("ready");
      })
      .catch(() => {
        if (mounted) setPhase("error");
      });

    return () => {
      mounted = false;
      void startPromise
        .catch(() => undefined)
        .finally(async () => {
          try {
            if (running || scanner.isScanning) {
              await waitForVideoSettle(regionId);
              await scanner.stop();
            }
            scanner.clear();
          } catch {
            // Abaikan galat saat membersihkan kamera ketika komponen berhenti.
          }
        });
    };
  }, [active, regionId, onScan, attempt]);

  return (
    <div className="flex flex-col gap-3">
      {phase !== "error" && (
        <div className="relative min-h-[240px] w-full overflow-hidden rounded-2xl border-[1.5px] border-kunyit/55 bg-biru-indigo">
          <div id={regionId} className="size-full" />
          {phase === "starting" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-6 text-center text-white">
              <Camera size={28} weight="bold" aria-hidden="true" />
              <p className="text-base font-semibold">
                Menyiapkan kamera pemindai...
              </p>
              <p className="text-sm text-white/80">
                Izinkan akses kamera pada browser untuk memindai kupon QR.
              </p>
            </div>
          )}
        </div>
      )}
      {phase === "error" && (
        <DeviceIssue
          icon={<VideoCameraSlash size={24} weight="bold" aria-hidden="true" />}
          title="Kamera tidak bisa dibuka"
          text="Kamera dipakai hanya untuk memindai kode QR. Gambar tidak disimpan."
          steps={[
            "Pastikan perangkat memiliki kamera dan izin browser aktif.",
            'Buka pengaturan situs, pilih Kamera lalu "Izinkan".',
            "Atau ketik kode kupon secara manual pada bagian di bawah.",
          ]}
        >
          <Button
            onClick={() => {
              setPhase("starting");
              setAttempt((count) => count + 1);
            }}
          >
            Coba buka kamera lagi
          </Button>
          {onManualFallback ? (
            <Button onClick={onManualFallback} variant="outline">
              Ketik kode manual
            </Button>
          ) : (
            <Button href="#kode-manual" variant="outline">
              Ketik kode manual
            </Button>
          )}
        </DeviceIssue>
      )}
    </div>
  );
}
