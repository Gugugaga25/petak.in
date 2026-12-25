'use client';

import React, { useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ArrowLeft,
  Compass,
  Droplets,
  FileText,
  Layers,
  Loader2,
  MapPin,
  MessageSquareText,
  Mountain,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  Terminal,
} from 'lucide-react';
import PetakLogo from '@/components/PetakLogo';
import {
  CROP_COLORS,
  MVP_CROP_CATALOG,
  type CropType,
  type FarmRecord,
  type ZoneId,
} from '@/types/scene';
import type {
  SpatialLayerMode,
  TerrainDioramaHandle,
} from '@/components/scene/TerrainDiorama3D';
import { useFarmStore } from '@/store/useFarmStore';

const TerrainDiorama3D = dynamic(
  () => import('@/components/scene/TerrainDiorama3D'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[420px] w-full flex-col items-center justify-center gap-3 rounded-2xl bg-[#E7F0DF] text-[#4E5B46]">
        <Loader2 className="h-7 w-7 animate-spin text-[#325711]" />
        <p className="text-xs font-medium">
          Membangkitkan Diorama 3D Bervolume...
        </p>
      </div>
    ),
  }
);

const LAYER_TABS: Array<{ id: SpatialLayerMode; label: string }> = [
  { id: 'komoditas', label: 'Komoditas' },
  { id: 'elevasi', label: 'Elevasi (mdpl)' },
  { id: 'kelembapan', label: 'Kelembapan' },
  { id: 'drainase', label: 'Drainase' },
];

interface FarmWorkspaceStage2Props {
  farm: FarmRecord;
}

