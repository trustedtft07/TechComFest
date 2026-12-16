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
    let stopped = false;
    const started = scanner
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: SCAN_BOX_PX, height: SCAN_BOX_PX } },
        (text) => {
          if (stopped) return;
          stopped = true;
          onScan(text);
        },
        undefined,
      )
      .catch(() => setError(true));

    return () => {
      stopped = true;
      started
        .then(() => scanner.stop())
        .then(() => scanner.clear())
        .catch(() => undefined);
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
