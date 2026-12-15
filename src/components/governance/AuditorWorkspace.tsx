"use client";

import * as Tabs from "@radix-ui/react-tabs";
import Image from "next/image";
import { useMemo, useState } from "react";
import {
  ArrowsClockwise,
  CaretDown,
  CaretUp,
  ClipboardText,
  FileCsv,
  ListMagnifyingGlass,
  MagnifyingGlass,
  WarningCircle,
} from "@phosphor-icons/react";
import { AuditorDecisionForm } from "@/components/forms/AuditorDecisionForm";
import { CsvImportForm, type CsvImportSubmitResult } from "@/components/forms/CsvImportForm";
import { GovernanceSessionBar } from "@/components/governance/GovernanceSessionBar";
import {
  AuditorDecisionBadge,
  SeverityBadge,
  VerificationStatusBadge,
} from "@/components/governance/StatusBadge";
import { useGovernanceData } from "@/components/governance/useGovernanceData";
import { apiRequest } from "@/lib/api-client";
import type { CsvImportRowInput } from "@/lib/csv-import";
import { formatDateId, formatPercent, formatRupiah } from "@/lib/format";
import { GOVERNANCE_PREVIEW_PROGRAMS } from "@/lib/governance-preview";
import type {
  AuditorDecision,
  ProgramDetailDto,
  ProgramSummaryDto,
  ProgramType,
  VerificationStatus,
} from "@/types";

type AuditorTab = "queue" | "decisions" | "import";
type StatusFilter = "all" | VerificationStatus;
type TypeFilter = "all" | ProgramType;
type DecisionFilter = "all" | AuditorDecision;

const TAB_CLASS =
  "inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 data-[state=active]:border-teal-800 data-[state=active]:bg-teal-800 data-[state=active]:text-white";

