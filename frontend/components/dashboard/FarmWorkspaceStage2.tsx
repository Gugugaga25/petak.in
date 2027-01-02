'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  AlertTriangle,
  Box,
  Camera,
  Crosshair,
  Droplets,
  Layers,
  LayoutGrid,
  Loader2,
  LogOut,
  Maximize2,
  Minimize2,
  Mountain,
  User,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import PetakLogo from '@/components/PetakLogo';
import ZoneInspectorPanel from '@/components/panels/ZoneInspectorPanel';
import WhatIfSimulatorPanel from '@/components/panels/WhatIfSimulatorPanel';
import {
  MAX_FARMS_PER_ACCOUNT,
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
      <div className="flex h-full min-h-[380px] w-full flex-col items-center justify-center gap-3 rounded-3xl bg-[#E1ECD4] text-[#4E5B46]">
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

const LAYER_TABS: Array<{
  id: SpatialLayerMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
    { id: 'komoditas', label: 'Komoditas', icon: Layers },
    { id: 'elevasi', label: 'Elevasi (mdpl)', icon: Mountain },
    { id: 'kelembapan', label: 'Kelembapan', icon: Droplets },
    { id: 'drainase', label: 'Drainase', icon: Waves },
  ];

const LEGEND_BY_LAYER: Record<
  SpatialLayerMode,
  Array<{ label: string; color: string }>
> = {
  komoditas: [
    { label: 'Sangat Sesuai', color: '#2E7D20' },
    { label: 'Sesuai', color: '#7BB634' },
    { label: 'Cukup Sesuai', color: '#E2C32B' },
    { label: 'Kurang Sesuai', color: '#E88326' },
    { label: 'Berisiko Tinggi', color: '#DC2626' },
  ],
  elevasi: [
    { label: 'Rendah', color: '#6CA843' },
    { label: 'Menengah', color: '#D2BE49' },
    { label: 'Tinggi', color: '#CF7E3B' },
  ],
  kelembapan: [
    { label: 'Tinggi', color: '#3483A8' },
    { label: 'Sedang', color: '#5FA579' },
    { label: 'Rendah', color: '#CFA558' },
  ],
  drainase: [
    { label: 'Baik (≥75)', color: '#4E943B' },
    { label: 'Sedang (60–74)', color: '#C9A33A' },
    { label: 'Lambat (<60)', color: '#C9623B' },
  ],
};

const EMPTY_HISTORY: WhatIfChatEntry[] = [];

interface FarmWorkspaceStage2Props {
  farm: FarmRecord;
}

export default function FarmWorkspaceStage2({
  farm,
}: FarmWorkspaceStage2Props) {
  const dioramaRef = useRef<TerrainDioramaHandle | null>(null);
  const viewportContainerRef = useRef<HTMLDivElement | null>(null);
  const workspaceRowRef = useRef<HTMLDivElement | null>(null);

  const farmsCount = useFarmStore((s) => s.farms.length);
  const selectedZoneId = useFarmStore((s) => s.selectedZoneId);
  const setSelectedZoneId = useFarmStore((s) => s.setSelectedZoneId);
  const activeScene = useFarmStore((s) => s.activeSceneByFarm[farm.id] ?? null);
  const whatIfHistory = useFarmStore(
    (s) => s.whatIfHistoryByFarm[farm.id] ?? EMPTY_HISTORY
  );
  const whatIfCacheL0 = useFarmStore((s) => s.whatIfCacheL0);
  const setAnalyzeScene = useFarmStore((s) => s.setAnalyzeScene);
  const setFarmSnapshot = useFarmStore((s) => s.setFarmSnapshot);
  const applyScenePatch = useFarmStore((s) => s.applyScenePatch);
  const swapZoneAlternative = useFarmStore((s) => s.swapZoneAlternative);
  const resetWhatIfToBase = useFarmStore((s) => s.resetWhatIfToBase);
  const appendWhatIfEntry = useFarmStore((s) => s.appendWhatIfEntry);
  const setWhatIfCacheL0 = useFarmStore((s) => s.setWhatIfCacheL0);
  const resetStore = useFarmStore((s) => s.resetStore);

  const [activeLayer, setActiveLayer] = useState<SpatialLayerMode>('komoditas');
  const [isWhatIfOpen, setIsWhatIfOpen] = useState(false);
  const [showSoilLayers, setShowSoilLayers] = useState(true);
  const [soilDepth, setSoilDepth] = useState(0.9);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [base3DWidth, setBase3DWidth] = useState<number | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeStep, setAnalyzeStep] = useState<string | null>(null);
  const [analyzeLatencySec, setAnalyzeLatencySec] = useState<number | null>(
    null
  );
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const [isRunningWhatIf, setIsRunningWhatIf] = useState(false);
  const [whatIfStep, setWhatIfStep] = useState<string | null>(null);
  const [isBriefModalOpen, setIsBriefModalOpen] = useState(false);
  const [isRetakingSnapshot, setIsRetakingSnapshot] = useState(false);
  const [briefSnapshotUrl, setBriefSnapshotUrl] = useState<string | null>(null);
  const [snapshotNotice, setSnapshotNotice] = useState<string | null>(null);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const el = workspaceRowRef.current;
    if (!el) return;

    const updateBaseWidth = () => {
      if (window.innerWidth < 1024 || document.fullscreenElement) {
        setBase3DWidth(null);
        return;
      }
      const rowWidth = el.clientWidth;
      const inspectorWidth = window.innerWidth >= 1280 ? 440 : 400;
      const nextWidth = Math.max(480, Math.round(rowWidth - inspectorWidth - 20));
      setBase3DWidth((prev) => (prev === nextWidth ? prev : nextWidth));
    };

    updateBaseWidth();
    const observer = new ResizeObserver(updateBaseWidth);
    observer.observe(el);
    window.addEventListener('resize', updateBaseWidth);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateBaseWidth);
    };
  }, [isFullscreen]);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && viewportContainerRef.current) {
        await viewportContainerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Abaikan jika browser membatasi fullscreen
    }
  };

  const activeLayerLabel = useMemo(
    () =>
      LAYER_TABS.find((t) => t.id === activeLayer)?.label ?? 'Komoditas',
    [activeLayer]
  );

  const activeLegend = LEGEND_BY_LAYER[activeLayer];

  const handleRefreshSnapshot = () => {
    const dataUrl = dioramaRef.current?.captureSnapshot() ?? null;
    setBriefSnapshotUrl(dataUrl);
    if (dataUrl) {
      setFarmSnapshot(farm.id, dataUrl);
    }
    return dataUrl;
  };

  const handleOpenBriefModal = () => {
    setIsRetakingSnapshot(false);
    setSnapshotNotice(null);
    handleRefreshSnapshot();
    setIsBriefModalOpen(true);
  };

  const handleStartRetakeSnapshot = () => {
    setIsBriefModalOpen(false);
    setIsRetakingSnapshot(true);
  };

  const handleConfirmRetakeSnapshot = () => {
    const captured = handleRefreshSnapshot();
    setIsRetakingSnapshot(false);
    setSnapshotNotice(captured ? 'Diperbarui' : null);
    setIsBriefModalOpen(true);
  };

  const handleCancelRetakeSnapshot = () => {
    setIsRetakingSnapshot(false);
    setIsBriefModalOpen(true);
  };

  // Simpan cuplikan 3D WebGL otomatis ke store agar tampil pada kartu di halaman Lahan Tersimpan
  useEffect(() => {
    const delayMs = activeScene ? 360 : 850;
    const timer = window.setTimeout(() => {
      const dataUrl = dioramaRef.current?.captureSnapshot();
      if (dataUrl) {
        setFarmSnapshot(farm.id, dataUrl);
      }
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [farm.id, activeScene, activeLayer, setFarmSnapshot]);

  const activeZone = useMemo(
    () => farm.zones.find((z) => z.zone_code === selectedZoneId) ?? farm.zones[0],
    [farm.zones, selectedZoneId]
  );

  const activeZoneAI = useMemo(
    () => activeScene?.zones.find((z) => z.zone_id === activeZone.zone_code),
    [activeScene, activeZone.zone_code]
  );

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
    <div className="flex min-h-screen flex-col bg-[#F2F5ED] text-[#1D2C11] lg:h-screen lg:overflow-hidden">
      {/* ================= TOP BAR MINIMALIS ================= */}
      <header className="z-40 shrink-0 border-b border-[#E3E9DC] bg-[#FAFBF7]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1760px] items-center justify-between px-6 py-2.5 sm:px-7 sm:py-3 lg:px-8">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center transition-transform duration-200 hover:scale-[1.02]"
          >
            <PetakLogo
              iconClassName="h-6 w-auto"
              textClassName="text-[20px]"
            />
          </Link>

          {/* Pojok Kanan Atas: Icon User + Hover Menu */}
          <div className="group relative">
            <button
              type="button"
              aria-label="Menu akun"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DDE5D5] bg-white text-[#2D5512] shadow-[0_2px_10px_-2px_rgba(34,58,16,0.08)] transition-all group-hover:border-[#2D5512]/40 group-hover:bg-[#EEF3E6] cursor-pointer"
            >
              <User className="h-4 w-4" />
            </button>

            <div className="invisible pointer-events-none absolute right-0 top-full w-60 pt-2 opacity-0 transition-all duration-150 group-hover:visible group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:visible group-focus-within:pointer-events-auto group-focus-within:opacity-100">
              <div className="overflow-hidden rounded-2xl border border-[#E3E9DC] bg-white p-1.5 shadow-[0_12px_28px_-6px_rgba(29,44,17,0.16)]">
                <Link
                  href="/dashboard/lahan"
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#1D2C11] transition-colors hover:bg-[#EEF3E6] hover:text-[#2D5512]"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Box className="h-4 w-4 text-[#2D5512]" />
                    <span>Lahan Tersimpan</span>
                  </span>
                  <span className="rounded-full bg-[#EEF4E5] px-2 py-0.5 font-mono text-[10.5px] font-bold text-[#2D5512] tabular-nums">
                    {farmsCount}/{MAX_FARMS_PER_ACCOUNT}
                  </span>
                </Link>
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#1D2C11] transition-colors hover:bg-[#EEF3E6] hover:text-[#2D5512]"
                >
                  <LayoutGrid className="h-4 w-4 text-[#2D5512]" />
                  <span>Setup Lahan Baru</span>
                </Link>
                <div className="my-1 border-t border-[#EDF1E8]" />
                <Link
                  href="/sign-in"
                  onClick={() => resetStore()}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ================= MAIN WORKSPACE ================= */}
      <main className="mx-auto flex min-h-0 w-full max-w-[1760px] flex-1 flex-col gap-3 px-6 py-4 sm:px-7 sm:py-5 lg:px-8">
        {analyzeError && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-2 text-xs text-[#991B1B]">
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

        <div
          ref={workspaceRowRef}
          className="flex min-h-0 flex-1 flex-col lg:flex-row"
        >
          {/* ================= KOLOM 1: VIEWPORT 3D (MENGIKUTI SLIDE PANEL DENGAN 60 FPS SMOOTH) ================= */}
          <section className="flex min-h-[500px] min-w-0 flex-1 flex-col lg:min-h-0">
            <div
              ref={viewportContainerRef}
              className="relative min-h-[460px] flex-1 overflow-hidden rounded-3xl bg-[#DCE8CA] shadow-[0_6px_24px_-6px_rgba(34,58,16,0.12)]"
            >
              <TerrainDiorama3D
                ref={dioramaRef}
                farm={farm}
                sceneState={activeScene}
                selectedZoneId={activeZone.zone_code}
                activeLayer={activeLayer}
                showSoilLayers={showSoilLayers}
                soilDepth={soilDepth}
                stableCanvasWidth={isFullscreen ? null : base3DWidth}
                isCompactViewport={
                  isWhatIfOpen && !isFullscreen && base3DWidth !== null
                }
                onSelectZone={(id) => setSelectedZoneId(id)}
              />

              {/* Floating Top Bar di Dalam Peta */}
              <div className="pointer-events-none absolute left-4 right-4 top-4 z-20 flex flex-wrap items-center justify-between gap-2">
                <div
                  className={cx(
                    'pointer-events-auto inline-flex flex-nowrap items-center overflow-x-auto rounded-2xl bg-white/55 p-1 shadow-[0_8px_24px_-6px_rgba(29,44,17,0.14)] backdrop-blur-md',
                    isWhatIfOpen ? 'gap-0.5' : 'gap-1'
                  )}
                >
                  {LAYER_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeLayer === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        title={tab.label}
                        onClick={() => setActiveLayer(tab.id)}
                        className={cx(
                          'inline-flex shrink-0 items-center whitespace-nowrap rounded-xl font-semibold transition-all cursor-pointer',
                          isWhatIfOpen
                            ? 'gap-1 px-2.5 py-1.5 text-[11px]'
                            : 'gap-1.5 px-3.5 py-1.5 text-xs',
                          isActive
                            ? 'bg-[#2D5512]/95 text-white shadow-sm'
                            : 'text-[#243419] hover:bg-white/60 hover:text-[#1D2C11]'
                        )}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Analyze & Plan Button: morph halus jadi bulat petir saat panel PANDU terbuka */}
                <button
                  type="button"
                  disabled={isAnalyzing}
                  title={isAnalyzing ? 'Menganalisis...' : 'Mulai Analisis'}
                  aria-label={isAnalyzing ? 'Menganalisis...' : 'Mulai Analisis'}
                  onClick={() => void handleAnalyzePlan()}
                  className={cx(
                    'group pointer-events-auto inline-flex h-9 shrink-0 items-center justify-center rounded-full bg-[#2D5512]/88 text-xs font-bold tracking-tight text-white backdrop-blur-md transition-[width,padding,transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[#23430D]/95 active:translate-y-0 active:scale-[0.98] disabled:opacity-60 cursor-pointer',
                    isWhatIfOpen ? 'ml-auto w-9 px-0' : 'px-4',
                    !isAnalyzing && 'animate-analyze-glow'
                  )}
                >
                  {isAnalyzing ? (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                  ) : (
                    <Zap
                      className={cx(
                        'shrink-0 text-[#C8F169] transition-all duration-300',
                        isWhatIfOpen ? 'h-4 w-4' : 'h-3.5 w-3.5'
                      )}
                    />
                  )}
                  <span
                    className={cx(
                      'overflow-hidden whitespace-nowrap transition-[max-width,opacity,margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                      isWhatIfOpen
                        ? 'ml-0 max-w-0 opacity-0'
                        : 'ml-1.5 max-w-[120px] opacity-100'
                    )}
                  >
                    {isAnalyzing ? 'Menganalisis...' : 'Mulai Analisis'}
                  </span>
                </button>
              </div>

              {/* Floating Progress Banner saat Analisis berjalan */}
              {isAnalyzing && analyzeStep && (
                <div className="pointer-events-none absolute left-1/2 top-16 z-20 -translate-x-1/2 rounded-full bg-white/70 px-4 py-1.5 text-xs font-semibold text-[#2D5512] shadow-[0_8px_24px_-6px_rgba(29,44,17,0.16)] backdrop-blur-md">
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    {analyzeStep}
                  </span>
                </div>
              )}

              {/* Mode Ambil Ulang Foto 3D untuk Decision Brief */}
              {isRetakingSnapshot && (
                <div className="absolute left-1/2 top-16 z-30 flex max-w-[calc(100%-2rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-[#B9CFA0] bg-[#FAFBF7]/95 px-4 py-2.5 shadow-[0_14px_34px_-8px_rgba(29,44,17,0.28)] backdrop-blur-md animate-auth-fade-slide">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#1D2C11]">
                    <Camera className="h-4 w-4 shrink-0 text-[#2D5512]" />
                    <span>
                      Putar / zoom peta 3D ke sudut yang diinginkan
                    </span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleConfirmRetakeSnapshot}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#2D5512] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#23430D] cursor-pointer"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      <span>Ambil Foto 3D</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelRetakeSnapshot}
                      className="rounded-full border border-[#DCE5D5] bg-white px-3 py-1.5 text-xs font-semibold text-[#4E5B46] transition-colors hover:bg-[#EEF3E6] cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              )}

              {/* Floating Vertical Toolbar Kanan */}
              <div className="absolute right-4 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-1.5 rounded-2xl bg-white/55 p-1.5 shadow-[0_8px_24px_-6px_rgba(29,44,17,0.14)] backdrop-blur-md">
                <button
                  type="button"
                  title="Sudut Isometrik 3D"
                  aria-label="Sudut Isometrik 3D"
                  onClick={() => dioramaRef.current?.setIsometricView()}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[#243419] transition-colors hover:bg-white/70 hover:text-[#2D5512] cursor-pointer"
                >
                  <Box className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title={
                    showSoilLayers
                      ? 'Sembunyikan Lapisan Tanah'
                      : 'Tampilkan Lapisan Tanah'
                  }
                  aria-label="Toggle Lapisan Tanah"
                  onClick={() => setShowSoilLayers((prev) => !prev)}
                  className={cx(
                    'flex h-9 w-9 items-center justify-center rounded-xl transition-colors cursor-pointer',
                    showSoilLayers
                      ? 'bg-[#2D5512]/95 text-white shadow-xs'
                      : 'text-[#243419] hover:bg-white/70 hover:text-[#2D5512]'
                  )}
                >
                  <Layers className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title={isFullscreen ? 'Keluar Fullscreen' : 'Fullscreen Peta'}
                  aria-label="Toggle Fullscreen"
                  onClick={() => void handleToggleFullscreen()}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[#243419] transition-colors hover:bg-white/70 hover:text-[#2D5512] cursor-pointer"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  title={`Fokus ke ${activeZone.zone_code}`}
                  aria-label="Fokus ke zona terpilih"
                  onClick={() =>
                    dioramaRef.current?.focusZone(activeZone.zone_code)
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[#243419] transition-colors hover:bg-white/70 hover:text-[#2D5512] cursor-pointer"
                >
                  <Crosshair className="h-4 w-4" />
                </button>
              </div>

              {/* Floating Bottom Controls di dalam canvas */}
              <div className="pointer-events-none absolute inset-x-4 bottom-4 z-20 flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full bg-white/55 px-4 py-2 shadow-[0_8px_24px_-6px_rgba(29,44,17,0.14)] backdrop-blur-md">
                    <Layers className="h-3.5 w-3.5 text-[#2D5512]" />
                    <span className="text-xs font-semibold text-[#1D2C11]">
                      Kedalaman
                    </span>
                    <input
                      type="range"
                      min={0.45}
                      max={2.0}
                      step={0.05}
                      value={soilDepth}
                      disabled={!showSoilLayers}
                      onChange={(e) => setSoilDepth(Number(e.target.value))}
                      className="h-1.5 w-24 cursor-pointer accent-[#2D5512] disabled:opacity-40"
                    />
                    <span className="min-w-[38px] text-xs font-semibold text-[#3C4B32] tabular-nums">
                      {soilDepth.toFixed(1)} m
                    </span>
                  </div>

                  <div className="pointer-events-auto flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => dioramaRef.current?.setTopView()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/55 px-3.5 py-2 text-xs font-semibold text-[#1D2C11] shadow-[0_8px_24px_-6px_rgba(29,44,17,0.14)] backdrop-blur-md transition-colors hover:bg-white/80 cursor-pointer"
                    >
                      <Mountain className="h-3.5 w-3.5 text-[#2D5512]" />
                      <span>Tampilan Atas (2D)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => dioramaRef.current?.resetCamera()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/55 px-3.5 py-2 text-xs font-semibold text-[#1D2C11] shadow-[0_8px_24px_-6px_rgba(29,44,17,0.14)] backdrop-blur-md transition-colors hover:bg-white/80 cursor-pointer"
                    >
                      <Camera className="h-3.5 w-3.5 text-[#2D5512]" />
                      <span>Reset Kamera</span>
                    </button>
                  </div>
                </div>

                {/* Strip Legenda Dinamis */}
                <div className="pointer-events-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-2xl bg-white/55 px-4 py-2 text-[11.5px] font-medium text-[#243419] shadow-[0_8px_24px_-6px_rgba(29,44,17,0.14)] backdrop-blur-md">
                  {activeLegend.map((item) => (
                    <span
                      key={item.label}
                      className="inline-flex items-center gap-1.5"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span>{item.label}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* ================= KOLOM 2: ANALISIS ZONA (LEBAR BERSIH 400–440px, TANPA TERPOTONG PADDING) ================= */}
          <aside className="mt-5 flex min-h-0 min-w-0 shrink-0 flex-col lg:ml-5 lg:mt-0 lg:w-[400px] xl:w-[440px]">
            <div
              data-lenis-prevent
              className="panel-scroll min-h-0 flex-1 lg:overflow-y-auto lg:pr-1"
            >
              <ZoneInspectorPanel
                farm={farm}
                activeScene={activeScene}
                activeZone={activeZone}
                zoneAI={activeZoneAI}
                analyzeLatencySec={analyzeLatencySec}
                onSelectZone={(id) => setSelectedZoneId(id)}
                onSwapAlternative={handleApplyAlternativeCrop}
                onExportBrief={handleOpenBriefModal}
              />
            </div>
          </aside>

          {/* ================= KOLOM 3: DISKUSI DENGAN PANDU (SLIDE HALUS TANPA REFLOW) ================= */}
          <aside
            role="dialog"
            aria-label="Diskusi dengan PANDU"
            aria-hidden={!isWhatIfOpen}
            className={cx(
              'flex min-w-0 shrink-0 flex-col overflow-hidden transition-[width,margin,opacity,max-height] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[width,opacity] lg:min-h-0',
              isWhatIfOpen
                ? 'mt-5 max-h-[600px] opacity-100 lg:ml-5 lg:mt-0 lg:max-h-none lg:w-[340px] xl:w-[360px]'
                : 'pointer-events-none max-h-0 opacity-0 lg:ml-0 lg:max-h-none lg:w-0'
            )}
          >
            <div
              className={cx(
                'flex h-full min-h-[420px] w-full shrink-0 flex-1 flex-col transition-transform duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform lg:min-h-0 lg:w-[340px] xl:w-[360px]',
                isWhatIfOpen ? 'translate-x-0' : 'translate-x-5'
              )}
            >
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
                onClose={() => setIsWhatIfOpen(false)}
              />
            </div>
          </aside>
        </div>
      </main>

      {/* Floating Round Trigger Button PANDU + Hover-only Compact Tooltip */}
      <div className="fixed bottom-6 right-6 z-50 flex items-center">
        <button
          type="button"
          onClick={() => setIsWhatIfOpen((prev) => !prev)}
          aria-label={
            isWhatIfOpen ? 'Tutup diskusi PANDU' : 'Diskusi dengan PANDU'
          }
          className="peer relative flex h-14 w-14 items-center justify-center rounded-full border border-[#DCE5D5] bg-white shadow-[0_12px_28px_-6px_rgba(29,44,17,0.28)] transition-all duration-200 hover:scale-105 hover:border-[#2D5512]/50 hover:shadow-[0_16px_34px_-8px_rgba(29,44,17,0.34)] active:scale-95 cursor-pointer"
        >
          {isWhatIfOpen ? (
            <X className="h-5 w-5 text-[#2D5512]" />
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src="/logo%20petak.in.svg"
              alt="PANDU"
              className="h-8 w-8 object-contain"
            />
          )}
          {!isWhatIfOpen && whatIfHistory.length > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#2D5512] px-1 text-[10px] font-bold text-white shadow-sm tabular-nums">
              {whatIfHistory.length}
            </span>
          )}
        </button>

        <div
          role="tooltip"
          className="pointer-events-none absolute right-full mr-3 flex items-center gap-2 whitespace-nowrap rounded-full border border-[#DCE5D5] bg-white/95 px-3 py-1.5 text-[11.5px] font-semibold tracking-tight text-[#1D2C11] shadow-[0_8px_22px_-6px_rgba(29,44,17,0.22)] backdrop-blur-md opacity-0 translate-x-1.5 scale-95 transition-all duration-200 ease-out peer-hover:translate-x-0 peer-hover:scale-100 peer-hover:opacity-100"
        >
          <span
            className={cx(
              'h-1.5 w-1.5 shrink-0 rounded-full',
              isWhatIfOpen ? 'bg-[#7A8772]' : 'bg-[#4E943B]'
            )}
          />
          <span>{isWhatIfOpen ? 'Tutup PANDU' : 'Diskusi dengan PANDU'}</span>
          <span
            aria-hidden="true"
            className="absolute -right-1 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 border-r border-t border-[#DCE5D5] bg-white/95"
          />
        </div>
      </div>

      <DecisionBriefModal
        isOpen={isBriefModalOpen}
        farm={farm}
        scene={activeScene}
        whatIfHistory={whatIfHistory}
        snapshotDataUrl={briefSnapshotUrl}
        snapshotNotice={snapshotNotice}
        activeLayerLabel={activeLayerLabel}
        isAnalyzing={isAnalyzing}
        onClose={() => {
          setIsBriefModalOpen(false);
          setSnapshotNotice(null);
        }}
        onStartRetakeSnapshot={handleStartRetakeSnapshot}
        onRunAnalyze={async () => {
          const nextScene = await handleAnalyzePlan();
          if (nextScene) {
            setTimeout(() => {
              handleRefreshSnapshot();
              setSnapshotNotice('Diperbarui');
            }, 220);
          }
          return nextScene;
        }}
      />
    </div>
  );
}