"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, FIELD_CONTROL } from "@/components/ui/Field";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { QrGalleryDialog } from "@/components/opd/QrGalleryDialog";
import { requestJson } from "@/lib/api-client";
import { cleanDisplayName } from "@/lib/format";
import {
  renderQrCardsFromDistributions,
  resolveClaimOrigin,
  serializeQrBatchToCsv,
  type PrintableQrCard,
} from "@/lib/qr-batch";
import type { AidBatchResponse, ProgramSummaryDto } from "@/types";
import { useToast } from "@/components/ui/Toast";

const MAX_CARDS = 200;
const PREVIEW_CARDS = 4;
const MOBILE_STEP = 8;

type QrCard = PrintableQrCard;

function CompactTile({ card }: { card: QrCard }) {
  return (
    <li className="animate-pop flex flex-col items-center gap-1.5 rounded-2xl border-[1.5px] border-dashed border-garis-tegas bg-white p-3 text-center">
      <span className="text-xs font-semibold text-teks-redup">
        Kartu bantuan
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element -- data URL hasil pembuatan QR di browser */}
      <img
        src={card.qrUrl}
        alt={`Kode QR ${card.claimCode}`}
        className="size-24"
      />
      <span className="text-sm font-extrabold break-all text-biru-tua">
        {card.claimCode}
      </span>
      <span className="text-xs text-teks-redup">{card.regionSubarea}</span>
    </li>
  );
}

function CardTile({ card, index }: { card: QrCard; index: number }) {
  return (
    <li
      style={{ animationDelay: `${index * 90}ms` }}
      className="animate-pop flex items-center gap-4 rounded-[18px] border-[1.5px] border-garis-tegas bg-latar p-4 print:break-inside-avoid"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- data URL hasil pembuatan QR di browser */}
      <img
        src={card.qrUrl}
        alt={`Kode QR ${card.claimCode}`}
        width={84}
        height={84}
        className="size-[84px] shrink-0"
      />
      <div className="flex min-w-0 flex-col gap-[3px]">
        <span className="text-sm font-medium text-teks-redup">
          Kartu bantuan
        </span>
        <span className="text-lg font-extrabold break-all text-biru-tua">
          {card.claimCode}
        </span>
        <span className="text-[15px] font-medium text-teks">
          {card.regionSubarea}
        </span>
      </div>
    </li>
  );
}