export function AuditorWorkspace() {
  const {
    session,
    isLoadingSession,
    programs,
    clarifications,
    isLoadingData,
    loadError,
    isOfflinePreview,
    reloadWorkspace,
    handleSessionUpdated,
    enableOfflinePreview,
  } = useGovernanceData();

  const [activeTab, setActiveTab] = useState<AuditorTab>("queue");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [decisionFilter, setDecisionFilter] = useState<DecisionFilter>("all");

  const [expandedProgramId, setExpandedProgramId] = useState<string | null>(null);
  const [detailCache, setDetailCache] = useState<Record<string, ProgramDetailDto>>({});
  const [detailLoadingId, setDetailLoadingId] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

  const isAuditor = session?.role === "auditor";

  const priorityQueue = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return [...programs]
      .filter((program) => {
        if (statusFilter !== "all" && program.verificationStatus !== statusFilter) return false;
        if (typeFilter !== "all" && program.programType !== typeFilter) return false;
        if (!query) return true;
        return (
          program.code.toLowerCase().includes(query) ||
          program.title.toLowerCase().includes(query) ||
          program.regionName.toLowerCase().includes(query) ||
          program.agency.name.toLowerCase().includes(query) ||
          program.contractorOrDistributor.toLowerCase().includes(query)
        );
      })
      .sort((left, right) => right.realityGapScore - left.realityGapScore);
  }, [programs, searchQuery, statusFilter, typeFilter]);

  const filteredClarifications = useMemo(() => {
    if (decisionFilter === "all") return clarifications;
    return clarifications.filter((item) => item.auditorDecision === decisionFilter);
  }, [clarifications, decisionFilter]);

  const pendingDecisionCount = useMemo(
    () => clarifications.filter((item) => item.auditorDecision === "pending").length,
    [clarifications]
  );

  async function toggleInspectProgram(programId: string) {
    if (expandedProgramId === programId) {
      setExpandedProgramId(null);
      return;
    }

    setExpandedProgramId(programId);
    setDetailError(null);

    if (detailCache[programId]) return;

    if (isOfflinePreview) {
      const preview = GOVERNANCE_PREVIEW_PROGRAMS.find((item) => item.id === programId);
      if (preview) {
        setDetailCache((prev) => ({
          ...prev,
          [programId]: {
            ...preview,
            description: preview.targetSpec,
            officialUpdates: [],
            citizenVerifications: [],
            aidDistributions: [],
            gapAlerts: preview.alerts.map((alert, idx) => ({
              id: `${preview.id}-alert-${idx}`,
              ...alert,
              detectedAt: preview.startDate,
            })),
            clarifications: [],
          },
        }));
      }
      return;
    }

    setDetailLoadingId(programId);
    try {
      const res = await apiRequest<{ program: ProgramDetailDto }>(
        `/api/programs/${encodeURIComponent(programId)}`
      );
      setDetailCache((prev) => ({ ...prev, [programId]: res.program }));
    } catch (error) {
      setDetailError(
        error instanceof Error ? error.message : "Gagal memuat rincian pemeriksaan program."
      );
    } finally {
      setDetailLoadingId(null);
    }
  }

  async function handleImportRows(
    rows: CsvImportRowInput[]
  ): Promise<CsvImportSubmitResult> {
    const chunkSize = 100;
    let totalImported = 0;
    let totalUpdated = 0;

    for (let offset = 0; offset < rows.length; offset += chunkSize) {
      const chunk = rows.slice(offset, offset + chunkSize);
      const response = await apiRequest<{
        importedCount: number;
        updatedCount: number;
        programs: ProgramSummaryDto[];
      }>("/api/import", {
        method: "POST",
        body: JSON.stringify({ rows: chunk }),
      });
      totalImported += response.importedCount;
      totalUpdated += response.updatedCount;
    }

    setDetailCache({});
    await reloadWorkspace();

    return {
      importedCount: totalImported + totalUpdated,
      message: `${totalImported} program baru ditambahkan dan ${totalUpdated} program diperbarui, lalu langsung dipindai Reality Gap Engine.`,
    };
  }

  return (
    <div className="space-y-6">
      <GovernanceSessionBar
        session={session}
        isLoadingSession={isLoadingSession}
        recommendedRole="auditor"
        onSessionUpdated={(next) => void handleSessionUpdated(next)}
      />

      {isOfflinePreview ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <span>
            Mode Pratinjau Simulasi Offline aktif. Hubungkan database atau{" "}
            <code>DEV_API_PROXY_URL</code> untuk menyimpan keputusan audit dan impor CSV ke
            server.
          </span>
          <button
            type="button"
            onClick={() => void reloadWorkspace()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-950 hover:bg-amber-100"
          >
            <ArrowsClockwise size={14} weight="bold" aria-hidden="true" />
            <span>Hubungkan ke API</span>
          </button>
        </div>
      ) : null}

      {isLoadingData ? (
        <div
          role="status"
          className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600"
        >
          Memuat Audit Priority Queue dan antrean klarifikasi dari server...
        </div>
      ) : loadError ? (
        <section
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-900"
        >
          <div className="flex items-start gap-2.5">
            <WarningCircle size={20} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-semibold">Gagal memuat data Panel Auditor</h2>
              <p className="mt-1">{loadError}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void reloadWorkspace()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-rose-800 px-4 py-2 text-xs font-medium text-white hover:bg-rose-900"
                >
                  <ArrowsClockwise size={16} weight="bold" aria-hidden="true" />
                  <span>Coba Lagi</span>
                </button>
                <button
                  type="button"
                  onClick={enableOfflinePreview}
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-medium text-rose-900 hover:bg-rose-100"
                >
                  Muat Pratinjau Dataset Simulasi Offline
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <Tabs.Root
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as AuditorTab)}
          className="space-y-5"
        >
          <Tabs.List aria-label="Menu kerja Panel Auditor" className="flex flex-wrap gap-2">
            <Tabs.Trigger value="queue" className={TAB_CLASS}>
              <ListMagnifyingGlass size={16} weight="bold" aria-hidden="true" />
              <span>Audit Priority Queue ({priorityQueue.length})</span>
            </Tabs.Trigger>
            <Tabs.Trigger value="decisions" className={TAB_CLASS}>
              <ClipboardText size={16} weight="bold" aria-hidden="true" />
              <span>Keputusan Klarifikasi ({pendingDecisionCount} pending)</span>
            </Tabs.Trigger>
            <Tabs.Trigger value="import" className={TAB_CLASS}>
              <FileCsv size={16} weight="bold" aria-hidden="true" />
              <span>Impor CSV / JSON</span>
            </Tabs.Trigger>
          </Tabs.List>

          {!isAuditor && !isOfflinePreview ? (
            <p className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-700">
              Untuk menetapkan keputusan verifikasi audit atau mengimpor CSV ke server, klik tombol{" "}
              <strong>Auditor</strong> pada bar Mode Demo di atas.
            </p>
          ) : null}

          <Tabs.Content value="queue">
            <section
              aria-labelledby="priority-queue-heading"
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 id="priority-queue-heading" className="text-lg font-semibold text-slate-900">
                    Audit Priority Queue
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Diurutkan otomatis dari Reality Gap Score tertinggi agar lokasi paling
                    mendesak langsung diperiksa terlebih dahulu.
                  </p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <label htmlFor="auditor-search" className="sr-only">
                    Cari program, kode, instansi, atau wilayah
                  </label>
                  <div className="relative">
                    <MagnifyingGlass
                      size={16}
                      weight="bold"
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="auditor-search"
                      type="search"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Cari kode, program, OPD, atau wilayah..."
                      className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="auditor-status-filter" className="sr-only">
                    Filter status Reality Gap
                  </label>
                  <select
                    id="auditor-status-filter"
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    <option value="all">Semua Status Risiko</option>
                    <option value="anomaly">Anomali Wujud (65-100)</option>
                    <option value="needs_review">Perlu Cek Lapangan (30-64)</option>
                    <option value="verified">Terbukti Nyata (0-29)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="auditor-type-filter" className="sr-only">
                    Filter pilar program
                  </label>
                  <select
                    id="auditor-type-filter"
                    value={typeFilter}
                    onChange={(event) => setTypeFilter(event.target.value as TypeFilter)}
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    <option value="all">Semua Pilar Program</option>
                    <option value="infrastructure">Infrastruktur Nyata</option>
                    <option value="aid">Bantuan Nyata</option>
                  </select>
                </div>
              </div>

              {priorityQueue.length === 0 ? (
                <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600">
                  Tidak ada program yang cocok dengan filter pencarian saat ini. Kosongkan kata
                  kunci atau pilih opsi <strong>Semua Status Risiko</strong>.
                </div>
              ) : (
                <ol className="mt-5 space-y-4">
                  {priorityQueue.map((program, index) => {
                    const isExpanded = expandedProgramId === program.id;
                    const detail = detailCache[program.id];

                    return (
                      <li
                        key={program.id}
                        className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
                              <span className="rounded bg-slate-200 px-2 py-0.5 text-slate-800 tabular-nums">
                                Prioritas #{index + 1}
                              </span>
                              <span className="tabular-nums">{program.code}</span>
                              <span>•</span>
                              <span>{program.agency.name}</span>
                            </div>
                            <h3 className="mt-1.5 text-base font-semibold text-slate-900">
                              {program.title}
                            </h3>
                            <p className="mt-1 text-sm text-slate-700 tabular-nums">
                              Pagu {formatRupiah(program.budgetAllocated)} • Dana cair{" "}
                              {formatPercent(program.disbursementPct)} • Progres resmi{" "}
                              {formatPercent(program.officialProgressPct, 0)} •{" "}
                              {program.alertCount} aturan terpicu
                            </p>
                          </div>

                          <div className="flex flex-col items-end gap-2">
                            <VerificationStatusBadge
                              status={program.verificationStatus}
                              score={program.realityGapScore}
                            />
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              onClick={() => void toggleInspectProgram(program.id)}
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100"
                            >
                              <span>
                                {isExpanded ? "Tutup Rincian" : "Inspeksi Aturan & Bukti"}
                              </span>
                              {isExpanded ? (
                                <CaretUp size={14} weight="bold" aria-hidden="true" />
                              ) : (
                                <CaretDown size={14} weight="bold" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </div>

                        {isExpanded ? (
                          <div className="mt-4 space-y-3 border-t border-slate-200 pt-4">
                            {detailLoadingId === program.id ? (
                              <p className="text-xs text-slate-600">
                                Memuat jejak bukti dan daftar aturan terpicu...
                              </p>
                            ) : detailError && !detail ? (
                              <p role="alert" className="text-xs text-rose-800">
                                {detailError}
                              </p>
                            ) : detail ? (
                              <>
                                <div className="grid gap-3 text-xs sm:grid-cols-3">
                                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                                    <p className="text-slate-500">Biaya Satuan vs Patokan</p>
                                    <p className="mt-1 font-semibold text-slate-900 tabular-nums">
                                      {formatRupiah(detail.actualUnitCost)}/{detail.unitLabel}
                                    </p>
                                    <p className="text-slate-600 tabular-nums">
                                      Acuan: {formatRupiah(detail.unitCostBenchmark)}/
                                      {detail.unitLabel}
                                    </p>
                                  </div>
                                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                                    <p className="text-slate-500">Dokumentasi Resmi & Warga</p>
                                    <p className="mt-1 font-semibold text-slate-900 tabular-nums">
                                      {detail.officialUpdates.length} update OPD •{" "}
                                      {detail.citizenVerifications.length} laporan warga
                                    </p>
                                    <p className="text-slate-600">
                                      Pelaksana: {detail.contractorOrDistributor}
                                    </p>
                                  </div>
                                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                                    <p className="text-slate-500">Jadwal Kontrak</p>
                                    <p className="mt-1 font-semibold text-slate-900 tabular-nums">
                                      {formatDateId(detail.startDate)} -{" "}
                                      {formatDateId(detail.endDate)}
                                    </p>
                                    <p className="text-slate-600">Wilayah: {detail.regionName}</p>
                                  </div>
                                </div>

                                {detail.gapAlerts.length > 0 ? (
                                  <ul className="space-y-2">
                                    {detail.gapAlerts.map((alert) => (
                                      <li
                                        key={alert.id}
                                        className="flex flex-wrap items-start gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
                                      >
                                        <SeverityBadge severity={alert.severity} />
                                        <span className="font-semibold text-slate-900">
                                          {alert.ruleCode}
                                        </span>
                                        <span>
                                          (+{alert.scoreWeight} poin): {alert.explanation}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="text-xs text-slate-600">
                                    Tidak ada aturan anomali yang terpicu pada program ini.
                                  </p>
                                )}

                                {detail.clarifications.length > 0 ? (
                                  <div className="space-y-2">
                                    <p className="text-xs font-semibold text-slate-800">
                                      Klarifikasi OPD Terkait ({detail.clarifications.length}):
                                    </p>
                                    {detail.clarifications.map((clarif) => (
                                      <div
                                        key={clarif.id}
                                        className="rounded-lg border border-slate-200 bg-white p-3 text-xs"
                                      >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <span className="font-medium text-slate-800">
                                            {clarif.submittedByName} •{" "}
                                            {formatDateId(clarif.createdAt)}
                                          </span>
                                          <AuditorDecisionBadge decision={clarif.auditorDecision} />
                                        </div>
                                        <p className="mt-1.5 text-slate-700">
                                          {clarif.responseNote}
                                        </p>
                                        {isAuditor && !isOfflinePreview ? (
                                          <AuditorDecisionForm
                                            clarificationId={clarif.id}
                                            initialDecision={clarif.auditorDecision}
                                            initialNote={clarif.auditorNote}
                                            onSuccess={() => {
                                              setDetailCache((prev) => {
                                                const next = { ...prev };
                                                delete next[program.id];
                                                return next;
                                              });
                                              void reloadWorkspace();
                                            }}
                                          />
                                        ) : null}
                                      </div>
                                    ))}
                                  </div>
                                ) : null}
                              </>
                            ) : null}
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          </Tabs.Content>

          <Tabs.Content value="decisions">
            <section
              aria-labelledby="auditor-decisions-heading"
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2
                    id="auditor-decisions-heading"
                    className="text-lg font-semibold text-slate-900"
                  >
                    Antrean Keputusan Klarifikasi OPD
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Tetapkan status resmi hasil penelaahan klarifikasi instansi (*Terverifikasi
                    Wajar*, *Instruksi Perbaikan*, atau *Rekomendasi Audit Lanjutan*).
                  </p>
                </div>

                <div>
                  <label htmlFor="decision-filter" className="sr-only">
                    Filter keputusan klarifikasi
                  </label>
                  <select
                    id="decision-filter"
                    value={decisionFilter}
                    onChange={(event) => setDecisionFilter(event.target.value as DecisionFilter)}
                    className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    <option value="all">Semua Keputusan</option>
                    <option value="pending">Menunggu Review</option>
                    <option value="revision_required">Instruksi Perbaikan</option>
                    <option value="escalated">Rekomendasi Audit Lanjutan</option>
                    <option value="accepted">Terverifikasi Wajar</option>
                  </select>
                </div>
              </div>

              {!isAuditor && !isOfflinePreview ? (
                <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600">
                  Antrean klarifikasi lintas instansi hanya dapat dikelola oleh peran{" "}
                  <strong>Auditor Inspektorat</strong>. Klik tombol <strong>Auditor</strong> pada
                  bar Mode Demo di atas untuk menguji penetapan keputusan.
                </div>
              ) : filteredClarifications.length === 0 ? (
                <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600">
                  Belum ada klarifikasi pada filter status keputusan ini.
                </div>
              ) : (
                <ul className="mt-5 space-y-4">
                  {filteredClarifications.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold text-slate-600 tabular-nums">
                            {item.program.code} • {item.agency.name} • {formatDateId(item.createdAt)}
                          </p>
                          <h3 className="mt-1 text-base font-semibold text-slate-900">
                            {item.program.title}
                          </h3>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <VerificationStatusBadge
                            status={item.program.verificationStatus}
                            score={item.program.realityGapScore}
                          />
                          <AuditorDecisionBadge decision={item.auditorDecision} />
                        </div>
                      </div>

                      <p className="mt-3 text-sm text-slate-700">{item.responseNote}</p>

                      {item.evidencePhotoUrl ? (
                        <div className="mt-3">
                          <Image
                            src={item.evidencePhotoUrl}
                            alt={`Bukti klarifikasi ${item.program.code}`}
                            width={160}
                            height={112}
                            unoptimized
                            className="h-28 w-40 rounded border border-slate-200 bg-white object-cover"
                          />
                        </div>
                      ) : null}

                      <AuditorDecisionForm
                        clarificationId={item.id}
                        initialDecision={item.auditorDecision}
                        initialNote={item.auditorNote}
                        disabled={!isAuditor || isOfflinePreview}
                        onSuccess={() => void reloadWorkspace()}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </Tabs.Content>

          <Tabs.Content value="import">
            <CsvImportForm
              onImportValidRows={isAuditor && !isOfflinePreview ? handleImportRows : undefined}
            />
          </Tabs.Content>
        </Tabs.Root>
      )}
    </div>
  );
}
