"use client";

import { useState, type FormEvent } from "react";
import { Plus, WarningCircle } from "@phosphor-icons/react";
import { apiRequest } from "@/lib/api-client";
import { formatRupiah } from "@/lib/format";
import { createProgramSchema } from "@/lib/validators";
import type { AgencyDto, ProgramDetailDto, ProgramType } from "@/types";

interface ProgramFormProps {
  agencies: AgencyDto[];
  lockedAgencyId?: string | null;
  onSuccess: (created: ProgramDetailDto) => void;
}

const DEFAULT_START_DATE = "2026-10-01";
const DEFAULT_END_DATE = "2026-12-30";

export function ProgramForm({
  agencies,
  lockedAgencyId,
  onSuccess,
}: ProgramFormProps) {
  const initialAgencyId = lockedAgencyId ?? agencies[0]?.id ?? "";

  const [code, setCode] = useState<string>("");
  const [agencyId, setAgencyId] = useState<string>(initialAgencyId);
  const [programType, setProgramType] = useState<ProgramType>("infrastructure");
  const [category, setCategory] = useState<string>("Jalan & Jembatan");
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [targetSpec, setTargetSpec] = useState<string>("");
  const [targetVolume, setTargetVolume] = useState<string>("500");
  const [unitLabel, setUnitLabel] = useState<string>("meter");
  const [unitCostBenchmark, setUnitCostBenchmark] = useState<string>("900000");
  const [budgetAllocated, setBudgetAllocated] = useState<string>("450000000");
  const [budgetDisbursed, setBudgetDisbursed] = useState<string>("180000000");
  const [officialProgressPct, setOfficialProgressPct] = useState<string>("35");
  const [contractorOrDistributor, setContractorOrDistributor] = useState<string>("");
  const [regionName, setRegionName] = useState<string>("");
  const [latitude, setLatitude] = useState<string>("-7.0525");
  const [longitude, setLongitude] = useState<string>("110.4352");
  const [radiusMeters, setRadiusMeters] = useState<string>("250");
  const [startDate, setStartDate] = useState<string>(DEFAULT_START_DATE);
  const [endDate, setEndDate] = useState<string>(DEFAULT_END_DATE);

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const parsedVolume = Number(targetVolume);
  const parsedAllocated = Number(budgetAllocated);
  const parsedBenchmark = Number(unitCostBenchmark);
  const computedUnitCost =
    Number.isFinite(parsedVolume) && parsedVolume > 0 && Number.isFinite(parsedAllocated)
      ? parsedAllocated / parsedVolume
      : null;

  function handleProgramTypeChange(nextType: ProgramType) {
    setProgramType(nextType);
    if (nextType === "aid") {
      setCategory("Bantuan Pangan & Pertanian");
      setUnitLabel("paket");
      setUnitCostBenchmark("350000");
    } else {
      setCategory("Jalan & Jembatan");
      setUnitLabel("meter");
      setUnitCostBenchmark("900000");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const effectiveAgencyId = lockedAgencyId ?? agencyId;
    const parsed = createProgramSchema.safeParse({
      code,
      agencyId: effectiveAgencyId,
      title,
      programType,
      category,
      description,
      targetSpec,
      targetVolume: Number(targetVolume),
      unitLabel,
      unitCostBenchmark: Number(unitCostBenchmark),
      budgetAllocated: Number(budgetAllocated),
      budgetDisbursed: Number(budgetDisbursed),
      officialProgressPct: Number(officialProgressPct),
      contractorOrDistributor,
      regionName,
      latitude: Number(latitude),
      longitude: Number(longitude),
      radiusMeters: Number(radiusMeters),
      startDate,
      endDate,
      isSimulated: true,
    });

    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path.join(".") || "input";
      setErrorMessage(`${field}: ${issue?.message ?? "Periksa kembali isian formulir."}`);
      return;
    }

    if (parsed.data.budgetDisbursed > parsed.data.budgetAllocated) {
      setErrorMessage("Dana cair tidak boleh melebihi pagu anggaran.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await apiRequest<{ program: ProgramDetailDto }>("/api/programs", {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      setSuccessMessage(
        `Program ${response.program.code} berhasil ditambahkan (Skor Reality Gap awal: ${response.program.realityGapScore}/100).`
      );
      setCode("");
      setTitle("");
      setDescription("");
      setTargetSpec("");
      onSuccess(response.program);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Gagal menyimpan program baru ke server."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="create-program-heading"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <h2 id="create-program-heading" className="text-lg font-semibold text-slate-900">
        Tambah Program Anggaran Baru
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Daftarkan program infrastruktur atau bantuan fisik baru lengkap dengan patokan biaya satuan
        dan titik koordinat verifikasi lapangan.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="prog-code" className="block text-sm font-medium text-slate-800">
            Kode Program
          </label>
          <input
            id="prog-code"
            type="text"
            required
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="Contoh: INF-2026-205"
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="prog-type" className="block text-sm font-medium text-slate-800">
            Pilar Program
          </label>
          <select
            id="prog-type"
            value={programType}
            onChange={(event) => handleProgramTypeChange(event.target.value as ProgramType)}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="infrastructure">Infrastruktur Nyata</option>
            <option value="aid">Bantuan Nyata</option>
          </select>
        </div>

        <div>
          <label htmlFor="prog-agency" className="block text-sm font-medium text-slate-800">
            Instansi / OPD Penanggung Jawab
          </label>
          <select
            id="prog-agency"
            value={lockedAgencyId ?? agencyId}
            disabled={Boolean(lockedAgencyId) || agencies.length === 0}
            onChange={(event) => setAgencyId(event.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100"
          >
            {agencies.length === 0 ? (
              <option value="">Daftar instansi belum dimuat</option>
            ) : (
              agencies.map((agency) => (
                <option key={agency.id} value={agency.id}>
                  {agency.name}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="prog-title" className="block text-sm font-medium text-slate-800">
            Nama Program / Paket Pekerjaan
          </label>
          <input
            id="prog-title"
            type="text"
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Contoh: Perbaikan Saluran Irigasi Desa Mekar Jaya [Simulasi]"
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div>
          <label htmlFor="prog-category" className="block text-sm font-medium text-slate-800">
            Kategori
          </label>
          <input
            id="prog-category"
            type="text"
            required
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            placeholder="Contoh: Irigasi & Drainase"
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-3">
          <label htmlFor="prog-desc" className="block text-sm font-medium text-slate-800">
            Deskripsi Ringkas
          </label>
          <textarea
            id="prog-desc"
            required
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Jelaskan lingkup pekerjaan fisik atau paket bantuan yang diberikan kepada masyarakat."
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="prog-spec" className="block text-sm font-medium text-slate-800">
            Spesifikasi Target Fisik
          </label>
          <input
            id="prog-spec"
            type="text"
            required
            value={targetSpec}
            onChange={(event) => setTargetSpec(event.target.value)}
            placeholder="Contoh: Beton pracetak U-Ditch lebar 60 cm sepanjang 500 meter"
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div>
          <label htmlFor="prog-contractor" className="block text-sm font-medium text-slate-800">
            Kontraktor / Penyalur
          </label>
          <input
            id="prog-contractor"
            type="text"
            required
            value={contractorOrDistributor}
            onChange={(event) => setContractorOrDistributor(event.target.value)}
            placeholder="Contoh: CV Bangun Mandiri [Simulasi]"
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div>
          <label htmlFor="prog-volume" className="block text-sm font-medium text-slate-800">
            Volume Target
          </label>
          <input
            id="prog-volume"
            type="number"
            required
            min={1}
            step="any"
            value={targetVolume}
            onChange={(event) => setTargetVolume(event.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="prog-unit" className="block text-sm font-medium text-slate-800">
            Satuan
          </label>
          <input
            id="prog-unit"
            type="text"
            required
            value={unitLabel}
            onChange={(event) => setUnitLabel(event.target.value)}
            placeholder="meter / paket / ruang"
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div>
          <label htmlFor="prog-benchmark" className="block text-sm font-medium text-slate-800">
            Patokan Biaya Wajar / Satuan (Rp)
          </label>
          <input
            id="prog-benchmark"
            type="number"
            required
            min={1}
            value={unitCostBenchmark}
            onChange={(event) => setUnitCostBenchmark(event.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="prog-allocated" className="block text-sm font-medium text-slate-800">
            Nilai Pagu Anggaran (Rp)
          </label>
          <input
            id="prog-allocated"
            type="number"
            required
            min={1}
            value={budgetAllocated}
            onChange={(event) => setBudgetAllocated(event.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="prog-disbursed" className="block text-sm font-medium text-slate-800">
            Dana Sudah Cair (Rp)
          </label>
          <input
            id="prog-disbursed"
            type="number"
            required
            min={0}
            value={budgetDisbursed}
            onChange={(event) => setBudgetDisbursed(event.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="prog-progress" className="block text-sm font-medium text-slate-800">
            Progres Fisik Awal (%)
          </label>
          <input
            id="prog-progress"
            type="number"
            required
            min={0}
            max={100}
            value={officialProgressPct}
            onChange={(event) => setOfficialProgressPct(event.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="prog-region" className="block text-sm font-medium text-slate-800">
            Lokasi Wilayah / Desa
          </label>
          <input
            id="prog-region"
            type="text"
            required
            value={regionName}
            onChange={(event) => setRegionName(event.target.value)}
            placeholder="Contoh: Desa Mekar Jaya"
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div>
          <label htmlFor="prog-lat" className="block text-sm font-medium text-slate-800">
            Latitude Titik Proyek
          </label>
          <input
            id="prog-lat"
            type="number"
            step="any"
            required
            value={latitude}
            onChange={(event) => setLatitude(event.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="prog-lng" className="block text-sm font-medium text-slate-800">
            Longitude Titik Proyek
          </label>
          <input
            id="prog-lng"
            type="number"
            step="any"
            required
            value={longitude}
            onChange={(event) => setLongitude(event.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="prog-radius" className="block text-sm font-medium text-slate-800">
            Radius Verifikasi Warga (meter)
          </label>
          <input
            id="prog-radius"
            type="number"
            required
            min={50}
            max={5000}
            value={radiusMeters}
            onChange={(event) => setRadiusMeters(event.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="prog-start" className="block text-sm font-medium text-slate-800">
            Tanggal Mulai
          </label>
          <input
            id="prog-start"
            type="date"
            required
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums"
          />
        </div>

        <div>
          <label htmlFor="prog-end" className="block text-sm font-medium text-slate-800">
            Target Selesai
          </label>
          <input
            id="prog-end"
            type="date"
            required
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums"
          />
        </div>

        {computedUnitCost !== null ? (
          <div className="sm:col-span-2 lg:col-span-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
            Estimasi biaya satuan:{" "}
            <strong className="text-slate-900 tabular-nums">
              {formatRupiah(computedUnitCost)}/{unitLabel || "satuan"}
            </strong>{" "}
            {Number.isFinite(parsedBenchmark) && parsedBenchmark > 0 ? (
              <span>
                (patokan wajar: {formatRupiah(parsedBenchmark)}/{unitLabel || "satuan"} —{" "}
                <strong className="tabular-nums">
                  {Math.round((computedUnitCost / parsedBenchmark) * 100)}%
                </strong>
                )
              </span>
            ) : null}
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="sm:col-span-2 lg:col-span-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
          >
            <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        {successMessage ? (
          <div
            role="status"
            className="sm:col-span-2 lg:col-span-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          >
            {successMessage}
          </div>
        ) : null}

        <div className="sm:col-span-2 lg:col-span-3">
          <button
            type="submit"
            disabled={isSubmitting || agencies.length === 0}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-900 disabled:opacity-60"
          >
            <Plus size={18} weight="bold" aria-hidden="true" />
            <span>{isSubmitting ? "Menyimpan Program..." : "Simpan Program Baru"}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
