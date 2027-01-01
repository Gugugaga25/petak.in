'use client';

import { create } from 'zustand';
import {
  CROP_COLORS,
  MAX_FARMS_PER_ACCOUNT,
  type CropOption,
  type FarmRecord,
  type PlantedCrop,
  type ScenePatch,
  type SceneState,
  type ZoneId,
} from '@/types/scene';
import { createDefaultQuadAround } from '@/lib/geo/polygon';
import { buildSoilAndZoneProfiles } from '@/lib/api/farms';

export interface WhatIfChatEntry {
  id: string;
  role: 'user' | 'assistant' | 'rejected' | 'error';
  prompt: string;
  message: string;
  cacheTier?: 'l0_client' | 'l1_exact' | 'live';
  updatedZoneIds?: ZoneId[];
  alternativeRecommendations?: CropOption[];
  createdAt: string;
}

export interface WhatIfL0CacheEntry {
  patch: ScenePatch;
  cachedAt: string;
}

function createSeededDemoFarm(): FarmRecord {
  const polygon = createDefaultQuadAround(-6.7238, 107.0245, 108, 84);
  const grid = [
    [448, 441, 434, 427, 421],
    [443, 437, 430, 423, 417],
    [438, 431, 425, 419, 413],
    [432, 426, 420, 414, 409],
    [426, 420, 415, 410, 405],
  ];

  const elevationGrid = {
    source: 'demnas_offline' as const,
    source_label: 'DEMNAS ~8 m (pra-olahan)',
    min_m: 405,
    max_m: 448,
    avg_m: 425.2,
    slope_deg: 7.4,
    rows: 5,
    cols: 5,
    grid,
  };

  const { soilProfile, zones, totalAreaHa, centroid } = buildSoilAndZoneProfiles(
    polygon,
    '2x2',
    elevationGrid
  );

  return {
    id: 'farm_demo_01',
    name: 'Koperasi Tani Mekar Jaya - Blok Utara',
    address_query: 'Kec. Cipanas, Kab. Cianjur, Jawa Barat',
    boundary_polygon: polygon,
    centroid,
    area_hectares: totalAreaHa,
    elevation_source: 'demnas_offline',
    elevation_source_label: 'DEMNAS ~8 m (pra-olahan)',
    elevation_grid: elevationGrid,
    soil_profile: soilProfile,
    zone_count: 4,
    grid_layout: '2x2',
    selection_mode: 'manual',
    selected_crops: ['padi', 'cabai_rawit', 'jagung', 'tomat'],
    zones,
    is_seeded: true,
    dataset_version: 'v3.0-mvp',
    created_at: '2026-12-24T00:00:00.000Z',
    updated_at: '2026-12-24T00:00:00.000Z',
  };
}

interface FarmStoreState {
  farms: FarmRecord[];
  activeFarmId: string;
  selectedZoneId: ZoneId;
  baseSceneByFarm: Record<string, SceneState>;
  activeSceneByFarm: Record<string, SceneState>;
  snapshotsByFarm: Record<string, string>;
  whatIfHistoryByFarm: Record<string, WhatIfChatEntry[]>;
  whatIfCacheL0: Record<string, WhatIfL0CacheEntry>;
  addFarm: (farm: FarmRecord) => void;
  removeFarm: (farmId: string) => void;
  setActiveFarmId: (farmId: string) => void;
  setSelectedZoneId: (zoneId: ZoneId) => void;
  setAnalyzeScene: (farmId: string, scene: SceneState) => void;
  setFarmSnapshot: (farmId: string, dataUrl: string) => void;
  applyScenePatch: (farmId: string, patch: ScenePatch) => boolean;
  swapZoneAlternative: (
    farmId: string,
    zoneId: ZoneId,
    alternativeCrop: PlantedCrop
  ) => void;
  resetWhatIfToBase: (farmId: string) => void;
  appendWhatIfEntry: (farmId: string, entry: WhatIfChatEntry) => void;
  setWhatIfCacheL0: (cacheKey: string, patch: ScenePatch) => void;
  resetStore: () => void;
}

const initialSeedFarm = createSeededDemoFarm();

