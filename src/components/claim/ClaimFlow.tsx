"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ClaimStep } from "@/components/claim/ClaimStep";
import { ClaimHelp, ClaimSummary } from "@/components/claim/ClaimSummary";
import { DistributionMonitor } from "@/components/claim/DistributionMonitor";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { useToast } from "@/components/ui/Toast";
import {
  deriveClaimStatus,
  describeShortfalls,
  extractClaimCode,
  ITEM_MARK_LABELS,
  parsePackageItems,
  type ItemMark,
} from "@/lib/aid-claim";
import { readApiError, requestJson, uploadProofPhoto } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import {
  cleanDisplayName,
  VERIFICATION_STATUS_SHORT_LABELS,
} from "@/lib/format";
import { AID_CLAIM_LABELS, CLAIMER_ROLE_LABELS } from "@/lib/labels";
import { canActAsCitizen, ROLE_LABELS, ROLE_PANEL_LINK } from "@/lib/navigation";
import { useSession } from "@/lib/use-session";
import type {
  AidClaimLookupDto,
  AidClaimStatus,
  AidClaimerRole,
  ProgramDetailDto,
  ProgramDetailResponse,
  SampleClaimCodeDto,
  VerificationStatus,
} from "@/types";

const QrScanner = dynamic(
  () => import("@/components/claim/QrScanner").then((module) => module.QrScanner),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border-[1.5px] border-kunyit/55 bg-biru-indigo p-6 text-center text-white">
        <p className="text-base font-semibold">Menyiapkan pemindai QR...</p>
      </div>
    ),
  },
);

type ClaimEvaluation = {
  score: number;
  status: VerificationStatus;
};

type ClaimFlowProps = {
  initialCode?: string;
  initialProgram?: ProgramDetailDto | null;
};

const MARK_STYLES: Record<ItemMark, string> = {
  intact: "bg-biru-utama text-white",
  short: "bg-bata text-white",
  missing: "bg-bata text-white",
};

function QrTargetGraphic() {
  return (
    <svg
      width="84"
      height="84"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="size-16 sm:size-[88px]"
    >
      <rect x="3" y="3" width="7" height="7" rx="1" stroke="#173f40" strokeWidth="2" />
      <rect x="5" y="5" width="3" height="3" fill="#173f40" />
      <rect x="14" y="3" width="7" height="7" rx="1" stroke="#173f40" strokeWidth="2" />
      <rect x="16" y="5" width="3" height="3" fill="#173f40" />
      <rect x="3" y="14" width="7" height="7" rx="1" stroke="#173f40" strokeWidth="2" />
      <rect x="5" y="16" width="3" height="3" fill="#173f40" />
      <path
        d="M14 14h3v3h-3zM18 14h3v2h-3zM14 18h2v3h-2zM18 18h3v3h-3z"
        fill="#173f40"
      />
    </svg>
  );
}

