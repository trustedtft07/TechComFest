"use client";

import { Html5Qrcode } from "html5-qrcode";
import { VideoCameraSlash } from "@phosphor-icons/react";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { DeviceIssue } from "@/components/ui/DeviceIssue";

type QrScannerProps = {
  onScan: (text: string) => void;
};

const SCAN_BOX_PX = 240;

export function QrScanner({ onScan }: QrScannerProps) {
  const regionId = useId().replace(/:/g, "");
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const scanner = new Html5Qrcode(regionId);
    let active = true;
    let running = false;

    const startPromise = scanner
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: SCAN_BOX_PX, height: SCAN_BOX_PX } },
        (text) => {
          if (!active) return;
          active = false;
          onScan(text);
        },
        undefined,
      )
      .then(() => {
        running = true;
      })
      .catch(() => {
        if (active) setError(true);
      });

    return () => {
      active = false;
      void startPromise.finally(async () => {
        try {
          if (running || scanner.isScanning) {
            await scanner.stop();
          }
          scanner.clear();
        } catch {
          // Abaikan galat saat membersihkan kamera ketika komponen dilepas.
        }
      });
    };
  }, [regionId, onScan, attempt]);

  return (
    <div className="flex flex-col gap-2">
      <div
        id={regionId}
        className="w-full max-w-[420px] overflow-hidden rounded-2xl bg-biru-tua"
      />
      {error && (
        <DeviceIssue
          icon={<VideoCameraSlash size={24} weight="bold" aria-hidden="true" />}
          title="Kamera tidak bisa dibuka"
          text="Kamera dipakai hanya untuk memindai kode QR. Gambar tidak disimpan."
          steps={[
            "Buka Pengaturan perangkat, pilih Izin aplikasi.",
            'Ketuk Kamera, lalu pilih "Izinkan saat dipakai".',
            "Kembali ke SaksiDana dan pindai ulang.",
          ]}
        >
          <Button
            onClick={() => {
              setError(false);
              setAttempt(attempt + 1);
            }}
          >
            Izinkan kamera
          </Button>
          <Button href="#kode-manual" variant="outline">
            Ketik kode manual
          </Button>
        </DeviceIssue>
      )}
    </div>
  );
}
