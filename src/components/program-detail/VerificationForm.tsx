"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { formatCoordinates, VERIFICATION_STATUS_SHORT_LABELS } from "@/lib/format";
import { checkProjectRadius } from "@/lib/geo";
import { requestJson, uploadProofPhoto } from "@/lib/api-client";
import { canActAsCitizen } from "@/lib/navigation";
import { useSession } from "@/lib/use-session";
import { CONDITION_LABELS } from "@/lib/labels";
import type { ConditionStatus, ProgramDetailDto, VerificationStatus } from "@/types";
import { useToast } from "@/components/ui/Toast";
import { MapPinSimple } from "@phosphor-icons/react";
import { DeviceIssue } from "@/components/ui/DeviceIssue";

type Location = {
  latitude: number;
  longitude: number;
  simulated: boolean;
  distanceMeters: number;
  isWithinRadius: boolean;
};

const CONDITIONS = Object.keys(CONDITION_LABELS) as ConditionStatus[];

export function VerificationForm({ program }: { program: ProgramDetailDto }) {
  const router = useRouter();
  const { user, demoModeEnabled } = useSession();
  const [condition, setCondition] = useState<ConditionStatus | null>(null);
  const [location, setLocation] = useState<Location | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [evaluation, setEvaluation] = useState<{ score: number; status: VerificationStatus } | null>(null);
  const [gpsDenied, setGpsDenied] = useState(false);
  const [message, setMessageState] = useState<string | null>(null);
  const toast = useToast();

  function setMessage(text: string | null) {
    setMessageState(text);
    if (text)
      toast({ tone: "error", title: "Verifikasi belum terkirim", text });
  }

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function selectPhoto(file: File | null) {
    setPhoto(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  }

  function applyLocation(
    latitude: number,
    longitude: number,
    simulated: boolean,
  ) {
    const { distanceMeters, isWithinRadius } = checkProjectRadius(
      program.latitude,
      program.longitude,
      latitude,
      longitude,
      program.radiusMeters,
    );
    setLocation({
      latitude,
      longitude,
      simulated,
      distanceMeters,
      isWithinRadius,
    });
    setMessage(null);
  }

  const outsideRadiusOffsetDeg = (program.radiusMeters + 500) / 111_000;

  function readDeviceLocation() {
    if (!("geolocation" in navigator)) {
      setGpsDenied(true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setGpsDenied(false);
        applyLocation(coords.latitude, coords.longitude, false);
      },
      () => setGpsDenied(true),
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!condition) return setMessage("Pilih kondisi proyek yang kamu lihat.");
    if (!location)
      return setMessage(
        demoModeEnabled
          ? "Ambil lokasi GPS atau pilih titik uji lokasi terlebih dulu."
          : "Ambil lokasi GPS terlebih dulu.",
      );
    if (!photo) return setMessage("Unggah foto lapangan sebagai bukti.");
    if (comment.trim().length < 5)
      return setMessage("Tulis kondisi fisik di lokasi minimal 5 karakter.");

    setStatus("sending");
    setMessage(null);
    try {
      const { photoUrl, photoHash } = await uploadProofPhoto(
        photo,
        `${new Date().toLocaleString("id-ID")} | ${formatCoordinates(location.latitude, location.longitude)} | ${program.code}`,
      );
      const payload = await requestJson<{
        evaluation?: { score: number; status: VerificationStatus };
      }>(`/api/programs/${program.id}/verifications`, {
        method: "POST",
        json: {
          conditionStatus: condition,
          comment: comment.trim(),
          photoUrl,
          photoHash,
          latitude: location.latitude,
          longitude: location.longitude,
          isSimulatedLocation: location.simulated,
        },
      });

      const nextEval = payload.evaluation ?? null;
      setEvaluation(nextEval);
      setStatus("done");
      toast({
        tone: "success",
        title: "Verifikasi terkirim",
        text: nextEval
          ? `Laporanmu tercatat. Skor celah kini ${Math.round(nextEval.score)}/100 (${VERIFICATION_STATUS_SHORT_LABELS[nextEval.status]}).`
          : "Laporanmu masuk dan ikut dihitung ke skor celah.",
        actionLabel: "Lihat laporan",
        href: "#laporan-warga",
      });
      router.refresh();
    } catch (error) {
      setStatus("idle");
      setMessage(
        error instanceof Error
          ? error.message
          : "Verifikasi gagal dikirim. Coba lagi.",
      );
    }
  }

  if (!canActAsCitizen(user)) return null;

  return (
    <section id="verifikasi" className="page-x scroll-mt-28 border-t border-garis pt-14 pb-16 lg:pt-24 lg:pb-28">
      <form
        onSubmit={submit}
        className="flex flex-col gap-10 rounded-[32px] bg-biru-muda p-6 sm:p-9 lg:flex-row"
      >
        <div className="flex flex-1 flex-col items-start gap-[18px]">
          <h2 className="font-serif text-[28px] font-bold text-biru-tua">
            Kirim verifikasi lapangan
          </h2>
          <p className="text-base text-teks-redup">
            Kamu di dekat proyek ini? Kirim foto dan kondisi yang kamu lihat.
            Foto ditandai waktu dan koordinat GPS secara otomatis.
          </p>
          <fieldset className="flex w-full flex-col gap-3">
            <legend className="mb-3 text-[15px] font-semibold text-teks">
              Pilih kondisi saat ini
            </legend>
            <div className="flex flex-wrap gap-2.5">
              {CONDITIONS.map((value) => (
                <label
                  key={value}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center rounded-xl border-[1.5px] px-[18px] text-[15px] font-semibold focus-within:ring-2 focus-within:ring-biru-utama focus-within:ring-offset-2",
                    condition === value
                      ? "border-biru-utama bg-biru-utama text-white"
                      : "border-garis-tegas bg-white text-biru-tua",
                  )}
                >
                  <input
                    type="radio"
                    name="condition"
                    value={value}
                    checked={condition === value}
                    onChange={() => setCondition(value)}
                    className="sr-only"
                  />
                  {CONDITION_LABELS[value]}
                </label>
              ))}
            </div>
          </fieldset>

          <div
            className="flex w-full flex-col gap-3 rounded-2xl bg-white px-[18px] py-3.5"
            aria-live="polite"
          >
            <div className="flex flex-col gap-[3px]">
              <span className="text-sm font-medium text-teks-redup">
                {location?.simulated ? "Titik uji lokasi" : "GPS perangkat"}
              </span>
              <span
                className={cn(
                  "text-[15px] font-semibold",
                  !location || location.isWithinRadius
                    ? "text-biru-utama"
                    : "text-bata",
                )}
              >
                {location
                  ? `${formatCoordinates(location.latitude, location.longitude)}. Jarak ${location.distanceMeters} m, ${
                      location.isWithinRadius ? "dalam" : "di luar"
                    } radius proyek`
                  : demoModeEnabled
                    ? "Belum ada lokasi. Ambil GPS atau pilih titik uji lokasi."
                    : "Belum ada lokasi. Ambil lokasi GPS perangkat."}
              </span>
            </div>
            {gpsDenied && (
              <DeviceIssue
                icon={
                  <MapPinSimple size={24} weight="bold" aria-hidden="true" />
                }
                title="Lokasi belum aktif"
                text="Kami butuh titik GPS untuk memastikan kamu dekat proyek. Lokasimu tidak disimpan di luar laporan ini."
                steps={[
                  "Buka pengaturan situs di bilah alamat",
                  "Ubah Lokasi menjadi Izinkan",
                  "Muat ulang halaman ini",
                ]}
              >
                <Button onClick={readDeviceLocation} className="gap-2">
                  Coba lagi
                </Button>
                {demoModeEnabled && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setGpsDenied(false);
                      applyLocation(program.latitude, program.longitude, true);
                    }}
                  >
                    Gunakan titik uji lokasi
                  </Button>
                )}
              </DeviceIssue>
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={readDeviceLocation}
                className="px-4 py-2 text-sm"
              >
                Ambil lokasi GPS
              </Button>
              {demoModeEnabled && (
                <>
                  <Button
                    variant="outline"
                    onClick={() =>
                      applyLocation(program.latitude, program.longitude, true)
                    }
                    className="px-4 py-2 text-sm"
                  >
                    Uji di lokasi proyek
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      applyLocation(
                        program.latitude + outsideRadiusOffsetDeg,
                        program.longitude,
                        true,
                      )
                    }
                    className="px-4 py-2 text-sm"
                  >
                    Uji di luar radius
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-3.5">
          <input
            id="foto-lapangan"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => selectPhoto(event.target.files?.[0] ?? null)}
            className="peer sr-only"
          />
          <label
            htmlFor="foto-lapangan"
            className="flex min-h-[200px] flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-[20px] border-[1.5px] border-dashed border-biru-utama bg-white px-5 py-[30px] text-center peer-focus-visible:ring-2 peer-focus-visible:ring-biru-utama peer-focus-visible:ring-offset-2"
          >
            {previewUrl && photo ? (
              // eslint-disable-next-line @next/next/no-img-element -- pratinjau berkas lokal, bukan aset statis
              <img
                src={previewUrl}
                alt="Pratinjau foto lapangan"
                className="max-h-[220px] rounded-xl object-contain"
              />
            ) : (
              <>
                <span className="text-[17px] font-bold text-biru-utama">
                  Unggah foto lapangan
                </span>
                <span className="text-[15px] text-teks-redup">
                  JPG, PNG, atau WebP, maksimal 3 MB
                </span>
              </>
            )}
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="sr-only">Kondisi fisik di lokasi proyek</span>
            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="Tulis kondisi fisik di lokasi proyek"
              className="w-full resize-none rounded-2xl bg-white px-[18px] py-4 text-[15px] text-teks placeholder:text-teks-redup"
            />
          </label>

          {user === null && (
            <p className="text-[15px] text-teks">
              Kamu perlu masuk dulu untuk mengirim verifikasi.{" "}
              <Link
                href={`/masuk?next=${encodeURIComponent(`/programs/${program.id}#verifikasi`)}`}
                className="font-bold text-biru-utama underline"
              >
                Masuk sekarang
              </Link>
            </p>
          )}
          {message && (
            <p role="alert" className="text-[15px] font-semibold text-bata">
              {message}
            </p>
          )}
          {status === "done" ? (
            <p
              role="status"
              className="rounded-xl bg-white px-4 py-3.5 text-[15px] font-semibold text-biru-utama"
            >
              Terima kasih. Verifikasimu sudah tercatat
              {evaluation
                ? ` dan skor celah kini ${Math.round(evaluation.score)} / 100 (${VERIFICATION_STATUS_SHORT_LABELS[evaluation.status]}).`
                : " dan skor program diperbarui."}
            </p>
          ) : (
            <Button
              type="submit"
              disabled={status === "sending" || !user}
              className="w-full text-base"
            >
              {status === "sending" ? "Mengirim..." : "Kirim verifikasi"}
            </Button>
          )}
        </div>
      </form>
    </section>
  );
}
