"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ClaimStep } from "@/components/claim/ClaimStep";
import { ClaimSummary } from "@/components/claim/ClaimSummary";
import { QrScanner } from "@/components/claim/QrScanner";
import { Button } from "@/components/ui/Button";
import { SectionLabel } from "@/components/ui/SectionLabel";
import {
  deriveClaimStatus,
  describeShortfalls,
  extractClaimCode,
  ITEM_MARK_LABELS,
  parsePackageItems,
  type ItemMark,
} from "@/lib/aid-claim";
import { cn } from "@/lib/cn";
import { readApiError, uploadProofPhoto } from "@/lib/api-client";
import {
  cleanDisplayName,
  VERIFICATION_STATUS_SHORT_LABELS,
} from "@/lib/format";
import { CLAIMER_ROLE_LABELS } from "@/lib/labels";
import type {
  AidClaimLookupDto,
  AidClaimerRole,
  SampleClaimCodeDto,
  VerificationStatus,
} from "@/types";
import { useToast } from "@/components/ui/Toast";

type ClaimEvaluation = {
  score: number;
  status: VerificationStatus;
};

type ClaimFlowProps = {
  initialCode?: string;
};

const MARK_STYLES: Record<ItemMark, string> = {
  intact: "bg-biru-utama text-white",
  short: "bg-bata text-white",
  missing: "bg-bata text-white",
};