export function ClaimFlow({ initialCode, initialProgram = null }: ClaimFlowProps) {
  const router = useRouter();
  const { user, demoModeEnabled } = useSession();
  const citizenCanSubmit = canActAsCitizen(user);
  const staffPanel = user && !citizenCanSubmit ? ROLE_PANEL_LINK[user.role] : undefined;
  const [monitoredProgram, setMonitoredProgram] = useState<ProgramDetailDto | null>(
    initialProgram,
  );
  const [codeInput, setCodeInput] = useState(initialCode ?? "");
  const [samples, setSamples] = useState<SampleClaimCodeDto[]>([]);
  const [cameraLoaded, setCameraLoaded] = useState(false);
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
  const [submittedStatus, setSubmittedStatus] = useState<AidClaimStatus | null>(
    null,
  );
  const [evaluation, setEvaluation] = useState<ClaimEvaluation | null>(null);
  const autoLookedUp = useRef(false);
  const manualInputRef = useRef<HTMLInputElement>(null);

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

  const scrollToChecklist = useCallback(() => {
    document
      .getElementById("konfirmasi-paket")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const switchToManual = useCallback(() => {
    setScanning(false);
    document
      .getElementById("kode-manual")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => {
      manualInputRef.current?.focus({ preventScroll: true });
    }, 350);
  }, []);

  const refreshMonitoredProgram = useCallback(async (programId: string) => {
    try {
      const { program } = await requestJson<ProgramDetailResponse>(
        `/api/programs/${encodeURIComponent(programId)}`,
        { cache: "no-store" },
      );
      setMonitoredProgram(program);
    } catch {
      // Pertahankan pantauan terakhir bila sinkronisasi ulang gagal.
    }
  }, []);

  const lookup = useCallback(
    async (rawCode: string, scrollOnSuccess = false) => {
      const code = extractClaimCode(rawCode);
      setScanning(false);
      setBusy("lookup");
      setMessage(null);
      setSubmittedStatus(null);
      setEvaluation(null);
      try {
        const response = await fetch(
          `/api/aid/claim?code=${encodeURIComponent(code)}`,
          { cache: "no-store" },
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
        void refreshMonitoredProgram(found.program.id);
        if (found.claimStatus !== "unclaimed") {
          setMessage("Kupon ini sudah pernah dikonfirmasi.");
        }
        if (scrollOnSuccess) {
          scrollToChecklist();
        }
      } catch (error) {
        setDistribution(null);
        setMessage(
          error instanceof Error ? error.message : "Kupon tidak dapat dibaca.",
        );
      } finally {
        setBusy(null);
      }
    },
    [refreshMonitoredProgram, scrollToChecklist],
  );

  useEffect(() => {
    if (!initialCode || autoLookedUp.current) return;
    autoLookedUp.current = true;
    void lookup(initialCode, false);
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
    setSubmittedStatus(null);
    setEvaluation(null);
    switchToManual();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!distribution || !citizenCanSubmit) return;

    setBusy("submit");
    setMessage(null);
    try {
      const claimStatus = deriveClaimStatus(marks);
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
          claimStatus,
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
      setSubmittedStatus(claimStatus);
      loadSamples();
      await refreshMonitoredProgram(distribution.program.id);
      const statusLabel = AID_CLAIM_LABELS[claimStatus];
      const cappedNote =
        nextEval &&
        nextEval.score >= 100 &&
        claimStatus === "received_intact"
          ? " Indikator anomali lain pada program ini masih aktif."
          : "";
      toast({
        tone: "success",
        title: `Status "${statusLabel}" tercatat`,
        text: nextEval
          ? `Skor celah program kini ${Math.round(nextEval.score)}/100 (${VERIFICATION_STATUS_SHORT_LABELS[nextEval.status]}).${cappedNote}`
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

  const submitted = submittedStatus !== null;
  const reviewable = distribution !== null && !alreadyClaimed && !submitted;

  return (
    <>
      <section
        id="pindai-qr"
        className="page-x scroll-mt-24 border-t border-garis bg-white py-16 sm:py-24 lg:scroll-mt-28 lg:py-32 xl:py-36"
      >
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_minmax(0,560px)] lg:gap-x-16 lg:gap-y-8">
          <div className="flex flex-col items-start gap-4 lg:col-start-1 lg:row-start-1">
            <SectionLabel>Jalur 1 kamera</SectionLabel>
            <h2 className="font-serif text-[28px] leading-[1.15] font-bold text-biru-tua sm:text-[38px]">
              Pindai kode QR pada kupon bantuan
            </h2>
            <p className="text-base leading-normal text-teks-redup sm:text-[17px]">
              Arahkan kamera perangkat ke stiker QR di kemasan bantuan. Gambar
              diproses langsung di perangkat dan tidak pernah disimpan.
            </p>
          </div>

          <div className="flex flex-col gap-4 rounded-[22px] rounded-tr-[56px] bg-biru-tua p-5 text-white sm:rounded-[28px] sm:rounded-tr-[72px] sm:p-7 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
            <div className="flex items-center justify-between gap-3">
              <p className="text-base font-bold text-white">
                {scanning ? "Pemindai kamera aktif" : "Pratinjau area kamera"}
              </p>
              <span className="shrink-0 rounded-full bg-kunyit px-3 py-1 text-xs font-bold text-biru-tua">
                {scanning ? "Memindai" : "Kamera siaga"}
              </span>
            </div>

            {cameraLoaded && (
              <div className={scanning ? "block" : "hidden"}>
                <QrScanner
                  active={scanning}
                  onScan={(code) => void lookup(code, true)}
                  onManualFallback={switchToManual}
                />
              </div>
            )}
            {!scanning && (
              <div className="flex flex-col items-center justify-center gap-3.5 rounded-[18px] border-[1.5px] border-dashed border-kunyit/55 bg-biru-indigo px-5 py-7 text-center sm:py-9">
                <div className="flex size-[104px] items-center justify-center rounded-2xl border-[2.5px] border-kunyit bg-white sm:size-[132px] sm:rounded-[18px]">
                  <QrTargetGraphic />
                </div>
                <p className="text-sm font-semibold text-white/90 sm:text-[15px]">
                  Posisikan kupon bantuan di tengah bingkai kamera
                </p>
              </div>
            )}

            <p className="text-xs text-white/75 sm:text-sm">
              Mendukung kode cetak resmi berawalan SKD-...
            </p>
          </div>

          <div className="flex flex-col gap-5 lg:col-start-1 lg:row-start-2">
            {distribution && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-biru-utama/30 bg-biru-muda px-4 py-3 text-sm text-biru-tua">
                <span>
                  Kupon aktif:{" "}
                  <strong className="font-bold">{distribution.claimCode}</strong>
                </span>
                <a
                  href="#konfirmasi-paket"
                  className="font-bold text-biru-utama underline"
                >
                  Lihat rincian paket
                </a>
              </div>
            )}
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Button
                onClick={() => {
                  setCameraLoaded(true);
                  setScanning((open) => !open);
                }}
                className="w-full justify-center gap-2.5 px-6 py-3.5 text-base sm:w-auto"
              >
                <Image
                  src="/images/klaim/ikon-qr.svg"
                  alt=""
                  width={22}
                  height={22}
                />
                {scanning ? "Tutup kamera" : "Buka kamera QR"}
              </Button>
              <Button
                variant="outline"
                onClick={switchToManual}
                className="w-full justify-center border-[1.5px] border-garis-tegas bg-white px-5 py-3.5 text-[15px] text-biru-tua sm:w-auto"
              >
                QR buram? Ketik kode manual
              </Button>
            </div>
            <p className="rounded-[14px] bg-biru-muda px-4 py-3.5 text-sm font-medium text-biru-tua sm:text-[15px]">
              Saat QR terbaca, halaman langsung mengarah ke daftar isi paket di
              bawah untuk dicocokkan.
            </p>
          </div>
        </div>
      </section>

      <section
        id="kode-manual"
        className="page-x scroll-mt-24 bg-biru-tua py-16 text-white sm:py-24 lg:scroll-mt-28 lg:py-32 xl:py-36"
      >
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,520px)_1fr] lg:gap-16">
          <div className="flex flex-col items-start gap-5">
            <SectionLabel tone="light">Jalur 2 input manual</SectionLabel>
            <h2 className="font-serif text-[28px] leading-[1.15] font-bold text-white sm:text-[38px]">
              Atau ketik kode kupon yang tercetak di paket
            </h2>
            <p className="text-base leading-normal text-white/85 sm:text-[17px]">
              Pakai cara ini jika stiker QR terlipat, buram, atau perangkat
              tidak memiliki akses kamera. Kode kupon tertulis tepat di bawah
              kode QR.
            </p>
            <p className="rounded-[14px] bg-biru-indigo px-4 py-3.5 text-sm font-medium text-white/90 sm:text-[15px]">
              Nama penerima dan NIK tetap disamarkan dan tidak pernah tampil ke
              publik.
            </p>
          </div>

          <div className="flex flex-col gap-5 rounded-[22px] rounded-tl-[48px] bg-white p-6 text-teks sm:rounded-[28px] sm:rounded-tl-[72px] sm:p-10">
            <h3 className="font-serif text-2xl font-bold text-biru-tua">
              Masukkan kode kupon
            </h3>
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:rounded-2xl sm:border-2 sm:border-biru-utama sm:bg-white sm:p-2 sm:pl-5 sm:focus-within:ring-2 sm:focus-within:ring-biru-utama sm:focus-within:ring-offset-2">
              <label htmlFor="input-kode-manual" className="sr-only">
                Kode kupon bantuan
              </label>
              <input
                ref={manualInputRef}
                id="input-kode-manual"
                value={codeInput}
                onChange={(event) => setCodeInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  void lookup(codeInput, true);
                }}
                placeholder={
                  samples[0]?.claimCode
                    ? `Contoh: ${samples[0].claimCode}`
                    : "Masukkan kode kupon SKD-..."
                }
                autoComplete="off"
                className="min-h-12 min-w-0 flex-1 rounded-[14px] border-2 border-biru-utama bg-latar px-4 text-[17px] text-teks uppercase placeholder:text-teks-redup placeholder:normal-case focus:ring-2 focus:ring-biru-utama focus:outline-none sm:min-h-11 sm:rounded-none sm:border-0 sm:bg-transparent sm:px-0 sm:focus:ring-0"
              />
              <Button
                onClick={() => void lookup(codeInput, true)}
                disabled={busy === "lookup" || codeInput.trim().length < 4}
                className="w-full sm:w-auto"
              >
                {busy === "lookup" ? "Memeriksa..." : "Cek kode"}
              </Button>
            </div>
            {message && !distribution && (
              <p role="alert" className="text-[15px] font-semibold text-bata">
                {message}
              </p>
            )}
            {demoModeEnabled && samples.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="text-sm text-teks-redup sm:text-[15px]">
                  Kode contoh untuk demo:
                </p>
                <ul className="flex flex-wrap gap-2">
                  {samples.map(({ claimCode }) => (
                    <li key={claimCode}>
                      <button
                        type="button"
                        onClick={() => void lookup(claimCode, true)}
                        className="min-h-11 rounded-xl border-[1.5px] border-garis-tegas bg-latar px-3.5 text-sm font-semibold text-biru-tua hover:border-biru-utama sm:text-[15px]"
                      >
                        {claimCode}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      <section
        id="konfirmasi-paket"
        className="page-x flex scroll-mt-24 flex-col gap-9 bg-white py-16 sm:py-24 lg:scroll-mt-28 lg:gap-12 lg:py-32"
      >
        <div className="flex flex-col gap-3">
          <SectionLabel>Langkah lanjutan</SectionLabel>
          <h2 className="font-serif text-[28px] font-bold text-biru-tua sm:text-[40px]">
            Cocokkan isi paket setelah kupon terbaca
          </h2>
          <p className="text-base text-teks-redup sm:text-[17px]">
            {distribution
              ? `Kupon aktif ${distribution.claimCode} (${cleanDisplayName(distribution.program.title)}) telah dimuat. Cocokkan isi paket lalu kirim konfirmasi.`
              : "Pilih kupon lewat Pindai QR atau Input Manual di atas, lalu periksa kelengkapan tiap barang sebelum mengirim konfirmasi."}
          </p>
        </div>

        <div className="flex flex-col gap-12 xl:flex-row xl:items-start xl:gap-16">
          <form onSubmit={submit} className="min-w-0 flex-1">
            <ol className="flex flex-col">
              <ClaimStep
                number={1}
                title={
                  distribution ? "Kupon aktif terbaca" : "Kupon belum dipilih"
                }
                tone={distribution ? "done" : "upcoming"}
              >
                {distribution ? (
                  <div className="flex flex-col items-start gap-3 rounded-2xl bg-biru-muda px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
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
                      className="w-full shrink-0 border-[1.5px] bg-white px-[18px] py-2.5 sm:w-auto"
                    >
                      Ganti kupon
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-garis-tegas bg-latar px-5 py-4">
                    <p className="text-base text-teks-redup">
                      Belum ada kupon yang dimuat. Pindai kode QR atau masukkan
                      kode manual pada jalur di atas.
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <Button
                        href="#pindai-qr"
                        variant="outline"
                        className="bg-white px-4 py-2 text-sm"
                      >
                        Ke Pindai QR
                      </Button>
                      <Button
                        href="#kode-manual"
                        variant="outline"
                        className="bg-white px-4 py-2 text-sm"
                      >
                        Ke Ketik Manual
                      </Button>
                    </div>
                  </div>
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
                          className="flex flex-wrap items-center justify-between gap-3 border-t border-garis px-4 py-3.5 first:border-t-0 sm:px-5 sm:py-4"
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
                                    "flex min-h-11 flex-1 cursor-pointer items-center justify-center px-2 text-xs font-semibold whitespace-nowrap focus-within:ring-2 focus-within:ring-biru-utama focus-within:ring-inset sm:flex-initial sm:px-[18px] sm:text-[15px]",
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
                {reviewable && !citizenCanSubmit && user && (
                  <div className="flex flex-col items-start gap-3 rounded-2xl border border-garis-tegas bg-latar p-5">
                    <p className="text-base leading-normal text-teks">
                      Kamu sedang masuk sebagai{" "}
                      <strong className="font-bold">{ROLE_LABELS[user.role]}</strong>.
                      Konfirmasi penerimaan bantuan hanya dapat dikirim oleh penerima atau warga.
                    </p>
                    {staffPanel && (
                      <Button href={staffPanel.href} variant="outline" className="bg-white">
                        Kembali ke {staffPanel.label}
                      </Button>
                    )}
                  </div>
                )}
                {reviewable && citizenCanSubmit && (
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
                        <span
                          className={
                            photo
                              ? "truncate text-lg font-bold text-biru-utama"
                              : "text-lg leading-snug font-bold text-biru-utama"
                          }
                        >
                          {photo ? photo.name : "Unggah foto isi paket"}
                        </span>
                        <span className="text-[15px] text-teks-redup">
                          JPG, PNG, atau WebP, maksimal 3 MB. Foto barangnya
                          saja.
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
                {submitted && submittedStatus && (
                  <div
                    role="status"
                    className="flex flex-col gap-1.5 rounded-2xl bg-biru-muda px-5 py-4 text-biru-tua"
                  >
                    <p className="text-[17px] font-semibold">
                      Terima kasih. Konfirmasi {distribution?.claimCode} (
                      {AID_CLAIM_LABELS[submittedStatus]}) tercatat dan skor
                      program dihitung ulang.
                    </p>
                    {evaluation && (
                      <p className="text-[15px] font-medium tabular-nums">
                        Skor celah realisasi terbaru:{" "}
                        <strong className="font-extrabold">
                          {Math.round(evaluation.score)} / 100
                        </strong>{" "}
                        ({VERIFICATION_STATUS_SHORT_LABELS[evaluation.status]}).
                        {evaluation.score >= 100 &&
                          submittedStatus === "received_intact" &&
                          " Indikator anomali lain pada program ini masih aktif."}
                      </p>
                    )}
                  </div>
                )}
                {!reviewable && !submitted && (
                  <p className="text-[17px] text-teks-redup">
                    Kirim konfirmasi setelah isi paketmu dicocokkan.
                  </p>
                )}
                {message && distribution && (
                  <p role="alert" className="text-base font-semibold text-bata">
                    {message}
                  </p>
                )}
              </ClaimStep>
            </ol>
          </form>

          <ClaimSummary distribution={distribution} items={items} marks={marks} />
        </div>
        <ClaimHelp />
      </section>
      {monitoredProgram && (
        <Reveal>
          <DistributionMonitor program={monitoredProgram} />
        </Reveal>
      )}
    </>
  );
}
