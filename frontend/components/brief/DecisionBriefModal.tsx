'use client';

import React, { useMemo, useState } from 'react';
import { pdf } from '@react-pdf/renderer';
import {
  AlertTriangle,
  Camera,
  Check,
  Download,
  FileSpreadsheet,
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

function getRiskDotColor(score: number | null | undefined): string {
  if (score === null || score === undefined) return 'bg-[#9CA694]';
  if (score >= 70) return 'bg-[#C2410C]';
  if (score >= 45) return 'bg-[#B45309]';
  return 'bg-[#2F6F3E]';
}

function getRiskTextColor(score: number | null | undefined): string {
  if (score === null || score === undefined) return 'text-[#5F6859]';
  if (score >= 70) return 'text-[#9A3412]';
  if (score >= 45) return 'text-[#92400E]';
  return 'text-[#245A31]';
}

function formatRiskLabel(score: number | null | undefined): string {
  if (score === null || score === undefined) return 'Belum dianalisis';
  if (score >= 70) return `Risiko tinggi (${score})`;
  if (score >= 45) return `Risiko sedang (${score})`;
  return `Risiko rendah (${score})`;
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
    documentTitle: 'Ringkasan Rencana Tanam',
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
      a.download = `decision-brief-${slugifyFilename(farm.name)}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setExportSuccess('PDF berhasil diunduh.');
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Gagal menyiapkan PDF.'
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
    a.download = `decision-brief-${slugifyFilename(farm.name)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setExportSuccess('File Markdown (.md) berhasil diunduh.');
  };

  return (
    <div
      data-lenis-prevent
      role="dialog"
      aria-modal="true"
      aria-labelledby="decision-brief-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F241D]/40 p-3 backdrop-blur-xs sm:p-6"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#D4DEC9] bg-[#FAFBF7] shadow-xl">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#E3EBD9] bg-white px-6 py-4">
          <div>
            <h2
              id="decision-brief-title"
              className="text-base font-semibold tracking-tight text-[#1F241D]"
            >
              Ringkasan Rencana Lahan
            </h2>
            <p className="mt-0.5 text-xs text-[#55644C]">
              {farm.name} —{' '}
              {farm.address_query || farm.soil_profile.region_name}
              {' · '}
              <span className="tabular-nums">
                {farm.elevation_source_label}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#55644C] transition-colors hover:bg-[#EEF3E8] hover:text-[#1F241D] cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Body */}
        <div className="panel-scroll flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {!scene && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6D5A8] bg-[#FDF9EC] px-4 py-3 text-xs text-[#6B5014]">
              <p className="max-w-lg leading-relaxed">
                Lahan ini belum dianalisis. Anda tetap bisa unduh data fisiknya,
                atau jalankan analisis dulu supaya saran komoditas dan skor ikut
                tercantum.
              </p>
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => void onRunAnalyze()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#325711] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#27460D] disabled:opacity-60 cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Menganalisis...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Jalankan Analisis</span>
                  </>
                )}
              </button>
            </div>
          )}

          {exportError && (
            <div className="flex items-center gap-2 rounded-lg border border-[#F3C5C5] bg-[#FEF4F4] px-3.5 py-2.5 text-xs text-[#8E2A2A]">
              <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{exportError}</span>
            </div>
          )}

          {exportSuccess && (
            <div className="flex items-center gap-2 rounded-lg border border-[#C6DFC0] bg-[#F2F8F0] px-3.5 py-2.5 text-xs text-[#285923]">
              <Check className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{exportSuccess}</span>
            </div>
          )}

          {/* Ringkasan Angka (4 kotak terpisah) */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[#DCE5D2] bg-white px-4 py-3">
              <p className="text-[11px] text-[#5F6859]">Luas lahan</p>
              <p className="mt-1 text-lg font-semibold text-[#1F241D] tabular-nums">
                {metrics.totalAreaHa.toFixed(2).replace('.', ',')}{' '}
                <span className="text-xs font-normal text-[#5F6859]">Ha</span>
              </p>
              <p className="text-[11px] text-[#6F7868]">
                {farm.zone_count} zona ({farm.grid_layout})
              </p>
            </div>

            <div className="rounded-xl border border-[#DCE5D2] bg-white px-4 py-3">
              <p className="text-[11px] text-[#5F6859]">Kesesuaian rata-rata</p>
              <p className="mt-1 text-lg font-semibold text-[#325711] tabular-nums">
                {metrics.avgSuitability !== null ? metrics.avgSuitability : '—'}
                {metrics.avgSuitability !== null && (
                  <span className="text-xs font-normal text-[#5F6859]">
                    {' '}
                    / 100
                  </span>
                )}
              </p>
              <p className="text-[11px] text-[#6F7868]">
                Elevasi, tanah &amp; cuaca
              </p>
            </div>

            <div className="rounded-xl border border-[#DCE5D2] bg-white px-4 py-3">
              <p className="text-[11px] text-[#5F6859]">Risiko rata-rata</p>
              <p className="mt-1 text-lg font-semibold text-[#1F241D] tabular-nums">
                {metrics.avgRisk !== null ? metrics.avgRisk : '—'}
                {metrics.avgRisk !== null && (
                  <span className="text-xs font-normal text-[#5F6859]">
                    {' '}
                    / 100
                  </span>
                )}
              </p>
              <p className="text-[11px] text-[#6F7868]">
                Kategori {metrics.riskTierLabel.toLowerCase()}
              </p>
            </div>

            <div className="rounded-xl border border-[#DCE5D2] bg-white px-4 py-3">
              <p className="text-[11px] text-[#5F6859]">Perlu perhatian</p>
              <p className="mt-1 text-lg font-semibold text-[#1F241D] tabular-nums">
                {metrics.attentionZoneCount}{' '}
                <span className="text-xs font-normal text-[#5F6859]">zona</span>
              </p>
              <p className="text-[11px] text-[#6F7868]">
                {metrics.activeCropCount > 0
                  ? `${metrics.activeCropCount} komoditas`
                  : 'Risiko ≥ 45'}
              </p>
            </div>
          </div>

          {/* Preview 3D & Form Catatan */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
            {/* Preview Peta 3D */}
            <div className="flex flex-col md:col-span-5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-medium text-[#1F241D]">
                  Tampilan lahan 3D
                </span>
                <button
                  type="button"
                  onClick={onRefreshSnapshot}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#325711] hover:underline cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Ambil ulang</span>
                </button>
              </div>

              {options.include3DSnapshot && snapshotDataUrl ? (
                <div className="overflow-hidden rounded-xl border border-[#DCE5D2] bg-[#E9F0E1]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={snapshotDataUrl}
                    alt="Tampilan 3D Lahan"
                    className="h-36 w-full object-contain"
                  />
                </div>
              ) : (
                <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-[#C8D6BC] bg-[#F2F6EC] px-4 text-center text-xs leading-relaxed text-[#5F6859]">
                  {options.include3DSnapshot
                    ? 'Belum ada tangkapan layar. Klik Ambil ulang.'
                    : 'Gambar 3D tidak disertakan.'}
                </div>
              )}

              <p className="mt-1.5 text-[11px] text-[#6F7868]">
                Layer {activeLayerLabel} · PDF A4 (2 halaman)
              </p>
            </div>

            {/* Pengaturan Dokumen */}
            <div className="flex flex-col justify-between gap-3 md:col-span-7">
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="brief-title-input"
                    className="mb-1 block text-xs font-medium text-[#1F241D]"
                  >
                    Judul dokumen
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
                    placeholder="mis. Rapat Perencanaan Musim Tanam"
                    className="w-full rounded-lg border border-[#D4DEC9] bg-white px-3 py-2 text-xs text-[#1F241D] focus:border-[#325711] focus:outline-none focus:ring-2 focus:ring-[#325711]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="brief-notes-input"
                    className="mb-1 block text-xs font-medium text-[#1F241D]"
                  >
                    Catatan lapangan{' '}
                    <span className="font-normal text-[#6F7868]">
                      (opsional)
                    </span>
                  </label>
                  <textarea
                    id="brief-notes-input"
                    rows={3}
                    value={options.customNotes}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        customNotes: e.target.value,
                      }))
                    }
                    placeholder="mis. Cek saluran drainase di Zona B sebelum mulai tanam..."
                    className="w-full resize-none rounded-lg border border-[#D4DEC9] bg-white px-3 py-2 text-xs text-[#1F241D] focus:border-[#325711] focus:outline-none focus:ring-2 focus:ring-[#325711]/15"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-[#3B4A33] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.include3DSnapshot}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        include3DSnapshot: e.target.checked,
                      }))
                    }
                    className="h-3.5 w-3.5 rounded accent-[#325711]"
                  />
                  <span>Sertakan gambar 3D</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs text-[#3B4A33] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.includeWhatIfLog}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        includeWhatIfLog: e.target.checked,
                      }))
                    }
                    className="h-3.5 w-3.5 rounded accent-[#325711]"
                  />
                  <span>
                    Sertakan riwayat simulasi ({appliedWhatIfCount})
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Tabel Perbandingan Zona (Gaya editorial/bersih) */}
          <div className="overflow-hidden rounded-xl border border-[#DCE5D2] bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[660px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E3EBD9] bg-[#F4F7EF] text-[11px] font-medium text-[#4E5B46]">
                    <th className="w-[16%] px-4 py-2.5">Zona</th>
                    <th className="w-[10%] px-3 py-2.5 text-right">Luas</th>
                    <th className="w-[20%] px-3 py-2.5">Komoditas</th>
                    <th className="w-[16%] px-3 py-2.5">Kesesuaian</th>
                    <th className="w-[38%] px-4 py-2.5">Pertimbangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2E7]">
                  {rows.map((row) => {
                    const cropLabel = row.ai
                      ? BRIEF_CROP_LABELS[row.ai.crop]
                      : 'Belum ditentukan';
                    return (
                      <tr
                        key={row.zoneId}
                        className="align-top transition-colors hover:bg-[#FAFBF7]"
                      >
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#1F241D]">
                            {row.zoneId}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#6F7868] tabular-nums">
                            {row.physical.elevation_avg} mdpl ·{' '}
                            {row.physical.slope_deg.toFixed(1)}°
                          </p>
                        </td>

                        <td className="px-3 py-3.5 text-right text-[#1F241D] tabular-nums">
                          {row.physical.area_hectares
                            .toFixed(2)
                            .replace('.', ',')}{' '}
                          Ha
                        </td>

                        <td className="px-3 py-3.5">
                          <div className="flex items-center gap-2 font-medium text-[#1F241D]">
                            {row.ai && (
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{
                                  backgroundColor: CROP_COLORS[row.ai.crop],
                                }}
                              />
                            )}
                            <span>{cropLabel}</span>
                          </div>
                          <p
                            className={`mt-1 flex items-center gap-1.5 text-[11px] tabular-nums ${getRiskTextColor(
                              row.ai?.risk_score
                            )}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${getRiskDotColor(
                                row.ai?.risk_score
                              )}`}
                            />
                            <span>{formatRiskLabel(row.ai?.risk_score)}</span>
                          </p>
                        </td>

                        <td className="px-3 py-3.5">
                          <p className="font-semibold text-[#1F241D] tabular-nums">
                            {row.ai && row.ai.suitability_score !== null
                              ? `${row.ai.suitability_score} / 100`
                              : '—'}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#6F7868]">
                            {row.ai?.market_trend
                              ? `Pasar ${row.ai.market_trend}${
                                  row.ai.demand_level
                                    ? ` · ${row.ai.demand_level}`
                                    : ''
                                }`
                              : 'Menunggu analisis'}
                          </p>
                        </td>

                        <td className="px-4 py-3.5 leading-relaxed text-[#3B4A33]">
                          <p>
                            {row.ai
                              ? row.ai.reasoning
                              : `${row.physical.soil_texture}, pH ${row.physical.ph_level.toFixed(
                                  1
                                )}, drainase ${row.physical.drainage_score}/100.`}
                          </p>
                          {row.ai?.warning_pin &&
                            row.ai.warning_pin.severity !== 'low' && (
                              <p className="mt-1.5 text-[11px] text-[#8F5312]">
                                <span className="font-medium">
                                  Perlu dicek ({row.ai.warning_pin.title}):
                                </span>{' '}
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
          </div>

          <p className="text-[11px] leading-relaxed text-[#6F7868]">
            Dokumen ini berisi bahan pertimbangan dan tidak mengunci rencana
            tanam ataupun mencantumkan proyeksi biaya, keuntungan, maupun hasil
            panen.
          </p>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-[#E3EBD9] bg-white px-6 py-3.5">
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DEC9] bg-white px-3.5 py-2 text-xs font-medium text-[#2E3629] transition-colors hover:bg-[#F4F7EF] cursor-pointer"
          >
            <FileSpreadsheet
              className="h-3.5 w-3.5 text-[#325711]"
              strokeWidth={1.75}
            />
            <span>Unduh (.md)</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-xs font-medium text-[#4E5B46] transition-colors hover:bg-[#F4F7EF] cursor-pointer"
            >
              Tutup
            </button>

            <button
              type="button"
              disabled={isExportingPdf}
              onClick={() => void handleDownloadPdf()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#325711] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#27460D] disabled:opacity-60 cursor-pointer"
            >
              {isExportingPdf ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Menyiapkan PDF...</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Unduh PDF</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}