export default function FarmWorkspaceStage2({
  farm,
}: FarmWorkspaceStage2Props) {
  const dioramaRef = useRef<TerrainDioramaHandle | null>(null);
  const selectedZoneId = useFarmStore((s) => s.selectedZoneId);
  const setSelectedZoneId = useFarmStore((s) => s.setSelectedZoneId);
  const activeScene = useFarmStore((s) => s.activeSceneByFarm[farm.id] ?? null);

  const [activeLayer, setActiveLayer] = useState<SpatialLayerMode>('komoditas');
  const [showSoilLayers, setShowSoilLayers] = useState(true);
  const [soilDepth, setSoilDepth] = useState(1.15);
  const [showPreviewCrops, setShowPreviewCrops] = useState(false);
  const [stageNotice, setStageNotice] = useState<string | null>(null);

  const activeZone = useMemo(
    () => farm.zones.find((z) => z.zone_code === selectedZoneId) ?? farm.zones[0],
    [farm.zones, selectedZoneId]
  );

  // Pratinjau distribusi komoditas terpilih Stage 1 (sebelum Analyze & Plan Tahap 2B)
  const previewCropsByZone = useMemo<Partial<Record<ZoneId, CropType>>>(() => {
    if (!showPreviewCrops) return {};
    const pool =
      farm.selected_crops.length > 0
        ? farm.selected_crops
        : (['padi', 'cabai_rawit', 'jagung', 'tomat'] as const);
    const map: Partial<Record<ZoneId, CropType>> = {};
    farm.zones.forEach((zone, idx) => {
      map[zone.zone_code] = pool[idx % pool.length];
    });
    return map;
  }, [showPreviewCrops, farm.selected_crops, farm.zones]);

  const moistureText =
    activeZone.moisture_level === 'tinggi'
      ? 'Tinggi'
      : activeZone.moisture_level === 'sedang'
        ? 'Sedang'
        : 'Rendah';

  return (
    <div className="min-h-screen flex flex-col bg-[#DCE9C0]/55 text-[#1F241D]">
      {/* ================= TOP BAR ================= */}
      <header className="sticky top-0 z-40 border-b border-[#C5D5B8] bg-[#FAFBF5]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1520px] flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-5 lg:px-6">
          {/* Left: Logo + Ubah Lahan */}
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex shrink-0 items-center transition-transform duration-200 hover:scale-[1.02]"
            >
              <PetakLogo iconClassName="h-6 w-auto" textClassName="text-[18px]" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE2D7] bg-[#EAEFE4] px-3 py-1.5 text-[11px] font-semibold text-[#2E3629] transition-colors hover:bg-[#DFE7D6] sm:text-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#325711]" />
              <span>Ubah Lahan</span>
            </Link>
          </div>

          {/* Center: Ringkasan Lahan Aktif + 1 Badge Transparansi */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#DCE2D7] bg-white px-3.5 py-1.5 text-[11px] font-medium text-[#2E3629] sm:text-xs">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#325711]" />
              <span className="max-w-[200px] truncate font-bold text-[#1F241D] sm:max-w-[260px]">
                {farm.name}
              </span>
              <span className="text-[#B6C4AA]">•</span>
              <span className="font-mono text-[11px] tabular-nums">
                {farm.area_hectares.toFixed(2).replace('.', ',')} Ha
              </span>
              <span className="hidden text-[#B6C4AA] sm:inline">•</span>
              <span className="hidden font-mono text-[11px] sm:inline">
                {farm.zone_count} Zona ({farm.grid_layout})
              </span>
            </div>

            <span className="hidden rounded-full border border-[#DCE2D7] bg-[#F3F6EE] px-3 py-1 font-mono text-[10px] font-semibold text-[#4E5B46] xl:inline-flex">
              Skenario Validasi/Simulasi
            </span>
          </div>

          {/* Right: Export Decision Brief (Siap Tahap 2C — tanpa Approve & Kunci) */}
          <button
            type="button"
            onClick={() =>
              setStageNotice(
                'Modal & ekspor Decision Brief PDF (A4 2 halaman + snapshot 3D WebGL) akan diaktifkan di Tahap 2C.'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-full bg-[#325711] px-4 py-1.5 text-[11px] font-semibold text-white shadow-sm transition-all hover:bg-[#27460D] active:scale-[0.98] sm:text-xs cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Export Decision Brief</span>
          </button>
        </div>
      </header>

      {/* ================= MAIN STAGE 2 WORKSPACE ================= */}
      <main className="mx-auto flex w-full max-w-[1520px] flex-1 flex-col px-4 py-4 sm:px-5 lg:px-6">
        {stageNotice && (
          <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-[#C5D5B8] bg-[#FAFBF5] px-4 py-2 text-xs text-[#2C3A24]">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-[#325711]" />
              <span>{stageNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setStageNotice(null)}
              className="text-[11px] font-semibold text-[#55644C] hover:text-[#1F241D] cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12 xl:gap-5">
          {/* ================= KOLOM KIRI: KANVAS 3D VOLUMETRIC DIORAMA ================= */}
          <section className="flex min-w-0 flex-col rounded-3xl border border-[#C8D6BC] bg-[#FAFBF5] p-3.5 shadow-sm sm:p-4 lg:col-span-8">
            {/* Toolbar Atas 3D: 4 Layer + Pratinjau Tanaman + Analyze & Plan */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[#DCE2D7] bg-[#F3F6EE] p-1">
                {LAYER_TABS.map((tab) => {
                  const isActive = activeLayer === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveLayer(tab.id)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors sm:text-xs cursor-pointer ${
                        isActive
                          ? 'bg-[#325711] text-white shadow-xs'
                          : 'text-[#4E5B46] hover:text-[#1F241D]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPreviewCrops((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors sm:text-xs cursor-pointer ${
                    showPreviewCrops
                      ? 'border-[#325711] bg-[#E7F0DF] text-[#325711]'
                      : 'border-[#DCE2D7] bg-white text-[#4E5B46] hover:bg-[#EAEFE4]'
                  }`}
                >
                  <Sprout className="h-3.5 w-3.5" />
                  <span>
                    {showPreviewCrops ? 'Tanaman: Aktif' : 'Pratinjau Tanaman'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowPreviewCrops(true);
                    setStageNotice(
                      'Pratinjau visual tanaman diaktifkan. Alur lengkap streaming SSE Analyze & Plan (Agentic AI) akan disambungkan pada Tahap 2B.'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#325711] px-4 py-1.5 text-[11px] font-semibold text-white shadow-sm transition-all hover:bg-[#27460D] active:scale-[0.98] sm:text-xs cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Analyze &amp; Plan</span>
                </button>
              </div>
            </div>

            {/* Area Kanvas WebGL R3F */}
            <div className="relative h-[420px] sm:h-[490px] lg:h-[calc(100vh-250px)] lg:min-h-[480px] flex-1">
              <TerrainDiorama3D
                ref={dioramaRef}
                farm={farm}
                sceneState={activeScene}
                previewCropsByZone={previewCropsByZone}
                selectedZoneId={activeZone.zone_code}
                activeLayer={activeLayer}
                showSoilLayers={showSoilLayers}
                soilDepth={soilDepth}
                onSelectZone={(id) => setSelectedZoneId(id)}
              />
            </div>

            {/* Toolbar Bawah 3D: Kontrol Lapisan Tanah, Depth Control, Kamera, & Legenda */}
            <div className="mt-3 flex flex-col gap-2.5">
              {/* Baris Kontrol 3D (Wajib PRD v3.0 & ui_context.md) */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#EAEFE4] bg-[#F4F6EF] px-3.5 py-2">
                <div className="flex flex-wrap items-center gap-3">
                  {/* Soil Layer Toggle */}
                  <button
                    type="button"
                    onClick={() => setShowSoilLayers((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      showSoilLayers
                        ? 'border-[#325711] bg-[#325711] text-white'
                        : 'border-[#DCE2D7] bg-white text-[#4E5B46] hover:bg-[#EAEFE4]'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>Lapisan Tanah (4 Strata)</span>
                  </button>

                  {/* Slider Depth Control */}
                  <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#2E3629]">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[#325711]" />
                    <span>Kedalaman</span>
                    <input
                      type="range"
                      min={0.45}
                      max={2.0}
                      step={0.05}
                      value={soilDepth}
                      disabled={!showSoilLayers}
                      onChange={(e) => setSoilDepth(Number(e.target.value))}
                      className="h-1.5 w-24 cursor-pointer accent-[#325711] disabled:opacity-40"
                    />
                    <span className="w-9 font-mono text-[10.5px] text-[#4E5B46] tabular-nums">
                      {soilDepth.toFixed(1)}m
                    </span>
                  </label>
                </div>

                {/* Preset Kamera: Tampilan Atas 2D & Reset Kamera */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => dioramaRef.current?.setTopView()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE2D7] bg-white px-3 py-1 text-[11px] font-semibold text-[#2E3629] transition-colors hover:bg-[#EAEFE4] cursor-pointer"
                  >
                    <Compass className="h-3.5 w-3.5 text-[#325711]" />
                    <span>Tampilan Atas 2D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => dioramaRef.current?.resetCamera()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE2D7] bg-white px-3 py-1 text-[11px] font-semibold text-[#2E3629] transition-colors hover:bg-[#EAEFE4] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-[#325711]" />
                    <span>Reset Kamera</span>
                  </button>
                </div>
              </div>

              {/* Baris Legenda Komoditas, Risiko (0-100), & Transparansi Sumber Elevasi */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[10.5px] text-[#4E5B46]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold uppercase tracking-wide text-[#5F6859]">
                      Komoditas:
                    </span>
                    {MVP_CROP_CATALOG.map((crop) => (
                      <span
                        key={crop.id}
                        className="inline-flex items-center gap-1 font-medium text-[#2E3629]"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: CROP_COLORS[crop.id] }}
                        />
                        {crop.display_name}
                      </span>
                    ))}
                  </div>
                  <span className="hidden text-[#B6C4AA] sm:inline">|</span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold uppercase tracking-wide text-[#5F6859]">
                      Risiko:
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                      Low (0–24)
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                      Medium (45–69)
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
                      High (70–100)
                    </span>
                  </div>
                </div>
                <span className="font-medium text-[#325711]">
                  Elevasi: {farm.elevation_source_label}
                </span>
              </div>
            </div>
          </section>

          {/* ================= KOLOM KANAN: KERANGKA PANEL AI & INSPEKSI ZONA ================= */}
          <aside className="flex min-w-0 flex-col gap-4 lg:col-span-4">
            {/* Card 1: Agent Reasoning Log */}
            <div className="rounded-3xl border border-[#C8D6BC] bg-[#FAFBF5] p-4 shadow-sm">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-[#325711]" />
                  <h2 className="text-xs font-bold text-[#1F241D] sm:text-sm">
                    Agent Reasoning Log
                  </h2>
                </div>
                <span className="rounded-full bg-[#E7F0DF] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#325711]">
                  Eksplorasi Awal
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#5F6859]">
                Diorama 3D bervolume dan profil tanah siap dieksplorasi. Streaming log penalaran AI
                (SSE) dari tombol <strong>Analyze &amp; Plan</strong> akan aktif pada{' '}
                <strong>Tahap 2B</strong>.
              </p>
            </div>

            {/* Card 2: Kenapa Zona Ini? (Sudah Sinkron 2 Arah dengan 3D!) */}
            <div className="rounded-3xl border border-[#C8D6BC] bg-[#FAFBF5] p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold text-[#1F241D] sm:text-sm">
                  Kenapa Zona Ini?
                </h2>

                {/* Tombol Pilih Zona (hanya sesuai zone_count aktif: 1 / 2 / 3 / 4) */}
                <div className="flex items-center gap-1">
                  {farm.zones.map((z) => {
                    const isSelected = z.zone_code === activeZone.zone_code;
                    const shortLetter = z.zone_code.replace('Z-', '');
                    return (
                      <button
                        key={z.zone_code}
                        type="button"
                        onClick={() => setSelectedZoneId(z.zone_code)}
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#325711] text-white shadow-xs'
                            : 'border border-[#DCE2D7] bg-white text-[#4E5B46] hover:bg-[#EAEFE4]'
                        }`}
                      >
                        {shortLetter}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ringkasan Identitas Zona Aktif */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EAEFE4] bg-[#F4F6EF] px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#325711] px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    {activeZone.zone_code}
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#1F241D] tabular-nums">
                    {activeZone.area_hectares.toFixed(2)} Ha · {activeZone.elevation_avg} mdpl
                  </span>
                </div>
                <span className="font-mono text-[11px] font-semibold text-[#4E5B46] tabular-nums">
                  Lereng {activeZone.slope_deg.toFixed(1)}°
                </span>
              </div>

              {/* Profil Fisik & Tanah Zona (Data Riil dari Stage 1) */}
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-2xl border border-[#DCE2D7] bg-white p-2.5">
                  <p className="flex items-center gap-1 text-[10px] text-[#5F6859]">
                    <Layers className="h-3 w-3 text-[#325711]" />
                    Tekstur Tanah
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-[#1F241D]">
                    {activeZone.soil_texture}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#DCE2D7] bg-white p-2.5">
                  <p className="flex items-center gap-1 text-[10px] text-[#5F6859]">
                    <Mountain className="h-3 w-3 text-[#325711]" />
                    pH &amp; Bahan Organik
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-bold text-[#1F241D] tabular-nums">
                    pH {activeZone.ph_level.toFixed(1)} · {activeZone.organic_matter_pct.toFixed(1)}%
                  </p>
                </div>

                <div className="rounded-2xl border border-[#DCE2D7] bg-white p-2.5">
                  <p className="flex items-center gap-1 text-[10px] text-[#5F6859]">
                    <Droplets className="h-3 w-3 text-[#325711]" />
                    Kelembapan
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-[#1F241D]">
                    {moistureText}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#DCE2D7] bg-white p-2.5">
                  <p className="text-[10px] text-[#5F6859]">Skor Drainase</p>
                  <p className="mt-0.5 font-mono text-xs font-bold text-[#1F241D] tabular-nums">
                    {activeZone.drainage_score}/100
                  </p>
                </div>
              </div>

              {/* Legenda 4 Pita Lapisan Tanah di Dinding 3D */}
              <div className="mt-3 rounded-2xl border border-[#EAEFE4] bg-[#F4F6EF] p-2.5">
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-[#55644C]">
                  Strata Bawah Permukaan (4 Pita 3D)
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {farm.soil_profile.strata_profile.map((layer) => (
                    <div
                      key={layer.layer_name}
                      className="flex items-center gap-1.5 text-[10.5px] text-[#2E3629]"
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-sm border border-black/10"
                        style={{ backgroundColor: layer.color_hex }}
                      />
                      <span className="truncate font-medium">{layer.layer_name}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Slot Siap Tahap 2B: Skor Kesesuaian, Risiko, Pasar & Alternatif */}
              <div className="mt-3 rounded-2xl border border-dashed border-[#C5D5B8] bg-[#F8FAF4] p-3 text-[11px] text-[#5F6859]">
                Skor kesesuaian (0–100), skor risiko (0–100), tren pasar, dan opsi{' '}
                <strong>Alternatif Komoditas</strong> akan muncul di sini setelah{' '}
                <strong>Analyze &amp; Plan</strong> diaktifkan pada Tahap 2B.
              </div>
            </div>

            {/* Card 3: Kerangka What-If Simulator (Siap Tahap 2B) */}
            <div className="flex flex-1 flex-col justify-between rounded-3xl border border-[#C8D6BC] bg-[#FAFBF5] p-4 shadow-sm">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MessageSquareText className="h-4 w-4 text-[#325711]" />
                    <h2 className="text-xs font-bold text-[#1F241D] sm:text-sm">
                      What-If Simulator
                    </h2>
                  </div>
                  <span className="rounded-full border border-[#DCE2D7] bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#55644C]">
                    Tahap 2B
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#5F6859]">
                  Quick Prompts dinamis, simulasi skenario cuaca/komoditas, Guardrail 3 lapis, dan
                  cache hemat token L0/L1 akan diaktifkan pada Tahap 2B.
                </p>
              </div>

              <p className="mt-3 border-t border-[#EAEFE4] pt-2.5 text-[10px] text-[#6A7463]">
                <strong>Decision Support:</strong> Keputusan akhir tetap sepenuhnya berada di tangan
                Anda (tanpa prediksi Rupiah, profit, hasil panen, maupun BEP).
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