export const useFarmStore = create<FarmStoreState>((set, get) => ({
  farms: [initialSeedFarm],
  activeFarmId: initialSeedFarm.id,
  selectedZoneId: 'Z-A',
  baseSceneByFarm: {},
  activeSceneByFarm: {},
  snapshotsByFarm: {},
  whatIfHistoryByFarm: {},
  whatIfCacheL0: {},

  addFarm: (farm) => {
    const current = get().farms;
    if (current.length >= MAX_FARMS_PER_ACCOUNT) {
      throw new Error(
        `Kuota maksimal ${MAX_FARMS_PER_ACCOUNT} lahan per akun sudah tercapai.`
      );
    }
    set({
      farms: [farm, ...current],
      activeFarmId: farm.id,
      selectedZoneId: 'Z-A',
    });
  },

  removeFarm: (farmId) => {
    const remaining = get().farms.filter((f) => f.id !== farmId);
    const nextActive =
      get().activeFarmId === farmId ? remaining[0]?.id ?? '' : get().activeFarmId;
    const nextBase = { ...get().baseSceneByFarm };
    const nextScenes = { ...get().activeSceneByFarm };
    const nextSnapshots = { ...get().snapshotsByFarm };
    const nextHistory = { ...get().whatIfHistoryByFarm };
    delete nextBase[farmId];
    delete nextScenes[farmId];
    delete nextSnapshots[farmId];
    delete nextHistory[farmId];

    // Bersihkan cache L0 milik lahan yang dihapus (isolasi antar-lahan)
    const nextCache: Record<string, WhatIfL0CacheEntry> = {};
    for (const [k, v] of Object.entries(get().whatIfCacheL0)) {
      if (!k.startsWith(`${farmId}::`)) {
        nextCache[k] = v;
      }
    }

    set({
      farms: remaining,
      activeFarmId: nextActive,
      baseSceneByFarm: nextBase,
      activeSceneByFarm: nextScenes,
      snapshotsByFarm: nextSnapshots,
      whatIfHistoryByFarm: nextHistory,
      whatIfCacheL0: nextCache,
    });
  },

  setActiveFarmId: (farmId) =>
    set({ activeFarmId: farmId, selectedZoneId: 'Z-A' }),

  setSelectedZoneId: (zoneId) => set({ selectedZoneId: zoneId }),

  setAnalyzeScene: (farmId, scene) =>
    set((state) => ({
      baseSceneByFarm: { ...state.baseSceneByFarm, [farmId]: scene },
      activeSceneByFarm: { ...state.activeSceneByFarm, [farmId]: scene },
      whatIfHistoryByFarm: { ...state.whatIfHistoryByFarm, [farmId]: [] },
    })),

  setFarmSnapshot: (farmId, dataUrl) =>
    set((state) => ({
      snapshotsByFarm: { ...state.snapshotsByFarm, [farmId]: dataUrl },
    })),

  applyScenePatch: (farmId, patch) => {
    const current = get().activeSceneByFarm[farmId];
    if (!current) return false;
    if (patch.base_revision !== current.revision) return false;

    const patchMap = new Map(patch.zones.map((z) => [z.zone_id, z]));
    const mergedZones = current.zones.map(
      (zone) => patchMap.get(zone.zone_id) ?? zone
    );

    const updatedScene: SceneState = {
      ...current,
      revision: current.revision + 1,
      summary: patch.summary,
      assumptions: patch.assumptions,
      zones: mergedZones,
    };

    set((state) => ({
      activeSceneByFarm: {
        ...state.activeSceneByFarm,
        [farmId]: updatedScene,
      },
    }));
    return true;
  },

  swapZoneAlternative: (farmId, zoneId, alternativeCrop) => {
    const current = get().activeSceneByFarm[farmId];
    if (!current) return;

    const updatedZones = current.zones.map((zone) => {
      if (zone.zone_id !== zoneId) return zone;
      const chosen = zone.alternatives.find((a) => a.crop === alternativeCrop);
      if (!chosen) return zone;

      const remainingAlts = zone.alternatives.filter(
        (a) => a.crop !== alternativeCrop
      );

      // Kembalikan komoditas lama ke daftar alternatif (jika bukan 'kosong')
      const nextAlternatives: CropOption[] =
        zone.crop !== 'kosong' &&
          zone.market_trend &&
          zone.demand_level &&
          zone.suitability_score !== null &&
          zone.risk_score !== null
          ? [
            {
              crop: zone.crop,
              market_trend: zone.market_trend,
              demand_level: zone.demand_level,
              suitability_score: zone.suitability_score,
              risk_score: zone.risk_score,
              reasoning: zone.reasoning,
              warning_pin: zone.warning_pin ?? null,
            },
            ...remainingAlts,
          ]
          : remainingAlts;

      return {
        ...zone,
        crop: chosen.crop,
        color_hex: CROP_COLORS[chosen.crop],
        market_trend: chosen.market_trend,
        demand_level: chosen.demand_level,
        suitability_score: chosen.suitability_score,
        risk_score: chosen.risk_score,
        reasoning: chosen.reasoning,
        warning_pin: chosen.warning_pin ?? null,
        alternatives: nextAlternatives,
      };
    });

    const updatedScene: SceneState = {
      ...current,
      revision: current.revision + 1,
      assumptions: [
        ...current.assumptions.filter(
          (a) => !a.startsWith(`Penyesuaian manual ${zoneId}:`)
        ),
        `Penyesuaian manual ${zoneId}: ditukar ke ${alternativeCrop.replace('_', ' ')}`,
      ],
      zones: updatedZones,
    };

    set((state) => ({
      activeSceneByFarm: {
        ...state.activeSceneByFarm,
        [farmId]: updatedScene,
      },
    }));
  },

  resetWhatIfToBase: (farmId) => {
    const base = get().baseSceneByFarm[farmId];
    if (!base) return;
    set((state) => ({
      activeSceneByFarm: { ...state.activeSceneByFarm, [farmId]: base },
      whatIfHistoryByFarm: { ...state.whatIfHistoryByFarm, [farmId]: [] },
    }));
  },

  appendWhatIfEntry: (farmId, entry) =>
    set((state) => ({
      whatIfHistoryByFarm: {
        ...state.whatIfHistoryByFarm,
        [farmId]: [...(state.whatIfHistoryByFarm[farmId] ?? []), entry],
      },
    })),

  setWhatIfCacheL0: (cacheKey, patch) =>
    set((state) => ({
      whatIfCacheL0: {
        ...state.whatIfCacheL0,
        [cacheKey]: { patch, cachedAt: new Date().toISOString() },
      },
    })),

  resetStore: () => {
    const freshSeed = createSeededDemoFarm();
    set({
      farms: [freshSeed],
      activeFarmId: freshSeed.id,
      selectedZoneId: 'Z-A',
      baseSceneByFarm: {},
      activeSceneByFarm: {},
      snapshotsByFarm: {},
      whatIfHistoryByFarm: {},
      whatIfCacheL0: {},
    });
  },
}));
