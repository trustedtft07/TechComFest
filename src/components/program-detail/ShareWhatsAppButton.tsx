"use client";

import { Button } from "@/components/ui/Button";

export function ShareWhatsAppButton({ title }: { title: string }) {
  function share() {
    const text = encodeURIComponent(`${title} - lihat dana cair dan bukti lapangannya: ${window.location.href}`);
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
  }

  return (
    <Button variant="outline" onClick={share} className="w-full border-[1.5px] px-7 py-[13px] text-base">
      Bagikan lewat WhatsApp
    </Button>
  );
}