export function AidBatchGenerator({
  programs,
  onGenerated,
}: {
  programs: ProgramSummaryDto[];
  onGenerated?: () => void;
}) {
  const aidPrograms = programs.filter(
    ({ programType }) => programType === "aid",
  );
  const [programId, setProgramId] = useState(aidPrograms[0]?.id ?? "");
  const [subarea, setSubarea] = useState("");
  const [count, setCount] = useState("20");
  const [cards, setCards] = useState<QrCard[]>([]);
  const [busy, setBusy] = useState(false);
  const [mobileShown, setMobileShown] = useState(MOBILE_STEP);
  const [message, setMessageState] = useState<string | null>(null);
  const toast = useToast();

  function setMessage(text: string | null) {
    setMessageState(text);
    if (text) toast({ tone: "error", title: "Kartu QR belum dibuat", text });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const total = Number(count);
    const program = aidPrograms.find(({ id }) => id === programId);
    if (!program) return setMessage("Pilih program bantuan.");
    if (subarea.trim().length < 2)
      return setMessage("Isi sub-wilayah sasaran.");
    if (!Number.isInteger(total) || total < 1 || total > MAX_CARDS)
      return setMessage(`Jumlah kartu harus 1 sampai ${MAX_CARDS}.`);

    setBusy(true);
    setMessage(null);
    try {
      const { distributions } = await requestJson<AidBatchResponse>(
        "/api/aid/batch",
        {
          method: "POST",
          json: {
            programId: program.id,
            regionSubarea: subarea.trim(),
            expectedPackageSpec: program.targetSpec,
            count: total,
          },
        },
      );
      const rendered = await renderQrCardsFromDistributions(
        distributions,
        resolveClaimOrigin(),
      );
      setCards(rendered);
      setMobileShown(MOBILE_STEP);
      toast({
        tone: "success",
        title: "Kartu QR berhasil dibuat",
        text: `${distributions.length} kupon siap dicetak atau diunduh ke CSV.`,
      });
      onGenerated?.();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Kartu QR gagal dibuat. Coba lagi.",
      );
    } finally {
      setBusy(false);
    }
  }

  function downloadCsv() {
    if (cards.length === 0) return;
    const csvContent = serializeQrBatchToCsv(cards);
    const url = URL.createObjectURL(
      new Blob([csvContent], { type: "text/csv;charset=utf-8;" }),
    );
    const link = document.createElement("a");
    link.href = url;
    const selectedCode =
      aidPrograms.find(({ id }) => id === programId)?.code ?? "batch";
    link.download = `kupon-qr-${selectedCode.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <section
        id="buat-qr"
        data-print-hidden
        className="relative scroll-mt-28 overflow-hidden bg-biru-tua"
      >
        <div className="page-x relative flex flex-col gap-12 py-20 lg:py-28">
          <div className="flex flex-col gap-2.5">
            <SectionLabel tone="light">Bantuan</SectionLabel>
            <h2 className="font-serif text-[30px] sm:text-[40px] leading-[1.12] font-bold text-white">
              Buat kartu QR bantuan
            </h2>
            <p className="text-[17px] text-white/85">
              Kode klaim unik tanpa mengekspos NIK atau data pribadi penerima.
            </p>
          </div>
          <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
            <form
              onSubmit={submit}
              className="flex flex-col gap-[18px] rounded-tl-[48px] rounded-tr-[28px] rounded-br-[28px] rounded-bl-[28px] bg-white p-5 sm:rounded-tl-[90px] sm:p-[34px] lg:w-[460px] lg:shrink-0"
            >
              {aidPrograms.length === 0 ? (
                <p className="pt-8 text-[17px] text-teks-redup">
                  Instansimu belum memiliki program bantuan.
                </p>
              ) : (
                <>
                  <Field label="Program bantuan">
                    <select
                      value={programId}
                      onChange={(event) => setProgramId(event.target.value)}
                      className={FIELD_CONTROL}
                    >
                      {aidPrograms.map(({ id, code, title }) => (
                        <option key={id} value={id}>
                          {code}, {cleanDisplayName(title)}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Sub-wilayah sasaran">
                    <input
                      type="text"
                      value={subarea}
                      onChange={(event) => setSubarea(event.target.value)}
                      maxLength={120}
                      placeholder="Contoh: Desa Mekar Sari RT 02"
                      className={FIELD_CONTROL}
                    />
                  </Field>
                  <Field label={`Jumlah kartu QR (maksimal ${MAX_CARDS})`}>
                    <input
                      type="number"
                      min={1}
                      max={MAX_CARDS}
                      inputMode="numeric"
                      value={count}
                      onChange={(event) => setCount(event.target.value)}
                      className={FIELD_CONTROL}
                    />
                  </Field>
                  {message && (
                    <p
                      role="alert"
                      className="text-[15px] font-semibold text-bata"
                    >
                      {message}
                    </p>
                  )}
                  <Button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-[14px] py-4 text-[17px] font-bold"
                  >
                    {busy
                      ? "Membuat kartu..."
                      : `Buat ${Number(count) || 0} kartu QR bantuan`}
                  </Button>
                </>
              )}
            </form>

            <div className="flex min-w-0 flex-1 flex-col gap-[22px] rounded-[28px] bg-white p-5 sm:p-[34px]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-serif text-2xl font-bold text-biru-tua">
                  Pratinjau siap cetak
                  {cards.length > 0 && ` (${cards.length} kode)`}
                </h3>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    disabled={cards.length === 0}
                    onClick={downloadCsv}
                    className="px-[18px] py-[11px] text-base"
                  >
                    Unduh CSV kode
                  </Button>
                  <Button
                    variant="outline"
                    disabled={cards.length === 0}
                    onClick={() => window.print()}
                    className="px-[18px] py-[11px] text-base"
                  >
                    Unduh lembar cetak
                  </Button>
                </div>
              </div>
              {cards.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-[18px] border-[1.5px] border-dashed border-garis-tegas px-6 py-12 text-center">
                  <Image src="/icons/qr.svg" alt="" width={32} height={32} />
                  <p className="text-[15px] leading-normal text-teks-redup">
                    Kartu QR yang kamu buat muncul di sini, lengkap dengan kode
                    klaim tiap paket.
                  </p>
                </div>
              ) : (
                <>
                  <ul className="hidden gap-4 sm:grid-cols-2 lg:grid">
                    {cards.slice(0, PREVIEW_CARDS).map((card, index) => (
                      <CardTile
                        key={card.claimCode}
                        card={card}
                        index={index}
                      />
                    ))}
                  </ul>
                  <p className="text-[15px] text-teks-redup">
                    Menampilkan {Math.min(PREVIEW_CARDS, cards.length)} dari{" "}
                    {cards.length} kartu. Lembar cetak memuat semuanya dengan
                    garis potong.
                  </p>
                  {cards.length > PREVIEW_CARDS && (
                    <div className="hidden lg:block">
                      <QrGalleryDialog cards={cards} />
                    </div>
                  )}
                  <ul className="grid grid-cols-2 gap-3 lg:hidden">
                    {cards.slice(0, mobileShown).map((card) => (
                      <CompactTile key={card.claimCode} card={card} />
                    ))}
                  </ul>
                  {mobileShown < cards.length && (
                    <Button
                      variant="outline"
                      onClick={() => setMobileShown(mobileShown + MOBILE_STEP)}
                      className="w-full lg:hidden"
                    >
                      Muat lebih banyak ({cards.length - mobileShown} kartu
                      lagi)
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </section>
      {cards.length > 0 && (
        <ul className="hidden grid-cols-3 gap-3 p-4 print:grid">
          {cards.map((card, index) => (
            <CardTile key={card.claimCode} card={card} index={index} />
          ))}
        </ul>
      )}
    </>
  );
}
