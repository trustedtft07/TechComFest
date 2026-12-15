"use client";

import * as Tabs from "@radix-ui/react-tabs";
import Image from "next/image";
import { useMemo, useState } from "react";
import {
  ArrowsClockwise,
  ClipboardText,
  Plus,
  QrCode,
  UploadSimple,
  WarningCircle,
} from "@phosphor-icons/react";
import { ClarificationForm } from "@/components/forms/ClarificationForm";
import { ProgramForm } from "@/components/forms/ProgramForm";
import { ProgressUpdateForm } from "@/components/forms/ProgressUpdateForm";
import { QrBatchGenerator } from "@/components/forms/QrBatchGenerator";
import { GovernanceSessionBar } from "@/components/governance/GovernanceSessionBar";
import {
  AuditorDecisionBadge,
  VerificationStatusBadge,
} from "@/components/governance/StatusBadge";
import { useGovernanceData } from "@/components/governance/useGovernanceData";
import { apiRequest } from "@/lib/api-client";
import { formatDateId, formatPercent, formatRupiah } from "@/lib/format";
import type { AidBatchPayload, AidDistributionSeedItem } from "@/lib/qr-batch";
import type { VerificationStatus } from "@/types";

type OpdTab = "programs" | "progress" | "qr" | "clarifications" | "create";
type StatusFilter = "all" | VerificationStatus;

const TAB_CLASS =
  "inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 data-[state=active]:border-teal-800 data-[state=active]:bg-teal-800 data-[state=active]:text-white";

