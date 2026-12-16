"use client";

import { Check, Heart, MapPin, Path } from "@phosphor-icons/react";
import { useState, type FormEvent, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/Button";
import { Field, FIELD_CONTROL } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { requestJson } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import { readDeviceCoordinates } from "@/lib/device-location";
import { formatDate, formatRupiah, formatRupiahShort } from "@/lib/format";
import type { ProgramType, SessionUser } from "@/types";

const DEFAULT_COORDINATES = { latitude: -7.0562, longitude: 110.4411 };
const CATEGORIES = {
  infrastructure: [
    "Jalan desa",
    "Jembatan",
    "Irigasi",
    "Fasilitas kesehatan",
    "Sekolah",
  ],
  aid: ["Paket pangan", "Bibit", "Bantuan tunai", "Alat produksi"],
} as const;
const REQUIRED_FIELDS = [
  "title",
  "description",
  "regionName",
  "targetSpec",
  "targetVolume",
  "unitLabel",
  "unitCost",
  "budget",
  "startDate",
  "endDate",
  "contractor",
] as const;

const LocationPicker = dynamic(
  () =>
    import("@/components/map/LocationPicker").then((mod) => mod.LocationPicker),
  {
    ssr: false,
    loading: () => (
      <p className="h-[260px] rounded-2xl bg-biru-muda p-4 text-teks-redup">
        Memuat peta...
      </p>
    ),
  },
);

const MOBILE_STEPS = [
  {
    label: "Data dasar",
    card: 1,
    fields: ["title", "description"],
    next: "Lanjut ke anggaran",
  },
  {
    label: "Anggaran",
    card: 3,
    fields: ["targetSpec", "targetVolume", "unitLabel", "unitCost", "budget"],
    next: "Lanjut ke lokasi",
  },
  {
    label: "Lokasi",
    card: 2,
    fields: ["regionName"],
    next: "Lanjut ke jadwal",
  },
  {
    label: "Jadwal",
    card: 4,
    fields: ["startDate", "endDate", "contractor"],
    next: "",
  },
] as const;

type FieldName = (typeof REQUIRED_FIELDS)[number];
type FormState = Record<FieldName, string>;

const EMPTY_FORM: FormState = {
  title: "",
  description: "",
  regionName: "",
  targetSpec: "",
  targetVolume: "",
  unitLabel: "",
  unitCost: "",
  budget: "",
  startDate: "",
  endDate: "",
  contractor: "",
};

const TYPE_CARDS = [
  {
    value: "infrastructure",
    title: "Infrastruktur",
    note: "Jalan, jembatan, bangunan publik",
    Icon: Path,
  },
  {
    value: "aid",
    title: "Bantuan",
    note: "Paket pangan, bibit, bantuan sosial",
    Icon: Heart,
  },
] as const;

function digits(text: string): number {
  return Number(text.replace(/\D/g, "")) || 0;
}

function money(text: string): string {
  const value = digits(text);
  return value ? value.toLocaleString("id-ID") : "";
}

function validate(
  form: FormState,
  coordinates: { latitude: number; longitude: number },
): Partial<Record<FieldName | "coordinates", string>> {
  const errors: Partial<Record<FieldName | "coordinates", string>> = {};
  for (const name of REQUIRED_FIELDS)
    if (!form[name].trim()) errors[name] = "Wajib diisi.";
  if (form.title.trim() && form.title.trim().length < 5)
    errors.title = "Judul minimal 5 karakter.";
  if (form.description.trim() && form.description.trim().length < 10)
    errors.description = "Deskripsi minimal 10 karakter.";
  if (form.targetSpec.trim() && form.targetSpec.trim().length < 5)
    errors.targetSpec = "Spesifikasi target minimal 5 karakter.";
  if (form.contractor.trim() && form.contractor.trim().length < 2)
    errors.contractor = "Nama pelaksana minimal 2 karakter.";
  if (form.regionName.trim() && form.regionName.trim().length < 2)
    errors.regionName = "Nama wilayah minimal 2 karakter.";
  if (form.targetVolume && digits(form.targetVolume) <= 0)
    errors.targetVolume = "Volume target harus lebih dari 0.";
  if (form.unitCost && digits(form.unitCost) <= 0)
    errors.unitCost = "Patokan biaya satuan harus lebih dari 0.";
  if (form.budget && digits(form.budget) <= 0)
    errors.budget = "Pagu anggaran harus lebih dari 0.";
  if (form.startDate && form.endDate && form.endDate < form.startDate)
    errors.endDate =
      "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.";
  if (
    !Number.isFinite(coordinates.latitude) ||
    coordinates.latitude < -90 ||
    coordinates.latitude > 90 ||
    !Number.isFinite(coordinates.longitude) ||
    coordinates.longitude < -180 ||
    coordinates.longitude > 180
  ) {
    errors.coordinates =
      "Koordinat harus valid (lintang -90 sampai 90, bujur -180 sampai 180).";
  }
  return errors;
}

function Card({
  step,
  title,
  hint,
  children,
  className,
  mobileVisible,
}: {
  step: number;
  title: string;
  hint: string;
  children: ReactNode;
  className?: string;
  mobileVisible: boolean;
}) {
  return (
    <section
      className={cn(
        "flex-col gap-5 rounded-3xl border-[1.5px] border-garis bg-white p-6 lg:flex",
        mobileVisible ? "flex" : "hidden",
        className,
      )}
    >
      <header className="flex items-start gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-biru-muda text-sm font-bold text-biru-utama">
          {step}
        </span>
        <div>
          <h2 className="font-serif text-xl font-bold text-biru-tua">
            {title}
          </h2>
          <p className="text-sm text-teks-redup">{hint}</p>
        </div>
      </header>
      {children}
    </section>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? (
    <span role="alert" className="text-sm font-semibold text-bata">
      {message}
    </span>
  ) : null;
}

export function NewProgramForm({ user }: { user: SessionUser }) {
  const toast = useToast();
  const [programType, setProgramType] = useState<ProgramType>("infrastructure");
  const [category, setCategory] = useState<string>(
    CATEGORIES.infrastructure[0],
  );
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [coordinates, setCoordinates] = useState(DEFAULT_COORDINATES);
  const [radius, setRadius] = useState(250);
  const [errors, setErrors] = useState<
    Partial<Record<FieldName | "coordinates", string>>
  >({});
  const [busy, setBusy] = useState(false);
  const [mobileStep, setMobileStep] = useState(0);
  const [saved, setSaved] = useState<{
    code: string;
    title: string;
    budget: number;
    endDate: string;
  } | null>(null);
  const mobileCard = MOBILE_STEPS[mobileStep].card;

  const budget = digits(form.budget);
  const volume = digits(form.targetVolume);
  const benchmark = digits(form.unitCost);
  const estimatedUnitCost = volume > 0 && budget > 0 ? Math.round(budget / volume) : null;
  const unitCostRatioPct =
    estimatedUnitCost !== null && benchmark > 0
      ? Math.round((estimatedUnitCost / benchmark) * 100)
      : null;
  const filled = REQUIRED_FIELDS.filter((name) => form[name].trim()).length;
  const completeness = Math.round((filled / REQUIRED_FIELDS.length) * 100);

  function setField(name: FieldName, value: string) {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  function pickType(value: ProgramType) {
    setProgramType(value);
    setCategory(CATEGORIES[value][0]);
  }

  async function locateMe() {
    setCoordinates(await readDeviceCoordinates(coordinates));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user.agencyId) {
      toast({
        tone: "error",
        title: "Akun belum terhubung ke instansi",
        text: "Masuk dengan akun Admin OPD yang terdaftar pada sebuah instansi.",
      });
      return;
    }
    const found = validate(form, coordinates);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast({
        tone: "error",
        title: "Formulir belum lengkap",
        text: "Periksa kolom yang ditandai merah.",
      });
      return;
    }
    setBusy(true);
    const prefix = programType === "aid" ? "AID" : "INF";
    const code = `${prefix}-${new Date().getFullYear()}-${String((crypto.getRandomValues(new Uint32Array(1))[0] % 900) + 100)}`;
    try {
      await requestJson("/api/programs", {
        method: "POST",
        json: {
          code,
          agencyId: user.agencyId ?? "",
          title: form.title.trim(),
          programType,
          category,
          description: form.description.trim(),
          targetSpec: form.targetSpec.trim(),
          targetVolume: digits(form.targetVolume),
          unitLabel: form.unitLabel.trim(),
          unitCostBenchmark: digits(form.unitCost),
          budgetAllocated: budget,
          budgetDisbursed: 0,
          contractorOrDistributor: form.contractor.trim(),
          regionName: form.regionName.trim(),
          latitude: coordinates.latitude,
          longitude: coordinates.longitude,
          radiusMeters: radius,
          startDate: form.startDate,
          endDate: form.endDate,
        },
      });
      toast({
        tone: "success",
        title: "Program tersimpan",
        text: `${code} sudah tampil di pantauan warga.`,
        actionLabel: "Lihat program",
        href: "/opd",
      });
      setSaved({
        code,
        title: form.title.trim(),
        budget,
        endDate: form.endDate,
      });
    } catch (error) {
      setBusy(false);
      toast({
        tone: "error",
        title: "Program belum tersimpan",
        text: error instanceof Error ? error.message : undefined,
      });
    }
  }

  const stepStates = [
    {
      label: "Jenis dan identitas",
      hint: "Infrastruktur atau bantuan",
      done:
        form.title.trim().length > 0 && form.description.trim().length >= 10,
    },
    {
      label: "Lokasi",
      hint: "Wilayah dan titik pilih",
      done: form.regionName.trim().length > 0,
    },
    {
      label: "Target dan anggaran",
      hint: "Volume dan pagu",
      done:
        form.targetSpec.trim().length > 0 &&
        digits(form.targetVolume) > 0 &&
        digits(form.budget) > 0,
    },
    {
      label: "Jadwal dan pelaksana",
      hint: "Waktu pengerjaan",
      done: Boolean(form.startDate && form.endDate && form.contractor.trim()),
    },
    { label: "Tinjau dan simpan", hint: "Periksa ringkasan", done: false },
  ];

  function goNext() {
    const found = validate(form, coordinates);
    const stepFields: ReadonlyArray<FieldName | "coordinates"> =
      MOBILE_STEPS[mobileStep].card === 2
        ? [...MOBILE_STEPS[mobileStep].fields, "coordinates"]
        : MOBILE_STEPS[mobileStep].fields;
    const stepErrors = stepFields.filter((name) => found[name]);
    if (stepErrors.length > 0) {
      setErrors(found);
      toast({
        tone: "error",
        title: `${stepErrors.length} isian perlu diperbaiki`,
        text: "Periksa kolom yang ditandai merah.",
      });
      return;
    }
    setMobileStep(mobileStep + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function addAnother() {
    setSaved(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setMobileStep(0);
    setBusy(false);
  }

  const inputProps = (name: FieldName) => ({
    value: form[name],
    onChange: (event: { target: { value: string } }) =>
      setField(name, event.target.value),
    "aria-invalid": errors[name] ? true : undefined,
    className: cn(FIELD_CONTROL, errors[name] && "border-bata"),
  });

  if (saved)
    return (
      <div className="page-x flex flex-col gap-4 bg-latar py-10 lg:items-center lg:py-14">
        <div className="animate-pop flex w-full max-w-[640px] flex-col gap-3 rounded-3xl bg-biru-utama p-7 text-white">
          <span className="flex size-12 items-center justify-center rounded-full bg-white text-biru-utama">
            <Check size={24} weight="bold" aria-hidden="true" />
          </span>
          <h1 className="pt-2 font-serif text-[28px] leading-tight font-bold">
            Program berhasil ditambahkan
          </h1>
          <p className="text-base text-white/85">
            {saved.code} sudah masuk daftar program dan tercatat di jejak audit.
          </p>
        </div>
        <dl className="w-full max-w-[640px] rounded-3xl border-[1.5px] border-garis-tegas bg-white p-5">
          {[
            ["Kode", saved.code],
            ["Judul", saved.title],
            ["Anggaran", formatRupiahShort(saved.budget)],
            ["Tenggat", formatDate(saved.endDate)],
            ["Status", "Menunggu bukti"],
          ].map(([label, value]) => (
            <div
              key={label}
              className="flex justify-between gap-4 border-b border-garis py-3 first:pt-0 last:border-b-0 last:pb-0"
            >
              <dt className="text-teks-redup">{label}</dt>
              <dd className="text-right font-bold text-teks">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex w-full max-w-[640px] flex-col gap-3">
          <Button href="/opd">Lihat di daftar program</Button>
          <Button href="/opd#buat-qr" variant="outline">
            Buat kartu QR bantuan
          </Button>
          <Button
            variant="outline"
            onClick={addAnother}
            className="border-garis-tegas text-biru-tua"
          >
            Tambah program lain
          </Button>
        </div>
      </div>
    );

  return (
    <form
      onSubmit={submit}
      noValidate
      className="page-x flex flex-col gap-6 bg-latar pt-10 pb-12"
    >
      <nav
        aria-label="Jejak halaman"
        className="text-sm font-semibold text-biru-utama"
      >
        Panel OPD &rsaquo; Program &rsaquo;{" "}
        <span className="text-teks-redup">Tambah baru</span>
      </nav>
      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-[30px] leading-tight font-bold text-biru-tua lg:text-[40px]">
          Tambah program baru
        </h1>
        <p className="max-w-[640px] text-base text-teks-redup">
          Isi data program supaya warga bisa memantau dan auditor bisa
          memeriksanya. Semua isian bersifat simulasi.
        </p>
      </div>

      <ol className="-mx-5 flex items-center gap-2 overflow-x-auto px-5 lg:hidden">
        {MOBILE_STEPS.map(({ label }, index) => (
          <li
            key={label}
            className="flex shrink-0 items-center gap-2 text-sm font-semibold text-biru-tua"
          >
            <span
              className={cn(
                "flex size-8 items-center justify-center rounded-full border-[1.5px] text-sm font-bold",
                index < mobileStep && "border-biru-utama text-biru-utama",
                index === mobileStep &&
                  "border-biru-utama bg-biru-utama text-white",
                index > mobileStep &&
                  "border-garis-tegas bg-white text-teks-redup",
              )}
            >
              {index < mobileStep ? (
                <Check size={14} weight="bold" aria-hidden="true" />
              ) : (
                index + 1
              )}
            </span>
            {label}
            {index < MOBILE_STEPS.length - 1 && (
              <span aria-hidden className="h-0.5 w-5 bg-garis-tegas" />
            )}
          </li>
        ))}
      </ol>

      <ol className="hidden grid-cols-5 gap-3 rounded-full bg-biru-tua p-4 px-8 text-white lg:grid">
        {stepStates.map(({ label, hint, done }, index) => (
          <li key={label} className="flex items-center gap-3">
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                done
                  ? "bg-kunyit text-biru-tua"
                  : "border border-white/40 text-white",
              )}
            >
              {done ? (
                <Check size={16} weight="bold" aria-hidden="true" />
              ) : (
                index + 1
              )}
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-bold">{label}</span>
              <span className="text-xs text-white/70">{hint}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <Card
            mobileVisible={mobileCard === 1}
            step={1}
            title="Jenis dan identitas"
            hint="Pilih jenis program yang akan dipantau warga."
          >
            <div
              className="grid gap-3 sm:grid-cols-2"
              role="radiogroup"
              aria-label="Jenis program"
            >
              {TYPE_CARDS.map(({ value, title, note, Icon }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={programType === value}
                  onClick={() => pickType(value)}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl border-[1.5px] p-4 text-left transition",
                    programType === value
                      ? "border-biru-utama bg-biru-muda"
                      : "border-garis bg-white hover:border-garis-tegas",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-11 shrink-0 items-center justify-center rounded-xl",
                      programType === value
                        ? "bg-biru-utama text-white"
                        : "bg-biru-muda text-biru-utama",
                    )}
                  >
                    <Icon size={22} weight="bold" aria-hidden="true" />
                  </span>
                  <span className="flex flex-1 flex-col">
                    <span className="font-bold text-biru-tua">{title}</span>
                    <span className="text-sm text-teks-redup">{note}</span>
                  </span>
                  {programType === value && (
                    <Check
                      size={18}
                      weight="bold"
                      className="text-biru-utama"
                      aria-hidden="true"
                    />
                  )}
                </button>
              ))}
            </div>
            <Field label="Kategori">
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className={FIELD_CONTROL}
              >
                {CATEGORIES[programType].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <span className="text-xs text-teks-redup">
                Kode program dibuat otomatis saat disimpan.
              </span>
            </Field>
            <Field label="Judul program">
              <input
                {...inputProps("title")}
                minLength={5}
                maxLength={160}
                placeholder="Pengaspalan Jalan Dusun 3"
              />
              <FieldError message={errors.title} />
            </Field>
            <Field label="Deskripsi">
              <textarea
                {...inputProps("description")}
                rows={4}
                maxLength={500}
                placeholder="Jelaskan pekerjaan dan siapa yang terbantu."
              />
              <span className="text-xs text-teks-redup">
                {form.description.length} dari 500 karakter
              </span>
              <FieldError message={errors.description} />
            </Field>
          </Card>

          <Card
            mobileVisible={mobileCard === 2}
            step={2}
            title="Lokasi dan jangkauan"
            hint="Tentukan titik proyek. Laporan warga dihitung dari radius ini."
          >
            <Field label="Wilayah (kecamatan)">
              <input
                {...inputProps("regionName")}
                placeholder="Kec. Karya Baru"
              />
              <FieldError message={errors.regionName} />
            </Field>
            <LocationPicker
              value={coordinates}
              radiusMeters={radius}
              onChange={setCoordinates}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Lintang">
                <input
                  type="number"
                  min={-90}
                  max={90}
                  step="any"
                  value={coordinates.latitude}
                  onChange={(event) => {
                    setCoordinates({
                      ...coordinates,
                      latitude: Number(event.target.value),
                    });
                    setErrors((current) => ({ ...current, coordinates: undefined }));
                  }}
                  className={cn(FIELD_CONTROL, "tabular-nums")}
                />
              </Field>
              <Field label="Bujur">
                <input
                  type="number"
                  min={-180}
                  max={180}
                  step="any"
                  value={coordinates.longitude}
                  onChange={(event) => {
                    setCoordinates({
                      ...coordinates,
                      longitude: Number(event.target.value),
                    });
                    setErrors((current) => ({ ...current, coordinates: undefined }));
                  }}
                  className={cn(FIELD_CONTROL, "tabular-nums")}
                />
              </Field>
            </div>
            <FieldError message={errors.coordinates} />
            <Button
              variant="outline"
              onClick={() => void locateMe()}
              className="gap-2 self-start"
            >
              <MapPin size={16} weight="bold" aria-hidden="true" /> Pakai
              lokasiku sekarang
            </Button>
            <label className="flex flex-col gap-2">
              <span className="flex items-center justify-between text-base font-bold text-teks">
                Radius pemeriksaan
                <span className="rounded-full bg-biru-muda px-3 py-0.5 text-sm text-biru-utama">
                  {radius} m
                </span>
              </span>
              <input
                type="range"
                min={100}
                max={1000}
                step={50}
                value={radius}
                onChange={(event) => setRadius(Number(event.target.value))}
                className="accent-biru-utama"
              />
              <span className="flex justify-between text-xs text-teks-redup">
                <span>100 m</span>
                <span>250 m</span>
                <span>500 m</span>
                <span>1 km</span>
              </span>
            </label>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card
            mobileVisible={mobileCard === 3}
            step={3}
            title="Target dan anggaran"
            hint="Angka ini dipakai untuk menghitung skor celah."
          >
            <Field label="Spesifikasi target">
              <input
                {...inputProps("targetSpec")}
                placeholder="Aspal hotmix, tebal 5 cm, lebar 4 meter"
              />
              <FieldError message={errors.targetSpec} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Volume target">
                <input
                  {...inputProps("targetVolume")}
                  inputMode="numeric"
                  value={money(form.targetVolume)}
                  placeholder="800"
                />
                <FieldError message={errors.targetVolume} />
              </Field>
              <Field label="Satuan">
                <input {...inputProps("unitLabel")} placeholder="meter" />
                <FieldError message={errors.unitLabel} />
              </Field>
              <Field label="Patokan biaya satuan (Rp)">
                <input
                  {...inputProps("unitCost")}
                  inputMode="numeric"
                  value={money(form.unitCost)}
                  placeholder="1.500.000"
                />
                <FieldError message={errors.unitCost} />
              </Field>
              <Field label="Pagu anggaran (Rp)">
                <input
                  {...inputProps("budget")}
                  inputMode="numeric"
                  value={money(form.budget)}
                  placeholder="1.200.000.000"
                />
                <FieldError message={errors.budget} />
              </Field>
            </div>
            {estimatedUnitCost !== null && (
              <div className="rounded-2xl border border-garis bg-latar px-4 py-3 text-sm tabular-nums text-teks">
                Estimasi biaya satuan:{" "}
                <strong className="font-bold text-biru-tua">
                  {formatRupiah(estimatedUnitCost)} / {form.unitLabel.trim() || "satuan"}
                </strong>
                {unitCostRatioPct !== null && (
                  <span
                    className={cn(
                      "ml-1.5 font-semibold",
                      unitCostRatioPct > 125 ? "text-bata" : "text-biru-utama",
                    )}
                  >
                    ({unitCostRatioPct}% dari patokan daerah)
                  </span>
                )}
              </div>
            )}
          </Card>

          <Card
            mobileVisible={mobileCard === 4}
            step={4}
            title="Jadwal dan pelaksana"
            hint="Tanggal selesai dipakai untuk menghitung keterlambatan."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Tanggal mulai">
                <input type="date" {...inputProps("startDate")} />
                <FieldError message={errors.startDate} />
              </Field>
              <Field label="Tanggal selesai">
                <input type="date" {...inputProps("endDate")} />
                <FieldError message={errors.endDate} />
              </Field>
            </div>
            <Field label="Pelaksana atau distributor">
              <input
                {...inputProps("contractor")}
                placeholder="CV Bina Marga Nusantara"
              />
              <FieldError message={errors.contractor} />
            </Field>
          </Card>

          <aside
            className={cn(
              "flex-col gap-3 rounded-tl-[80px] rounded-tr-[28px] rounded-b-[28px] border-[1.5px] border-garis bg-white p-6 lg:flex",
              mobileStep === 3 ? "flex" : "hidden",
            )}
          >
            <p className="text-xs font-bold tracking-[1.2px] text-teks-redup uppercase">
              Pratinjau
            </p>
            <p className="font-serif text-xl font-bold text-biru-tua">
              {form.title.trim() || "Judul program"}
            </p>
            <dl className="flex flex-col gap-2 text-sm">
              {[
                ["Jenis", programType === "aid" ? "Bantuan" : "Infrastruktur"],
                ["Wilayah", form.regionName.trim() || "-"],
                ["Pagu", budget ? formatRupiahShort(budget) : "-"],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex justify-between border-b border-garis pb-2"
                >
                  <dt className="text-teks-redup">{label}</dt>
                  <dd className="font-bold text-teks">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-col gap-2 rounded-2xl bg-biru-tua p-4 text-white">
              <p className="text-xs font-bold tracking-[1.2px] text-kunyit uppercase">
                Kelengkapan
              </p>
              <p className="font-serif text-3xl font-bold">{completeness}%</p>
              <div className="h-2 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-kunyit transition-[width] duration-500"
                  style={{ width: `${completeness}%` }}
                />
              </div>
              <p className="text-sm text-white/80">
                {completeness === 100
                  ? "Siap disimpan"
                  : "Lengkapi kolom yang wajib"}
              </p>
            </div>
          </aside>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:hidden">
        {mobileStep === 0 ? (
          <Button href="/opd" variant="outline">
            Batal
          </Button>
        ) : (
          <Button
            variant="outline"
            onClick={() => setMobileStep(mobileStep - 1)}
          >
            Kembali
          </Button>
        )}
        {mobileStep < MOBILE_STEPS.length - 1 ? (
          <Button onClick={goNext}>{MOBILE_STEPS[mobileStep].next}</Button>
        ) : (
          <Button type="submit" disabled={busy} className="gap-2">
            <Check size={16} weight="bold" aria-hidden="true" />
            {busy ? "Menyimpan..." : "Simpan program"}
          </Button>
        )}
      </div>

      <div className="hidden flex-col items-start justify-between gap-4 rounded-2xl border-[1.5px] border-garis bg-white p-4 sm:flex-row sm:items-center lg:flex">
        <p className="text-sm text-teks-redup">
          Periksa lagi sebelum menyimpan. Program langsung tampil di pantauan
          warga.
        </p>
        <div className="flex gap-3">
          <Button href="/opd" variant="outline">
            Batal
          </Button>
          <Button type="submit" disabled={busy} className="gap-2">
            <Check size={16} weight="bold" aria-hidden="true" />
            {busy ? "Menyimpan..." : "Simpan program"}
          </Button>
        </div>
      </div>
    </form>
  );
}
