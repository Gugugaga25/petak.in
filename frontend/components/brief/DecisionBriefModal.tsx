'use client';

import React, { useMemo, useState } from 'react';
import { pdf } from '@react-pdf/renderer';
import {
  AlertTriangle,
  Camera,
  Check,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import DecisionBriefDocument from '@/components/brief/DecisionBriefDocument';
import {
  BRIEF_CROP_LABELS,
  buildDecisionBriefMarkdown,
  buildOrderedZoneRows,
  computeBriefMetrics,
  type DecisionBriefOptions,
  type DecisionBriefPayload,
} from '@/types/brief';
import {
  CROP_COLORS,
  type FarmRecord,
  type SceneState,
} from '@/types/scene';
import type { WhatIfChatEntry } from '@/store/useFarmStore';

interface DecisionBriefModalProps {
  isOpen: boolean;
  farm: FarmRecord;
  scene: SceneState | null;
  whatIfHistory: WhatIfChatEntry[];
  snapshotDataUrl: string | null;
  activeLayerLabel: string;
  isAnalyzing: boolean;
  onClose: () => void;
  onRefreshSnapshot: () => void;
  onRunAnalyze: () => Promise<SceneState | null>;
}

function getRiskBadgeClass(score: number | null | undefined): string {
  if (score === null || score === undefined) {
    return 'border-[#DCE2D7] bg-[#F4F6EF] text-[#5F6859]';
  }
  if (score >= 70) {
    return 'border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]';
  }
  if (score >= 45) {
    return 'border-[#FCD34D] bg-[#FFFBEB] text-[#B45309]';
  }
  return 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]';
}

function formatRiskBadge(score: number | null | undefined): string {
  if (score === null || score === undefined) return 'Belum dianalisis';
  if (score >= 70) return 'Risiko ' + score + ' · High';
  if (score >= 45) return 'Risiko ' + score + ' · Medium';
  return 'Risiko ' + score + ' · Low';
}

function slugifyFilename(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'petakin-lahan'
  );
}

