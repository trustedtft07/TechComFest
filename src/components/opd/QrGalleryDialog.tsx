"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Printer, X } from "@phosphor-icons/react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Pager, paginate } from "@/components/ui/Pager";

const PAGE_SIZE = 8;

export type QrGalleryCard = {
  claimCode: string;
  regionSubarea: string;
  qrUrl: string;
};

export function QrGalleryDialog({ cards }: { cards: QrGalleryCard[] }) {
  const [page, setPage] = useState(1);
  const current = paginate(cards, page, PAGE_SIZE);

  return (
    <Dialog.Root onOpenChange={(open) => open && setPage(1)}>
      <Dialog.Trigger className="min-h-11 self-start rounded-xl border-[1.5px] border-biru-utama px-4 text-[15px] font-semibold text-biru-utama hover:bg-biru-muda">
        Lihat semua {cards.length} kartu
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="animate-overlay fixed inset-0 z-[1300] bg-biru-tua/70 backdrop-blur-sm print:hidden" />
        <Dialog.Content className="animate-dialog fixed top-1/2 left-1/2 z-[1301] flex max-h-[92vh] w-[min(1040px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-5 overflow-y-auto rounded-3xl bg-latar p-6 focus:outline-none print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Dialog.Title className="font-serif text-2xl font-bold text-biru-tua">
                Kartu QR siap cetak
              </Dialog.Title>
              <Dialog.Description className="text-sm text-teks-redup">
                {cards.length} kode unik sudah dibuat. Tidak memuat NIK atau
                data pribadi.
              </Dialog.Description>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => window.print()}
                className="gap-2"
              >
                <Printer size={16} weight="bold" aria-hidden="true" /> Cetak
                semua ({cards.length})
              </Button>
              <Dialog.Close
                aria-label="Tutup"
                className="flex size-11 items-center justify-center rounded-xl border-[1.5px] border-garis-tegas bg-white"
              >
                <X size={16} weight="bold" />
              </Dialog.Close>
            </div>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {current.items.map(({ claimCode, regionSubarea, qrUrl }) => (
              <li
                key={claimCode}
                className="flex flex-col gap-3 rounded-2xl border-[1.5px] border-garis-tegas bg-white p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-serif text-base font-bold break-all text-biru-tua">
                    {claimCode}
                  </span>
                  <span className="rounded-full bg-[#f5ecd7] px-2.5 py-0.5 text-xs font-bold text-[#8a6a1f]">
                    Belum
                  </span>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element -- data URL hasil pembuatan QR di browser */}
                <img
                  src={qrUrl}
                  alt={`Kode QR ${claimCode}`}
                  className="aspect-square w-full rounded-xl bg-latar p-3"
                />
                <span className="text-xs text-teks-redup">{regionSubarea}</span>
              </li>
            ))}
          </ul>
          <Pager
            page={current.page}
            pageSize={PAGE_SIZE}
            total={cards.length}
            noun="kartu"
            onChange={setPage}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
