'use client';

import { create } from 'zustand';
import {
  MAX_FARMS_PER_ACCOUNT,
  type FarmRecord,
  type SceneState,
  type ZoneId,
} from '@/types/scene';
import { createDefaultQuadAround } from '@/lib/geo/polygon';
import { buildSoilAndZoneProfiles } from '@/lib/api/farms';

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
  activeSceneByFarm: Record<string, SceneState>;
  whatIfCacheL0: Record<string, unknown>;
  addFarm: (farm: FarmRecord) => void;
  removeFarm: (farmId: string) => void;
  setActiveFarmId: (farmId: string) => void;
  setSelectedZoneId: (zoneId: ZoneId) => void;
  resetStore: () => void;
}

const initialSeedFarm = createSeededDemoFarm();

export const useFarmStore = create<FarmStoreState>((set, get) => ({
  farms: [initialSeedFarm],
  activeFarmId: initialSeedFarm.id,
  selectedZoneId: 'Z-A',
  activeSceneByFarm: {},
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
    const nextScenes = { ...get().activeSceneByFarm };
    delete nextScenes[farmId];
    set({
      farms: remaining,
      activeFarmId: nextActive,
      activeSceneByFarm: nextScenes,
    });
  },

  setActiveFarmId: (farmId) =>
    set({ activeFarmId: farmId, selectedZoneId: 'Z-A' }),

  setSelectedZoneId: (zoneId) => set({ selectedZoneId: zoneId }),

  resetStore: () => {
    const freshSeed = createSeededDemoFarm();
    set({
      farms: [freshSeed],
      activeFarmId: freshSeed.id,
      selectedZoneId: 'Z-A',
      activeSceneByFarm: {},
      whatIfCacheL0: {},
    });
  },
}));
