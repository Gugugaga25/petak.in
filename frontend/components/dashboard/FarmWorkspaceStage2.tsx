'use client';

import React, { useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  CloudRain,
  Compass,
  FileText,
  Layers,
  Loader2,
  MapPin,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import PetakLogo from '@/components/PetakLogo';
import ZoneInspectorPanel from '@/components/panels/ZoneInspectorPanel';
import WhatIfSimulatorPanel from '@/components/panels/WhatIfSimulatorPanel';
import {
  CROP_COLORS,
  MVP_CROP_CATALOG,
  type FarmRecord,
  type PlantedCrop,
  type SceneState,
  type ZoneId,
} from '@/types/scene';
import type {
  SpatialLayerMode,
  TerrainDioramaHandle,
} from '@/components/scene/TerrainDiorama3D';
import {
  buildBaseStateHash,
  normalizePrompt,
  runAnalyzePlan,
  runWhatIfSimulation,
} from '@/lib/api/agent';
import { FALLBACK_ANALYZE_SCENE } from '@/lib/fallback/demoFallbacks';
import { useFarmStore, type WhatIfChatEntry } from '@/store/useFarmStore';

function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

const TerrainDiorama3D = dynamic(
  () => import('@/components/scene/TerrainDiorama3D'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[380px] w-full flex-col items-center justify-center gap-3 rounded-2xl bg-[#E7F0DF] text-[#4E5B46]">
        <Loader2 className="h-7 w-7 animate-spin text-[#325711]" />
        <p className="text-xs font-medium">
          Membangkitkan Diorama 3D Bervolume...
        </p>
      </div>
    ),
  }
);

const DecisionBriefModal = dynamic(
  () => import('@/components/brief/DecisionBriefModal'),
  { ssr: false }
);

const LAYER_TABS: Array<{ id: SpatialLayerMode; label: string }> = [
  { id: 'komoditas', label: 'Komoditas' },
  { id: 'elevasi', label: 'Elevasi (mdpl)' },
  { id: 'kelembapan', label: 'Kelembapan' },
  { id: 'drainase', label: 'Drainase' },
];

const EMPTY_HISTORY: WhatIfChatEntry[] = [];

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
  const whatIfHistory = useFarmStore(
    (s) => s.whatIfHistoryByFarm[farm.id] ?? EMPTY_HISTORY
  );
  const whatIfCacheL0 = useFarmStore((s) => s.whatIfCacheL0);
  const setAnalyzeScene = useFarmStore((s) => s.setAnalyzeScene);
  const applyScenePatch = useFarmStore((s) => s.applyScenePatch);
  const swapZoneAlternative = useFarmStore((s) => s.swapZoneAlternative);
  const resetWhatIfToBase = useFarmStore((s) => s.resetWhatIfToBase);
  const appendWhatIfEntry = useFarmStore((s) => s.appendWhatIfEntry);
  const setWhatIfCacheL0 = useFarmStore((s) => s.setWhatIfCacheL0);

  const [activeLayer, setActiveLayer] = useState<SpatialLayerMode>('komoditas');
  const [showSoilLayers, setShowSoilLayers] = useState(true);
  const [soilDepth, setSoilDepth] = useState(1.15);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeStep, setAnalyzeStep] = useState<string | null>(null);
  const [analyzeLatencySec, setAnalyzeLatencySec] = useState<number | null>(
    null
  );
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const [isRunningWhatIf, setIsRunningWhatIf] = useState(false);
  const [whatIfStep, setWhatIfStep] = useState<string | null>(null);
  const [isBriefModalOpen, setIsBriefModalOpen] = useState(false);
  const [briefSnapshotUrl, setBriefSnapshotUrl] = useState<string | null>(null);

  const activeLayerLabel = useMemo(
    () =>
      LAYER_TABS.find((t) => t.id === activeLayer)?.label ?? 'Komoditas',
    [activeLayer]
  );

  const handleRefreshSnapshot = () => {
    const dataUrl = dioramaRef.current?.captureSnapshot() ?? null;
    setBriefSnapshotUrl(dataUrl);
  };

  const handleOpenBriefModal = () => {
    handleRefreshSnapshot();
    setIsBriefModalOpen(true);
  };

  const activeZone = useMemo(
    () => farm.zones.find((z) => z.zone_code === selectedZoneId) ?? farm.zones[0],
    [farm.zones, selectedZoneId]
  );

  const activeZoneAI = useMemo(
    () => activeScene?.zones.find((z) => z.zone_id === activeZone.zone_code),
    [activeScene, activeZone.zone_code]
  );

  const moistureText =
    farm.soil_profile.moisture_level === 'tinggi'
      ? 'Tinggi'
      : farm.soil_profile.moisture_level === 'sedang'
        ? 'Sedang'
        : 'Rendah';

  const analysisStats = useMemo(() => {
    if (!activeScene) return null;
    const highCount = activeScene.zones.filter(
      (z) => (z.risk_score ?? 0) >= 70
    ).length;
    const medCount = activeScene.zones.filter(
      (z) => (z.risk_score ?? 0) >= 45 && (z.risk_score ?? 0) < 70
    ).length;
    const risingCrops = activeScene.zones
      .filter((z) => z.market_trend === 'naik')
      .map((z) => z.crop.replace('_', ' '));
    const uniqueRising = [...new Set(risingCrops)];
    const uniquePlanted = new Set(
      activeScene.zones.map((z) => z.crop).filter((c) => c !== 'kosong')
    );

    return {
      highCount,
      medCount,
      uniqueRising,
      uniquePlantedCount: uniquePlanted.size,
    };
  }, [activeScene]);

  const handleAnalyzePlan = async (): Promise<SceneState | null> => {
    if (isAnalyzing) return activeScene;
    setIsAnalyzing(true);
    setAnalyzeError(null);
    setAnalyzeStep('Menyiapkan evaluasi spasial...');
    const startedAt = performance.now();

    try {
      const response = await runAnalyzePlan(farm, {
        onStep: (msg) => setAnalyzeStep(msg),
      });
      const elapsedSec = Math.max(
        0.4,
        Math.round(((performance.now() - startedAt) / 1000) * 10) / 10
      );
      setAnalyzeLatencySec(elapsedSec);
      setAnalyzeScene(farm.id, response.scene);
      setActiveLayer('komoditas');
      return response.scene;
    } catch (err) {
      setAnalyzeError(
        err instanceof Error
          ? err.message
          : 'Gagal menjalankan Analyze & Plan.'
      );
      return null;
    } finally {
      setIsAnalyzing(false);
      setAnalyzeStep(null);
    }
  };

  const handleApplyFallbackScene = () => {
    const activeIds = new Set(farm.zones.map((z) => z.zone_code));
    const filteredZones = FALLBACK_ANALYZE_SCENE.scene.zones.filter((z) =>
      activeIds.has(z.zone_id)
    );
    const fallbackScene: SceneState = {
      ...FALLBACK_ANALYZE_SCENE.scene,
      farm_id: farm.id,
      generated_at: new Date().toISOString(),
      zones:
        filteredZones.length > 0
          ? filteredZones
          : FALLBACK_ANALYZE_SCENE.scene.zones,
    };
    setAnalyzeScene(farm.id, fallbackScene);
    setAnalyzeError(null);
    setAnalyzeLatencySec(0.5);
  };

  const handleSubmitWhatIf = async (
    promptText: string,
    forceRegenerate = false
  ) => {
    const currentScene = activeScene ?? (await handleAnalyzePlan());
    if (!currentScene) return;

    const now = new Date().toISOString();
    appendWhatIfEntry(farm.id, {
      id: 'u-' + Date.now(),
      role: 'user',
      prompt: promptText,
      message: promptText,
      createdAt: now,
    });

    const stateHash = buildBaseStateHash(currentScene);
    const cacheKey =
      farm.id + '::' + stateHash + '::' + normalizePrompt(promptText);
    const cached = !forceRegenerate ? whatIfCacheL0[cacheKey] : undefined;

    if (cached) {
      const patchWithRev = {
        ...cached.patch,
        base_revision: currentScene.revision,
      };
      applyScenePatch(farm.id, patchWithRev);
      appendWhatIfEntry(farm.id, {
        id: 'a-' + (Date.now() + 1),
        role: 'assistant',
        prompt: promptText,
        message: patchWithRev.summary,
        cacheTier: 'l0_client',
        updatedZoneIds: patchWithRev.zones.map((z) => z.zone_id),
        alternativeRecommendations: patchWithRev.alternative_recommendations,
        createdAt: new Date().toISOString(),
      });
      return;
    }

    setIsRunningWhatIf(true);
    setWhatIfStep('Memvalidasi skenario...');

    try {
      const outcome = await runWhatIfSimulation(
        {
          farm,
          scene: currentScene,
          message: promptText,
          selectedZoneId: activeZone.zone_code,
          forceRegenerate,
        },
        {
          onStep: (msg) => setWhatIfStep(msg),
        }
      );

      if (outcome.status === 'rejected') {
        appendWhatIfEntry(farm.id, {
          id: 'r-' + (Date.now() + 1),
          role: 'rejected',
          prompt: promptText,
          message: outcome.reason,
          createdAt: new Date().toISOString(),
        });
        return;
      }

      const applied = applyScenePatch(farm.id, outcome.patch);
      if (applied) {
        setWhatIfCacheL0(cacheKey, outcome.patch);
        appendWhatIfEntry(farm.id, {
          id: 'a-' + (Date.now() + 1),
          role: 'assistant',
          prompt: promptText,
          message: outcome.patch.summary,
          cacheTier: outcome.cacheTier,
          updatedZoneIds: outcome.patch.zones.map((z) => z.zone_id),
          alternativeRecommendations: outcome.patch.alternative_recommendations,
          createdAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      appendWhatIfEntry(farm.id, {
        id: 'e-' + (Date.now() + 1),
        role: 'error',
        prompt: promptText,
        message:
          err instanceof Error
            ? err.message
            : 'Gagal memproses simulasi What-If.',
        createdAt: new Date().toISOString(),
      });
    } finally {
      setIsRunningWhatIf(false);
      setWhatIfStep(null);
    }
  };

  const handleApplyAlternativeCrop = (zoneId: ZoneId, crop: PlantedCrop) => {
    swapZoneAlternative(farm.id, zoneId, crop);
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[#DCE9C0]/55 text-[#1F241D]">
      {/* ================= TOP BAR (Seimbang & Lebar Nyaman) ================= */}
      <header className="shrink-0 z-40 border-b border-[#C5D5B8] bg-[#FAFBF5]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1720px] flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6 lg:px-7">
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
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE2D7] bg-[#EAEFE4] px-3.5 py-1.5 text-xs font-semibold text-[#2E3629] transition-colors hover:bg-[#DFE7D6]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#325711]" />
              <span>Ubah Lahan</span>
            </Link>
          </div>

          {/* Center: Ringkasan Lahan Aktif + 1 Badge Transparansi */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#DCE2D7] bg-white px-3.5 py-1.5 text-xs font-medium text-[#2E3629]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#325711]" />
              <span className="max-w-[200px] truncate font-bold text-[#1F241D] sm:max-w-[280px]">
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

            <span className="hidden rounded-full border border-[#DCE2D7] bg-[#F3F6EE] px-3 py-1 font-mono text-[11px] font-semibold text-[#4E5B46] xl:inline-flex">
              Skenario Validasi/Simulasi
            </span>
          </div>

          {/* Right: Export Decision Brief */}
          <button
            type="button"
            onClick={handleOpenBriefModal}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#325711] px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-[#27460D] active:scale-[0.98] cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Export Decision Brief</span>
          </button>
        </div>
      </header>

      {/* ================= MAIN STAGE 2 (1-Screen Lock + Breathing Margin Nyaman) ================= */}
      <main className="mx-auto flex min-h-0 w-full max-w-[1720px] flex-1 flex-col px-4 py-3.5 sm:px-6 lg:px-7 lg:py-0">
        {analyzeError && (
          <div className="mb-2.5 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#991B1B] lg:mt-3 lg:mb-0">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#DC2626]" />
              <span>{analyzeError}</span>
            </div>
            <button
              type="button"
              onClick={handleApplyFallbackScene}
              className="rounded-full bg-[#991B1B] px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#7F1D1D] cursor-pointer"
            >
              Gunakan Snapshot Fallback Demo
            </button>
          </div>
        )}

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
          <section className="relative flex min-h-[480px] min-w-0 flex-col overflow-hidden rounded-3xl border border-[#C8D6BC] bg-[#E7F0DF] shadow-sm lg:col-span-8 lg:my-3.5 lg:min-h-0">
            <div className="relative min-h-0 flex-1">
              <TerrainDiorama3D
                ref={dioramaRef}
                farm={farm}
                sceneState={activeScene}
                selectedZoneId={activeZone.zone_code}
                activeLayer={activeLayer}
                showSoilLayers={showSoilLayers}
                soilDepth={soilDepth}
                onSelectZone={(id) => setSelectedZoneId(id)}
              />

              <div className="pointer-events-none absolute inset-x-3.5 top-3.5 z-20 flex flex-wrap items-center justify-between gap-2">
                <div className="pointer-events-auto inline-flex flex-wrap items-center gap-1 rounded-full border border-[#C8D6BC] bg-[#FAFBF5]/95 p-1 shadow-sm">
                  {LAYER_TABS.map((tab) => {
                    const isActive = activeLayer === tab.id;
                    const tabClass = cx(
                      'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                      isActive
                        ? 'bg-[#325711] text-white shadow-xs'
                        : 'text-[#4E5B46] hover:text-[#1F241D]'
                    );
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveLayer(tab.id)}
                        className={tabClass}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => void handleAnalyzePlan()}
                  className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-[#325711] px-4 py-2 text-xs font-semibold text-white shadow-md transition-all hover:bg-[#27460D] active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Menganalisis...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>
                        {activeScene ? 'Analisis Ulang' : 'Analyze & Plan'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Footer Kontrol 3D Terpadu */}
            <div className="shrink-0 border-t border-[#C8D6BC] bg-[#FAFBF5]/95 px-4 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                {/* Kontrol Lapisan Tanah + Depth Slider */}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowSoilLayers((prev) => !prev)}
                    className={
                      showSoilLayers
                        ? 'inline-flex items-center gap-1.5 rounded-full border border-[#325711] bg-[#325711] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer'
                        : 'inline-flex items-center gap-1.5 rounded-full border border-[#DCE2D7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#4E5B46] transition-colors hover:bg-[#EAEFE4] cursor-pointer'
                    }
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>Lapisan Tanah</span>
                  </button>

                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#2E3629]">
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
                    <span className="w-9 font-mono text-[11px] text-[#4E5B46] tabular-nums">
                      {soilDepth.toFixed(1)}m
                    </span>
                  </label>
                </div>

                {/* Preset Kamera */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => dioramaRef.current?.setTopView()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE2D7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2E3629] transition-colors hover:bg-[#EAEFE4] cursor-pointer"
                  >
                    <Compass className="h-3.5 w-3.5 text-[#325711]" />
                    <span>Tampilan Atas 2D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => dioramaRef.current?.resetCamera()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE2D7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2E3629] transition-colors hover:bg-[#EAEFE4] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-[#325711]" />
                    <span>Reset Kamera</span>
                  </button>
                </div>
              </div>

              {/* Strip Legenda Komoditas, Risiko (0-100) & Sumber Elevasi */}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#EAEFE4] pt-2 text-[11px] text-[#4E5B46]">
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

          {/* ================= KOLOM KANAN: PANEL ANALISIS (Scroll Independen Rapi) ================= */}
          <aside
            data-lenis-prevent
            className="panel-scroll flex min-h-0 min-w-0 flex-col gap-3.5 lg:col-span-4 lg:overflow-y-auto lg:py-3.5 lg:pr-1.5"
          >
            {/* Card 1: Ringkasan Analisis Cuaca & Pasar */}
            <div className="shrink-0 rounded-3xl border border-[#C8D6BC] bg-[#FAFBF5] p-4 shadow-sm">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CloudRain className="h-4 w-4 text-[#325711]" />
                  <h2 className="text-sm font-bold text-[#1F241D]">
                    Ringkasan Analisis Cuaca &amp; Pasar
                  </h2>
                </div>

                {isAnalyzing ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E7F0DF] px-2.5 py-0.5 text-[11px] font-semibold text-[#325711]">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Memproses...
                  </span>
                ) : activeScene ? (
                  <span className="rounded-full bg-[#E7F0DF] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#325711] tabular-nums">
                    Tervalidasi{analyzeLatencySec ? ' · ' + analyzeLatencySec + 's' : ''}
                  </span>
                ) : (
                  <span className="rounded-full bg-[#F3F6EE] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#5F6859]">
                    Siap Dianalisis
                  </span>
                )}
              </div>

              {isAnalyzing && analyzeStep ? (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#325711]">
                    {analyzeStep}
                  </p>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAEFE4]">
                    <div className="h-full w-2/3 animate-pulse rounded-full bg-[#325711]" />
                  </div>
                </div>
              ) : activeScene && analysisStats ? (
                <div className="space-y-2 text-xs text-[#4E5B46] animate-auth-fade-slide">
                  <div className="flex items-start gap-2">
                    <CloudRain className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#325711]" />
                    <p className="leading-relaxed">
                      <strong className="text-[#1F241D]">Sintesis:</strong>{' '}
                      {activeScene.summary}
                    </p>
                  </div>

                  <div className="flex items-start gap-2">
                    <TrendingUp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#325711]" />
                    <p className="leading-relaxed">
                      <strong className="text-[#1F241D]">Pasar:</strong>{' '}
                      {analysisStats.uniqueRising.length > 0
                        ? 'Tren menguat pada ' +
                        analysisStats.uniqueRising.join(', ') +
                        '; lainnya stabil.'
                        : 'Tren harga komoditas aktif terpantau stabil.'}
                    </p>
                  </div>

                  <div className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#325711]" />
                    <p className="leading-relaxed">
                      <strong className="text-[#1F241D]">Risiko:</strong>{' '}
                      {analysisStats.uniquePlantedCount} komoditas aktif ·{' '}
                      {analysisStats.highCount > 0
                        ? analysisStats.highCount + ' zona risiko tinggi'
                        : analysisStats.medCount > 0
                          ? analysisStats.medCount + ' zona risiko sedang'
                          : 'Seluruh zona risiko rendah'}{' '}
                      (Rev #{activeScene.revision}).
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 text-xs text-[#4E5B46]">
                  <div className="flex items-start gap-2">
                    <CloudRain className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#325711]" />
                    <p className="leading-relaxed">
                      <strong className="text-[#1F241D]">Konteks Musim:</strong>{' '}
                      Kelembapan <strong className="text-[#1F241D]">{moistureText}</strong> ·
                      elevasi rata-rata{' '}
                      <span className="font-mono font-semibold text-[#1F241D] tabular-nums">
                        {Math.round(farm.elevation_grid.avg_m)} mdpl
                      </span>
                      .
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <TrendingUp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#325711]" />
                    <p className="leading-relaxed">
                      <strong className="text-[#1F241D]">Tren Pasar:</strong> Tekan{' '}
                      <strong>Analyze &amp; Plan</strong> untuk menyintesis rekomendasi komoditas,
                      skor kesesuaian, dan risiko zona.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Card 2: Kenapa Zona Ini? */}
            <div className="shrink-0">
              <ZoneInspectorPanel
                farm={farm}
                activeZone={activeZone}
                zoneAI={activeZoneAI}
                onSelectZone={(id) => setSelectedZoneId(id)}
                onSwapAlternative={handleApplyAlternativeCrop}
              />
            </div>

            {/* Card 3: What-If Simulator */}
            <WhatIfSimulatorPanel
              farm={farm}
              activeScene={activeScene}
              selectedZoneId={activeZone.zone_code}
              history={whatIfHistory}
              isRunning={isRunningWhatIf}
              runningStep={whatIfStep}
              onSubmitPrompt={(prompt, forceRegenerate) =>
                void handleSubmitWhatIf(prompt, forceRegenerate)
              }
              onResetSimulation={() => resetWhatIfToBase(farm.id)}
              onApplyAlternative={handleApplyAlternativeCrop}
            />

            <p className="shrink-0 pb-1 text-center text-[11px] leading-snug text-[#6A7463]">
              <strong>Decision Support:</strong> Keputusan akhir sepenuhnya di tangan Anda (tanpa
              prediksi Rupiah, profit, hasil panen, jadwal tanam, maupun BEP).
            </p>
          </aside>
        </div>
      </main>

      <DecisionBriefModal
        isOpen={isBriefModalOpen}
        farm={farm}
        scene={activeScene}
        whatIfHistory={whatIfHistory}
        snapshotDataUrl={briefSnapshotUrl}
        activeLayerLabel={activeLayerLabel}
        isAnalyzing={isAnalyzing}
        onClose={() => setIsBriefModalOpen(false)}
        onRefreshSnapshot={handleRefreshSnapshot}
        onRunAnalyze={async () => {
          const nextScene = await handleAnalyzePlan();
          if (nextScene) {
            setTimeout(() => {
              handleRefreshSnapshot();
            }, 220);
          }
          return nextScene;
        }}
      />
    </div>
  );
}