export default function DecisionBriefModal({
  isOpen,
  farm,
  scene,
  whatIfHistory,
  snapshotDataUrl,
  activeLayerLabel,
  isAnalyzing,
  onClose,
  onRefreshSnapshot,
  onRunAnalyze,
}: DecisionBriefModalProps) {
  const [options, setOptions] = useState<DecisionBriefOptions>({
    documentTitle: 'Decision Brief — Rencana Tanam Spasial',
    customNotes: '',
    include3DSnapshot: true,
    includeWhatIfLog: true,
  });
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);

  const rows = useMemo(() => buildOrderedZoneRows(farm, scene), [farm, scene]);
  const metrics = useMemo(
    () => computeBriefMetrics(farm, scene),
    [farm, scene]
  );

  const appliedWhatIfCount = useMemo(
    () => whatIfHistory.filter((e) => e.role === 'assistant').length,
    [whatIfHistory]
  );

  if (!isOpen) return null;

  const buildPayload = (): DecisionBriefPayload => ({
    farm,
    scene,
    whatIfHistory,
    snapshotDataUrl,
    activeLayerLabel,
    generatedAtIso: new Date().toISOString(),
    options,
  });

  const handleDownloadPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    setExportError(null);
    setExportSuccess(null);

    try {
      const payload = buildPayload();
      const blob = await pdf(
        <DecisionBriefDocument payload={payload} />
      ).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'decision-brief-' + slugifyFilename(farm.name) + '.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setExportSuccess('Decision Brief PDF (2 halaman A4) berhasil diunduh.');
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Gagal merender Decision Brief PDF.'
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleDownloadMarkdown = () => {
    const payload = buildPayload();
    const md = buildDecisionBriefMarkdown(payload);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'decision-brief-' + slugifyFilename(farm.name) + '.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setExportSuccess('Ringkasan Markdown (.md) berhasil diunduh.');
  };

  return (
    <div
      data-lenis-prevent
      role="dialog"
      aria-modal="true"
      aria-labelledby="decision-brief-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F241D]/45 p-3 backdrop-blur-xs sm:p-6"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#C8D6BC] bg-[#FAFBF5] shadow-2xl animate-auth-fade-slide">
        {/* ================= MODAL HEADER ================= */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#E3EBD9] bg-[#FAFBF5] px-5 py-4 sm:px-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#325711] text-white shadow-xs">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="decision-brief-title"
                className="text-base font-bold text-[#1F241D]"
              >
                Decision Brief — Ringkasan Rencana Spasial
              </h2>
              <p className="mt-0.5 text-xs text-[#55644C]">
                <strong className="text-[#1F241D]">{farm.name}</strong> ·{' '}
                {farm.address_query || farm.soil_profile.region_name} · Elevasi:{' '}
                {farm.elevation_source_label}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal Decision Brief"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DCE2D7] bg-white text-[#4E5B46] transition-colors hover:bg-[#EAEFE4] hover:text-[#1F241D] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* ================= MODAL BODY (SCROLLABLE) ================= */}
        <div className="panel-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
          {/* Notice jika belum Analyze & Plan */}
          {!scene && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 text-xs text-[#92400E]">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
                <div>
                  <p className="font-bold">Analisis AI Belum Dijalankan</p>
                  <p className="mt-0.5 leading-relaxed">
                    Anda tetap bisa mengekspor profil fisik lahan, atau jalankan{' '}
                    <strong>Analyze &amp; Plan</strong> terlebih dahulu agar
                    skor kesesuaian, risiko, dan rekomendasi komoditas terisi
                    lengkap.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => void onRunAnalyze()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#325711] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#27460D] disabled:opacity-60 cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Menganalisis...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Jalankan Analyze &amp; Plan</span>
                  </>
                )}
              </button>
            </div>
          )}

          {exportError && (
            <div className="flex items-center gap-2 rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#991B1B]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{exportError}</span>
            </div>
          )}

          {exportSuccess && (
            <div className="flex items-center gap-2 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-xs font-medium text-[#15803D]">
              <Check className="h-4 w-4 shrink-0" />
              <span>{exportSuccess}</span>
            </div>
          )}

          {/* 4 KPI Summary Cards (PRD-Compliant, NO Rupiah/HST/Profit) */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-2xl border border-[#D8E4CE] bg-[#F4F8EE] p-3.5">
              <p className="text-[11px] font-medium text-[#55644C]">
                Total Luas
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-[#1F241D] tabular-nums">
                {metrics.totalAreaHa.toFixed(2).replace('.', ',')} Ha
              </p>
              <p className="mt-0.5 text-[11px] text-[#5F6859]">
                {farm.zone_count} Zona Aktif ({farm.grid_layout})
              </p>
            </div>

            <div className="rounded-2xl border border-[#D8E4CE] bg-[#F4F8EE] p-3.5">
              <p className="text-[11px] font-medium text-[#55644C]">
                Rata-rata Kesesuaian
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-[#1F241D] tabular-nums">
                {metrics.avgSuitability !== null
                  ? metrics.avgSuitability + ' / 100'
                  : '—'}
              </p>
              <p className="mt-0.5 text-[11px] text-[#5F6859]">
                Elevasi, tanah &amp; cuaca
              </p>
            </div>

            <div className="rounded-2xl border border-[#D8E4CE] bg-[#F4F8EE] p-3.5">
              <p className="text-[11px] font-medium text-[#55644C]">
                Rata-rata Risiko
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-[#1F241D] tabular-nums">
                {metrics.avgRisk !== null ? metrics.avgRisk + ' / 100' : '—'}
              </p>
              <p className="mt-0.5 text-[11px] text-[#5F6859]">
                Kategori: {metrics.riskTierLabel}
              </p>
            </div>

            <div className="rounded-2xl border border-[#D8E4CE] bg-[#F4F8EE] p-3.5">
              <p className="text-[11px] font-medium text-[#55644C]">
                Zona Perlu Perhatian
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-[#1F241D] tabular-nums">
                {metrics.attentionZoneCount} Zona
              </p>
              <p className="mt-0.5 text-[11px] text-[#5F6859]">
                {metrics.activeCropCount > 0
                  ? metrics.activeCropCount + ' komoditas aktif'
                  : 'Skor risiko >= 45'}
              </p>
            </div>
          </div>

          {/* Preview Cuplikan 3D WebGL + Kustomisasi Dokumen */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
            {/* Preview Snapshot 3D */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#D8E4CE] bg-white p-3 md:col-span-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#1F241D]">
                  Cuplikan 3D (Halaman 1 PDF)
                </span>
                <button
                  type="button"
                  onClick={onRefreshSnapshot}
                  className="inline-flex items-center gap-1 rounded-full border border-[#DCE2D7] bg-[#F4F8EE] px-2.5 py-1 text-[11px] font-semibold text-[#325711] transition-colors hover:bg-[#E7F0DF] cursor-pointer"
                >
                  <Camera className="h-3 w-3" />
                  <span>Ambil Ulang</span>
                </button>
              </div>

              {options.include3DSnapshot && snapshotDataUrl ? (
                <div className="overflow-hidden rounded-xl border border-[#DCE2D7] bg-[#E7F0DF]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={snapshotDataUrl}
                    alt="Cuplikan Diorama 3D Lahan"
                    className="h-36 w-full object-contain"
                  />
                </div>
              ) : (
                <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-[#C8D6BC] bg-[#F4F8EE]/60 px-3 text-center text-xs text-[#5F6859]">
                  {options.include3DSnapshot
                    ? 'Cuplikan WebGL belum tersedia. Klik "Ambil Ulang" untuk menangkap sudut kamera 3D saat ini.'
                    : 'Cuplikan 3D dinonaktifkan pada opsi ekspor.'}
                </div>
              )}

              <p className="mt-2 text-[11px] text-[#5F6859]">
                Layer aktif: <strong>{activeLayerLabel}</strong> · Format A4
                Portrait (2 halaman, Light Mode).
              </p>
            </div>

            {/* Opsi Kustomisasi Dokumen */}
            <div className="space-y-2.5 rounded-2xl border border-[#D8E4CE] bg-white p-3.5 md:col-span-7">
              <p className="text-xs font-bold text-[#1F241D]">
                Kustomisasi Dokumen (Opsional)
              </p>

              <div>
                <label
                  htmlFor="brief-title-input"
                  className="mb-1 block text-[11px] font-semibold text-[#4E5B46]"
                >
                  Judul Dokumen / Rapat
                </label>
                <input
                  id="brief-title-input"
                  type="text"
                  value={options.documentTitle}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      documentTitle: e.target.value,
                    }))
                  }
                  placeholder="mis. Rapat Perencanaan Musim Tanam Q2"
                  className="w-full rounded-xl border border-[#D8E4CE] bg-[#FAFBF5] px-3 py-2 text-xs text-[#1F241D] focus:border-[#325711] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#325711]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="brief-notes-input"
                  className="mb-1 block text-[11px] font-semibold text-[#4E5B46]"
                >
                  Catatan Tambahan Pengelola / Lapangan
                </label>
                <textarea
                  id="brief-notes-input"
                  rows={2}
                  value={options.customNotes}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      customNotes: e.target.value,
                    }))
                  }
                  placeholder="mis. Prioritaskan perbaikan parit drainase di Zona B sebelum tanam..."
                  className="w-full resize-none rounded-xl border border-[#D8E4CE] bg-[#FAFBF5] px-3 py-2 text-xs text-[#1F241D] focus:border-[#325711] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#325711]/20"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#2E3629] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.include3DSnapshot}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        include3DSnapshot: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded accent-[#325711]"
                  />
                  <span>Sertakan Cuplikan 3D</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#2E3629] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.includeWhatIfLog}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        includeWhatIfLog: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded accent-[#325711]"
                  />
                  <span>
                    Sertakan Log What-If ({appliedWhatIfCount})
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Tabel Perbandingan Zona (Modeled on Aiko's Modal Table, PRD-Compliant) */}
          <div className="overflow-x-auto rounded-2xl border border-[#D8E4CE] bg-white">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E3EBD9] bg-[#F4F8EE] text-[11px] font-bold text-[#325711]">
                  <th className="px-4 py-2.5">Zona &amp; Topografi</th>
                  <th className="px-3 py-2.5">Luas</th>
                  <th className="px-3 py-2.5">Komoditas &amp; Risiko</th>
                  <th className="px-3 py-2.5">Kesesuaian &amp; Pasar</th>
                  <th className="px-4 py-2.5">Alasan Utama &amp; Mitigasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3E8]">
                {rows.map((row) => {
                  const cropLabel = row.ai
                    ? BRIEF_CROP_LABELS[row.ai.crop]
                    : 'Belum ditentukan';
                  const riskBadgeClass = getRiskBadgeClass(row.ai?.risk_score);
                  return (
                    <tr key={row.zoneId} className="align-top">
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#1F241D]">{row.zoneId}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-[#5F6859] tabular-nums">
                          {row.physical.elevation_avg} mdpl · Lereng{' '}
                          {row.physical.slope_deg.toFixed(1)}°
                        </p>
                      </td>

                      <td className="px-3 py-3 font-mono font-semibold text-[#1F241D] tabular-nums">
                        {row.physical.area_hectares.toFixed(2).replace('.', ',')}{' '}
                        Ha
                      </td>

                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1.5 font-bold text-[#1F241D]">
                          {row.ai && (
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{
                                backgroundColor: CROP_COLORS[row.ai.crop],
                              }}
                            />
                          )}
                          <span>{cropLabel}</span>
                        </div>
                        <span
                          className={
                            'mt-1 inline-block rounded-full border px-2 py-0.5 font-mono text-[10.5px] font-bold tabular-nums ' +
                            riskBadgeClass
                          }
                        >
                          {formatRiskBadge(row.ai?.risk_score)}
                        </span>
                      </td>

                      <td className="px-3 py-3">
                        <p className="font-mono font-bold text-[#1F241D] tabular-nums">
                          {row.ai && row.ai.suitability_score !== null
                            ? row.ai.suitability_score + ' / 100'
                            : '—'}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#55644C]">
                          {row.ai?.market_trend
                            ? 'Tren ' +
                              row.ai.market_trend +
                              (row.ai.demand_level
                                ? ' · ' + row.ai.demand_level
                                : '')
                            : 'Menunggu analisis'}
                        </p>
                      </td>

                      <td className="px-4 py-3 text-[#3B4A33]">
                        <p className="leading-relaxed">
                          {row.ai
                            ? row.ai.reasoning
                            : row.physical.soil_texture +
                              ' (pH ' +
                              row.physical.ph_level.toFixed(1) +
                              ', drainase ' +
                              row.physical.drainage_score +
                              '/100).'}
                        </p>
                        {row.ai?.warning_pin &&
                          row.ai.warning_pin.severity !== 'low' && (
                            <p className="mt-1 text-[11px] font-semibold text-[#B45309]">
                              Mitigasi: {row.ai.warning_pin.title} —{' '}
                              {row.ai.warning_pin.message}
                            </p>
                          )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="text-[11px] leading-relaxed text-[#5F6859]">
            <strong>Catatan Decision Support:</strong> Dokumen ini dirancang
            sebagai bahan diskusi keputusan tanpa penguncian rencana dan tanpa
            prediksi finansial (tanpa Rupiah, modal, profit, volume panen,
            jadwal tanam harian/HST, maupun BEP).
          </p>
        </div>

        {/* ================= MODAL FOOTER (TANPA Approve & Kunci) ================= */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-[#E3EBD9] bg-[#F4F8EE]/75 px-5 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#C8D6BC] bg-white px-4 py-2 text-xs font-semibold text-[#2E3629] transition-colors hover:bg-[#EAEFE4] cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#325711]" />
              <span>Unduh Ringkasan (.md)</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#DCE2D7] bg-white px-4 py-2 text-xs font-semibold text-[#4E5B46] transition-colors hover:bg-[#EAEFE4] cursor-pointer"
            >
              Tutup
            </button>

            <button
              type="button"
              disabled={isExportingPdf}
              onClick={() => void handleDownloadPdf()}
              className="inline-flex items-center gap-2 rounded-full bg-[#325711] px-5 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#27460D] active:scale-[0.98] disabled:opacity-60 cursor-pointer"
            >
              {isExportingPdf ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Menyiapkan PDF...</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  <span>Unduh Decision Brief (PDF)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
