"use client";

import { Html5Qrcode } from "html5-qrcode";
import { useEffect, useId, useState } from "react";

type QrScannerProps = {
  onScan: (text: string) => void;
};

const SCAN_BOX_PX = 240;

export function QrScanner({ onScan }: QrScannerProps) {
  const regionId = useId().replace(/:/g, "");
  const [error, setError] = useState<string | null>(null);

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
      .catch(() =>
        setError(
          "Kamera tidak bisa dibuka. Izinkan akses kamera atau ketik kode manual.",
        ),
      );

    return () => {
      stopped = true;
      started
        .then(() => scanner.stop())
        .then(() => scanner.clear())
        .catch(() => undefined);
    };
  }, [regionId, onScan]);

  return (
    <div className="flex flex-col gap-2">
      <div
        id={regionId}
        className="w-full max-w-[420px] overflow-hidden rounded-2xl bg-biru-tua"
      />
      {error && (
        <p role="alert" className="text-[15px] font-semibold text-bata">
          {error}
        </p>
      )}
    </div>
  );
}