export function OpdWorkspace() {
  const {
    session,
    isLoadingSession,
    programs,
    agencies,
    clarifications,
    isLoadingData,
    loadError,
    isOfflinePreview,
    reloadWorkspace,
    handleSessionUpdated,
    enableOfflinePreview,
  } = useGovernanceData({ includeAgencies: true });

  const [activeTab, setActiveTab] = useState<OpdTab>("programs");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selectedProgramId, setSelectedProgramId] = useState<string>("");

  const agencyPrograms = useMemo(() => {
    if (session?.role === "agency_admin" && session.agencyId) {
      return programs.filter((program) => program.agency.id === session.agencyId);
    }
    return programs;
  }, [programs, session]);

  const filteredPrograms = useMemo(() => {
    if (statusFilter === "all") return agencyPrograms;
    return agencyPrograms.filter((program) => program.verificationStatus === statusFilter);
  }, [agencyPrograms, statusFilter]);

  const aidPrograms = useMemo(
    () =>
      agencyPrograms
        .filter((program) => program.programType === "aid")
        .map((program) => ({
          id: program.id,
          code: program.code,
          title: program.title,
          targetSpec: program.targetSpec,
          regionName: program.regionName,
        })),
    [agencyPrograms]
  );

  const attentionCount = useMemo(
    () =>
      agencyPrograms.filter((program) => program.verificationStatus !== "verified").length,
    [agencyPrograms]
  );

  const canMutateOpd =
    session?.role === "agency_admin" || session?.role === "auditor";

  async function handleCreateAidBatch(
    payload: AidBatchPayload
  ): Promise<AidDistributionSeedItem[]> {
    const response = await apiRequest<{ distributions: AidDistributionSeedItem[] }>(
      "/api/aid/batch",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
    void reloadWorkspace();
    return response.distributions;
  }

  function jumpToProgramAction(tab: OpdTab, programId: string) {
    setSelectedProgramId(programId);
    setActiveTab(tab);
  }

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <GovernanceSessionBar
          session={session}
          isLoadingSession={isLoadingSession}
          recommendedRole="agency_admin"
          onSessionUpdated={(next) => void handleSessionUpdated(next)}
        />
      </div>

      {isOfflinePreview ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 print:hidden"
        >
          <span>
            Mode Pratinjau Simulasi Offline aktif (data lokal Hari 2). Hubungkan database atau{" "}
            <code>DEV_API_PROXY_URL</code> untuk menyimpan perubahan ke server.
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
          Memuat daftar program instansi dan antrean klarifikasi dari server...
        </div>
      ) : loadError ? (
        <section
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-900"
        >
          <div className="flex items-start gap-2.5">
            <WarningCircle size={20} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-semibold">Gagal memuat data Panel OPD</h2>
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
          onValueChange={(value) => setActiveTab(value as OpdTab)}
          className="space-y-5"
        >
          <Tabs.List
            aria-label="Menu kerja Panel OPD"
            className="flex flex-wrap gap-2 print:hidden"
          >
            <Tabs.Trigger value="programs" className={TAB_CLASS}>
              <span>Daftar Program ({agencyPrograms.length})</span>
            </Tabs.Trigger>
            <Tabs.Trigger value="progress" className={TAB_CLASS}>
              <UploadSimple size={16} weight="bold" aria-hidden="true" />
              <span>Progres 0%-100%</span>
            </Tabs.Trigger>
            <Tabs.Trigger value="qr" className={TAB_CLASS}>
              <QrCode size={16} weight="bold" aria-hidden="true" />
              <span>Batch QR Bantuan</span>
            </Tabs.Trigger>
            <Tabs.Trigger value="clarifications" className={TAB_CLASS}>
              <ClipboardText size={16} weight="bold" aria-hidden="true" />
              <span>Klarifikasi ({attentionCount})</span>
            </Tabs.Trigger>
            <Tabs.Trigger value="create" className={TAB_CLASS}>
              <Plus size={16} weight="bold" aria-hidden="true" />
              <span>Tambah Program</span>
            </Tabs.Trigger>
          </Tabs.List>

          {!canMutateOpd && !isOfflinePreview ? (
            <p className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-700 print:hidden">
              Saat ini kamu dalam mode lihat publik. Klik tombol <strong>Admin OPD</strong> pada bar
              Mode Demo di atas untuk mengaktifkan tambah program, unggah progres, cetak QR server,
              dan pengiriman klarifikasi.
            </p>
          ) : null}

          <Tabs.Content value="programs" className="space-y-4">
            <section
              aria-labelledby="opd-programs-heading"
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 id="opd-programs-heading" className="text-lg font-semibold text-slate-900">
                    Daftar Program Instansi
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    <span className="font-semibold text-rose-800 tabular-nums">
                      {attentionCount}
                    </span>{" "}
                    program berstatus perlu cek lapangan atau anomali wajib klarifikasi.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2" role="group" aria-label="Filter status program">
                  {(
                    [
                      { key: "all", label: "Semua" },
                      { key: "anomaly", label: "Anomali" },
                      { key: "needs_review", label: "Perlu Cek" },
                      { key: "verified", label: "Terbukti Nyata" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setStatusFilter(item.key)}
                      className={`min-h-[44px] rounded-lg px-3 py-1.5 text-xs font-medium ${
                        statusFilter === item.key
                          ? "bg-slate-900 text-white"
                          : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredPrograms.length === 0 ? (
                <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600">
                  Tidak ada program pada filter ini. Ubah filter status atau klik tab{" "}
                  <strong>Tambah Program</strong> untuk mendaftarkan paket kegiatan baru.
                </div>
              ) : (
                <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
                  <table className="min-w-full border-collapse text-left text-sm">
                    <thead className="bg-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-700">
                      <tr>
                        <th className="px-3.5 py-3">Program</th>
                        <th className="px-3.5 py-3">Pagu & Cair</th>
                        <th className="px-3.5 py-3">Fisik</th>
                        <th className="px-3.5 py-3">Status Reality Gap</th>
                        <th className="px-3.5 py-3">Aksi Cepat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {filteredPrograms.map((program) => (
                        <tr key={program.id} className="align-top">
                          <td className="px-3.5 py-3">
                            <p className="text-xs font-semibold text-slate-600 tabular-nums">
                              {program.code} •{" "}
                              {program.programType === "aid" ? "Bantuan" : "Infrastruktur"}
                            </p>
                            <p className="mt-0.5 font-medium text-slate-900">{program.title}</p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {program.agency.name} • {program.regionName}
                            </p>
                          </td>
                          <td className="px-3.5 py-3 text-slate-800 tabular-nums">
                            <p className="font-medium">{formatRupiah(program.budgetAllocated)}</p>
                            <p className="text-xs text-slate-600">
                              Cair {formatPercent(program.disbursementPct)}
                            </p>
                          </td>
                          <td className="px-3.5 py-3 font-medium text-slate-800 tabular-nums">
                            {formatPercent(program.officialProgressPct, 0)}
                          </td>
                          <td className="px-3.5 py-3">
                            <VerificationStatusBadge
                              status={program.verificationStatus}
                              score={program.realityGapScore}
                            />
                            <p className="mt-1 text-xs text-slate-500 tabular-nums">
                              {program.alertCount} peringatan • {program.citizenReportCount} laporan
                              warga
                            </p>
                          </td>
                          <td className="px-3.5 py-3">
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => jumpToProgramAction("progress", program.id)}
                                className="min-h-[36px] rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50"
                              >
                                Progres
                              </button>
                              <button
                                type="button"
                                onClick={() => jumpToProgramAction("clarifications", program.id)}
                                className="min-h-[36px] rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50"
                              >
                                Klarifikasi
                              </button>
                              {program.programType === "aid" ? (
                                <button
                                  type="button"
                                  onClick={() => jumpToProgramAction("qr", program.id)}
                                  className="min-h-[36px] rounded-md border border-teal-700 bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-900 hover:bg-teal-100"
                                >
                                  Buat QR
                                </button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </Tabs.Content>

          <Tabs.Content value="progress">
            <ProgressUpdateForm
              key={selectedProgramId || "default-progress"}
              programs={agencyPrograms}
              defaultProgramId={selectedProgramId || undefined}
              onSuccess={() => void reloadWorkspace()}
            />
          </Tabs.Content>

          <Tabs.Content value="qr">
            <QrBatchGenerator
              key={selectedProgramId || "default-qr"}
              programs={aidPrograms}
              defaultProgramId={selectedProgramId || undefined}
              onCreateBatch={isOfflinePreview ? undefined : handleCreateAidBatch}
            />
          </Tabs.Content>

          <Tabs.Content value="clarifications" className="space-y-6">
            <ClarificationForm
              key={selectedProgramId || "default-clarif"}
              programs={agencyPrograms}
              defaultProgramId={selectedProgramId || undefined}
              onSuccess={() => void reloadWorkspace()}
            />

            <section
              aria-labelledby="clarif-history-heading"
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <h2 id="clarif-history-heading" className="text-lg font-semibold text-slate-900">
                Riwayat Klarifikasi & Status Verifikasi Auditor
              </h2>
              {clarifications.length === 0 ? (
                <p className="mt-2 text-sm text-slate-600">
                  {canMutateOpd
                    ? "Belum ada klarifikasi resmi yang diajukan untuk instansi ini."
                    : "Masuk sebagai Admin OPD atau Auditor untuk melihat daftar riwayat klarifikasi instansi."}
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {clarifications.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-slate-600 tabular-nums">
                            {item.program.code} • {formatDateId(item.createdAt)}
                          </p>
                          <p className="font-medium text-slate-900">{item.program.title}</p>
                        </div>
                        <AuditorDecisionBadge decision={item.auditorDecision} />
                      </div>
                      <p className="mt-2 text-slate-700">{item.responseNote}</p>
                      {item.evidencePhotoUrl ? (
                        <div className="mt-3">
                          <Image
                            src={item.evidencePhotoUrl}
                            alt={`Bukti perbaikan ${item.program.code}`}
                            width={140}
                            height={96}
                            unoptimized
                            className="h-24 w-36 rounded border border-slate-200 bg-white object-cover"
                          />
                        </div>
                      ) : null}
                      {item.auditorNote ? (
                        <p className="mt-2 border-t border-slate-200 pt-2 text-xs text-slate-600">
                          <strong>Catatan Auditor ({item.reviewedByName ?? "Auditor"}):</strong>{" "}
                          {item.auditorNote}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </Tabs.Content>

          <Tabs.Content value="create">
            <ProgramForm
              agencies={agencies}
              lockedAgencyId={session?.role === "agency_admin" ? session.agencyId : null}
              onSuccess={() => {
                void reloadWorkspace();
              }}
            />
          </Tabs.Content>
        </Tabs.Root>
      )}
    </div>
  );
}