export function ClaimFlow({ initialCode }: ClaimFlowProps) {
  const router = useRouter();
  const [codeInput, setCodeInput] = useState(initialCode ?? "");
  const [samples, setSamples] = useState<SampleClaimCodeDto[]>([]);
  const [scanning, setScanning] = useState(false);
  const [distribution, setDistribution] = useState<AidClaimLookupDto | null>(
    null,
  );
  const [marks, setMarks] = useState<ItemMark[]>([]);
  const [role, setRole] = useState<AidClaimerRole>("recipient");
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState<"lookup" | "submit" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const toast = useToast();
  const [submitted, setSubmitted] = useState(false);
  const [evaluation, setEvaluation] = useState<ClaimEvaluation | null>(null);
  const autoLookedUp = useRef(false);

  const items = distribution
    ? parsePackageItems(distribution.expectedPackageSpec)
    : [];
  const alreadyClaimed =
    distribution !== null && distribution.claimStatus !== "unclaimed";
  const shortfalls = describeShortfalls(items, marks);

  const loadSamples = useCallback(() => {
    fetch("/api/aid/claim", { cache: "no-store" })
      .then(
        (response) =>
          response.json() as Promise<{
            sampleClaimCodes: SampleClaimCodeDto[];
          }>,
      )
      .then((body) => setSamples(body.sampleClaimCodes))
      .catch(() => setSamples([]));
  }, []);

  useEffect(() => {
    loadSamples();
  }, [loadSamples]);

  const lookup = useCallback(async (rawCode: string) => {
    const code = extractClaimCode(rawCode);
    setScanning(false);
    setBusy("lookup");
    setMessage(null);
    setSubmitted(false);
    setEvaluation(null);
    try {
      const response = await fetch(
        `/api/aid/claim?code=${encodeURIComponent(code)}`,
      );
      if (!response.ok) throw new Error(await readApiError(response));
      const { distribution: found } = (await response.json()) as {
        distribution: AidClaimLookupDto;
      };
      setDistribution(found);
      setCodeInput(found.claimCode);
      setMarks(
        parsePackageItems(found.expectedPackageSpec).map(() => "intact"),
      );
      if (found.claimStatus !== "unclaimed")
        setMessage("Kupon ini sudah pernah dikonfirmasi.");
    } catch (error) {
      setDistribution(null);
      setMessage(
        error instanceof Error ? error.message : "Kupon tidak dapat dibaca.",
      );
    } finally {
      setBusy(null);
    }
  }, []);

  useEffect(() => {
    if (!initialCode || autoLookedUp.current) return;
    autoLookedUp.current = true;
    void lookup(initialCode);
  }, [initialCode, lookup]);

  function setMark(index: number, mark: ItemMark) {
    setMarks((current) =>
      current.map((existing, position) =>
        position === index ? mark : existing,
      ),
    );
  }

  function resetCoupon() {
    setDistribution(null);
    setMarks([]);
    setPhoto(null);
    setMessage(null);
    setSubmitted(false);
    setEvaluation(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!distribution) return;

    setBusy("submit");
    setMessage(null);
    try {
      const proof: { proofPhotoUrl?: string; proofPhotoHash?: string } = {};
      if (photo) {
        const { photoUrl, photoHash } = await uploadProofPhoto(
          photo,
          `${new Date().toLocaleString("id-ID")} | ${distribution.claimCode}`,
          distribution.claimCode,
        );
        proof.proofPhotoUrl = photoUrl;
        proof.proofPhotoHash = photoHash;
      }

      const response = await fetch("/api/aid/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          claimCode: distribution.claimCode,
          claimStatus: deriveClaimStatus(marks),
          qualityNote: shortfalls || undefined,
          claimedByRole: role,
          ...proof,
        }),
      });
      if (!response.ok) throw new Error(await readApiError(response));

      const payload = (await response.json()) as {
        evaluation?: ClaimEvaluation | null;
      };
      const nextEval = payload.evaluation ?? null;
      setEvaluation(nextEval);
      setSubmitted(true);
      loadSamples();
      toast({
        tone: "success",
        title: "Bantuan berhasil diklaim",
        text: nextEval
          ? `Skor celah program kini ${Math.round(nextEval.score)}/100 (${VERIFICATION_STATUS_SHORT_LABELS[nextEval.status]}).`
          : "Terima kasih, konfirmasimu masuk ke pantauan desa.",
        actionLabel: "Lihat pantauan",
        href: "#pantauan",
      });
      router.refresh();
    } catch (error) {
      const text =
        error instanceof Error
          ? error.message
          : "Konfirmasi gagal dikirim. Coba lagi.";
      setMessage(text);
      toast({ tone: "error", title: "Konfirmasi belum terkirim", text });
    } finally {
      setBusy(null);
    }
  }

  const reviewable = distribution !== null && !alreadyClaimed && !submitted;

  return (
    <section
      id="tiga-langkah"
      className="page-x flex flex-col gap-7 pt-10 pb-10 xl:gap-11 xl:pt-[72px] xl:pb-[88px]"
    >
      <div className="flex flex-col gap-2.5">
        <SectionLabel>Cara konfirmasi</SectionLabel>
        <h2 className="font-serif text-[30px] font-bold text-biru-tua sm:text-[40px]">
          Konfirmasi paketmu dalam tiga langkah
        </h2>
        <p className="text-[17px] text-teks-redup">
          Pakai kode kupon yang tercetak di paketmu untuk memeriksa kesesuaian
          isi bantuan.
        </p>
      </div>

      <div className="flex flex-col gap-14 xl:flex-row">
        <form onSubmit={submit} className="min-w-0 flex-1">
          <ol className="flex flex-col">
            <ClaimStep
              number={1}
              title={distribution ? "Kupon terbaca" : "Masukkan kupon"}
              tone={distribution ? "done" : "active"}
            >
              {distribution ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-biru-muda px-5 py-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xl font-extrabold text-biru-tua">
                      {distribution.claimCode}
                    </span>
                    <span className="text-base text-teks">
                      {cleanDisplayName(distribution.program.title)},{" "}
                      {distribution.expectedPackageSpec}.
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    onClick={resetCoupon}
                    className="border-[1.5px] bg-white px-[18px] py-2.5"
                  >
                    Ganti kupon
                  </Button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      onClick={() => setScanning((open) => !open)}
                      className="gap-2.5 px-6 py-3.5 text-base"
                    >
                      <Image
                        src="/images/klaim/ikon-qr.svg"
                        alt=""
                        width={22}
                        height={22}
                      />
                      {scanning ? "Tutup kamera" : "Pindai kupon QR"}
                    </Button>
                  </div>
                  {scanning && <QrScanner onScan={lookup} />}
                  <div className="flex w-full max-w-[460px] flex-col gap-2 rounded-2xl border-2 border-biru-utama bg-white p-2 focus-within:ring-2 focus-within:ring-biru-utama focus-within:ring-offset-2 sm:flex-row sm:items-center sm:gap-2.5 sm:pl-5">
                    <label htmlFor="kode-manual" className="sr-only">
                      Kode kupon
                    </label>
                    <input
                      id="kode-manual"
                      value={codeInput}
                      onChange={(event) => setCodeInput(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter") return;
                        event.preventDefault();
                        void lookup(codeInput);
                      }}
                      placeholder={
                        samples[0]?.claimCode
                          ? `Contoh: ${samples[0].claimCode}`
                          : "Masukkan kode kupon SKD-..."
                      }
                      autoComplete="off"
                      className="min-h-11 min-w-0 flex-1 bg-transparent px-3 text-[17px] text-teks uppercase placeholder:text-teks-redup placeholder:normal-case focus:outline-none sm:px-0"
                    />
                    <Button
                      onClick={() => void lookup(codeInput)}
                      disabled={
                        busy === "lookup" || codeInput.trim().length < 4
                      }
                      className="w-full sm:w-auto"
                    >
                      {busy === "lookup" ? "Memeriksa..." : "Cek kode"}
                    </Button>
                  </div>
                  {samples.length > 0 && (
                    <div className="flex flex-col gap-2">
                      <p className="text-[15px] text-teks-redup">
                        Kode contoh untuk demo:
                      </p>
                      <ul className="flex flex-wrap gap-2">
                        {samples.map(({ claimCode }) => (
                          <li key={claimCode}>
                            <button
                              type="button"
                              onClick={() => void lookup(claimCode)}
                              className="min-h-11 rounded-xl border-[1.5px] border-garis-tegas bg-white px-3.5 text-[15px] font-semibold text-biru-tua hover:border-biru-utama"
                            >
                              {claimCode}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </ClaimStep>

            <ClaimStep
              number={2}
              title="Cocokkan isi paket"
              tone={reviewable ? "active" : "upcoming"}
            >
              {reviewable ? (
                <>
                  <p className="text-[17px] text-teks-redup">
                    Timbang atau hitung isinya, lalu tandai tiap barang.
                  </p>
                  <ul className="flex flex-col overflow-hidden rounded-[18px] border-[1.5px] border-garis-tegas">
                    {items.map(({ name, standard }, index) => (
                      <li
                        key={name}
                        className="flex flex-wrap items-center justify-between gap-3 border-t border-garis px-5 py-4 first:border-t-0"
                      >
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[19px] font-bold text-teks">
                            {name}
                          </span>
                          {standard && (
                            <span className="text-[15px] font-medium text-teks-redup">
                              Standar {standard}
                            </span>
                          )}
                        </div>
                        <fieldset className="flex w-full overflow-hidden rounded-xl border-[1.5px] border-garis-tegas sm:w-auto">
                          <legend className="sr-only">Kondisi {name}</legend>
                          {(Object.keys(ITEM_MARK_LABELS) as ItemMark[]).map(
                            (mark) => (
                              <label
                                key={mark}
                                className={cn(
                                  "flex min-h-11 flex-1 cursor-pointer items-center justify-center px-3 text-sm font-semibold focus-within:ring-2 focus-within:ring-biru-utama focus-within:ring-inset sm:flex-initial sm:px-[18px] sm:text-[15px]",
                                  marks[index] === mark
                                    ? MARK_STYLES[mark]
                                    : "text-teks",
                                )}
                              >
                                <input
                                  type="radio"
                                  name={`item-${index}`}
                                  checked={marks[index] === mark}
                                  onChange={() => setMark(index, mark)}
                                  className="sr-only"
                                />
                                {ITEM_MARK_LABELS[mark]}
                              </label>
                            ),
                          )}
                        </fieldset>
                      </li>
                    ))}
                  </ul>
                  {shortfalls && (
                    <p className="flex items-center gap-2.5 rounded-[14px] bg-anomali-latar px-[18px] py-3.5 text-base font-medium text-bata">
                      <span className="size-2.5 shrink-0 rounded-full bg-bata" />
                      {shortfalls}.
                    </p>
                  )}
                </>
              ) : (
                <p className="text-[17px] text-teks-redup">
                  Daftar isi paket muncul setelah kuponmu terbaca.
                </p>
              )}
            </ClaimStep>

            <ClaimStep number={3} title="Kirim konfirmasi" tone="upcoming" last>
              {reviewable && (
                <>
                  <fieldset className="flex flex-col gap-2.5">
                    <legend className="mb-2.5 text-base font-bold text-teks">
                      Dilaporkan oleh
                    </legend>
                    <div className="flex flex-wrap gap-2.5">
                      {(
                        Object.keys(CLAIMER_ROLE_LABELS) as AidClaimerRole[]
                      ).map((value) => (
                        <label
                          key={value}
                          className={cn(
                            "flex min-h-11 cursor-pointer items-center rounded-xl border-[1.5px] px-5 text-base font-semibold focus-within:ring-2 focus-within:ring-biru-utama focus-within:ring-offset-2",
                            role === value
                              ? "border-biru-utama bg-biru-utama text-white"
                              : "border-garis-tegas bg-white text-biru-tua",
                          )}
                        >
                          <input
                            type="radio"
                            name="role"
                            checked={role === value}
                            onChange={() => setRole(value)}
                            className="sr-only"
                          />
                          {CLAIMER_ROLE_LABELS[value]}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <input
                    id="foto-paket"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) =>
                      setPhoto(event.target.files?.[0] ?? null)
                    }
                    className="peer sr-only"
                  />
                  <label
                    htmlFor="foto-paket"
                    className="flex cursor-pointer items-center gap-4 rounded-[18px] border-2 border-dashed border-biru-utama px-[22px] py-5 peer-focus-visible:ring-2 peer-focus-visible:ring-biru-utama peer-focus-visible:ring-offset-2"
                  >
                    <Image
                      src="/images/klaim/ikon-foto.svg"
                      alt=""
                      width={30}
                      height={30}
                    />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-lg font-bold text-biru-utama">
                        {photo ? photo.name : "Unggah foto isi paket"}
                      </span>
                      <span className="text-[15px] text-teks-redup">
                        JPG, PNG, atau WebP, maksimal 3 MB. Foto barangnya saja.
                      </span>
                    </span>
                  </label>
                  <Button
                    type="submit"
                    disabled={busy === "submit"}
                    className="w-full rounded-[14px] px-7 py-[17px] text-lg font-bold"
                  >
                    {busy === "submit"
                      ? "Mengirim..."
                      : "Kirim konfirmasi penerimaan"}
                  </Button>
                </>
              )}
              {submitted && (
                <div
                  role="status"
                  className="flex flex-col gap-1.5 rounded-2xl bg-biru-muda px-5 py-4 text-biru-tua"
                >
                  <p className="text-[17px] font-semibold">
                    Terima kasih. Konfirmasi {distribution?.claimCode} tercatat
                    dan skor program dihitung ulang.
                  </p>
                  {evaluation && (
                    <p className="text-[15px] font-medium tabular-nums">
                      Skor celah realisasi terbaru:{" "}
                      <strong className="font-extrabold">
                        {Math.round(evaluation.score)} / 100
                      </strong>{" "}
                      ({VERIFICATION_STATUS_SHORT_LABELS[evaluation.status]}).
                    </p>
                  )}
                </div>
              )}
              {!reviewable && !submitted && (
                <p className="text-[17px] text-teks-redup">
                  Kirim konfirmasi setelah isi paketmu dicocokkan.
                </p>
              )}
              {message && (
                <p role="alert" className="text-base font-semibold text-bata">
                  {message}
                </p>
              )}
            </ClaimStep>
          </ol>
        </form>

        <ClaimSummary distribution={distribution} items={items} marks={marks} />
      </div>
    </section>
  );
}
