import type {
  CreateFarmRequest,
  ElevationGridData,
  FarmRecord,
  GeocodeResult,
  GridLayout,
  LatLngPoint,
  Level,
  QuadPolygon,
  SoilProfile,
  ZonePhysicalProfile,
} from '@/types/scene';
import {
  computeCentroid,
  computePolygonAreaHectares,
  sampleGridPoints,
  subdivideQuadByLayout,
} from '@/lib/geo/polygon';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '') ?? '';

interface LocalSoilRefPoint {
  soil_ref_id: string;
  region_name: string;
  lat: number;
  lon: number;
  base_elevation_m: number;
  soil_texture: string;
  ph_level: number;
  organic_matter_pct: number;
  moisture_level: Level;
  drainage_score: number;
}

/**
 * Dataset referensi tanah lokal (mirror struktur `soil_reference_grid` PostGIS)
 * agar Stage 1 FE tetap hidup penuh saat backend belum dijalankan.
 */
const LOCAL_SOIL_REFERENCE_GRID: LocalSoilRefPoint[] = [
  {
    soil_ref_id: 'soil_ref_cipanas_01',
    region_name: 'Kec. Cipanas, Kab. Cianjur, Jawa Barat',
    lat: -6.7324,
    lon: 107.0412,
    base_elevation_m: 426,
    soil_texture: 'Andosol Lempung Berpasir',
    ph_level: 6.1,
    organic_matter_pct: 4.2,
    moisture_level: 'tinggi',
    drainage_score: 76,
  },
  {
    soil_ref_id: 'soil_ref_lembang_02',
    region_name: 'Kec. Lembang, Kab. Bandung Barat, Jawa Barat',
    lat: -6.8116,
    lon: 107.6175,
    base_elevation_m: 1185,
    soil_texture: 'Andosol Gembur Vulkanik',
    ph_level: 5.9,
    organic_matter_pct: 4.8,
    moisture_level: 'tinggi',
    drainage_score: 82,
  },
  {
    soil_ref_id: 'soil_ref_bogor_03',
    region_name: 'Kec. Dramaga, Kab. Bogor, Jawa Barat',
    lat: -6.5594,
    lon: 106.7263,
    base_elevation_m: 245,
    soil_texture: 'Latosol Lempung Liat',
    ph_level: 5.7,
    organic_matter_pct: 3.1,
    moisture_level: 'tinggi',
    drainage_score: 68,
  },
  {
    soil_ref_id: 'soil_ref_subang_04',
    region_name: 'Kec. Pagaden, Kab. Subang, Jawa Barat',
    lat: -6.4628,
    lon: 107.8114,
    base_elevation_m: 58,
    soil_texture: 'Aluvial Lempung Berliat',
    ph_level: 6.4,
    organic_matter_pct: 2.7,
    moisture_level: 'sedang',
    drainage_score: 62,
  },
  {
    soil_ref_id: 'soil_ref_garut_05',
    region_name: 'Kec. Cikajang, Kab. Garut, Jawa Barat',
    lat: -7.3614,
    lon: 107.7918,
    base_elevation_m: 1040,
    soil_texture: 'Andosol Berpasir',
    ph_level: 6.0,
    organic_matter_pct: 4.4,
    moisture_level: 'sedang',
    drainage_score: 84,
  },
  {
    soil_ref_id: 'soil_ref_magelang_06',
    region_name: 'Kec. Pakis, Kab. Magelang, Jawa Tengah',
    lat: -7.4562,
    lon: 110.3421,
    base_elevation_m: 690,
    soil_texture: 'Regosol Abu Vulkanik',
    ph_level: 6.3,
    organic_matter_pct: 3.5,
    moisture_level: 'sedang',
    drainage_score: 79,
  },
  {
    soil_ref_id: 'soil_ref_batu_07',
    region_name: 'Kec. Bumiaji, Kota Batu, Jawa Timur',
    lat: -7.8347,
    lon: 112.5364,
    base_elevation_m: 960,
    soil_texture: 'Andosol Lempung Subur',
    ph_level: 6.2,
    organic_matter_pct: 4.5,
    moisture_level: 'sedang',
    drainage_score: 81,
  },
  {
    soil_ref_id: 'soil_ref_pandeglang_08',
    region_name: 'Kec. Karangtanjung, Kab. Pandeglang, Banten',
    lat: -6.3105,
    lon: 106.1086,
    base_elevation_m: 315,
    soil_texture: 'Latosol Lempung Berdebu',
    ph_level: 5.8,
    organic_matter_pct: 3.3,
    moisture_level: 'tinggi',
    drainage_score: 71,
  },
];

const DEFAULT_SOIL_STRATA = [
  {
    layer_name: 'Lapisan Olah (Topsoil)',
    depth_cm: '0–25 cm',
    color_hex: '#6B4E2E',
    description: 'Kaya bahan organik dan zona perakaran aktif',
  },
  {
    layer_name: 'Subsoil Atas',
    depth_cm: '25–60 cm',
    color_hex: '#8C663E',
    description: 'Zona akumulasi mineral dan simpanan kelembapan',
  },
  {
    layer_name: 'Subsoil Dalam',
    depth_cm: '60–110 cm',
    color_hex: '#A88459',
    description: 'Lapisan transisi pengatur laju drainase vertikal',
  },
  {
    layer_name: 'Batuan Induk Lapuk',
    depth_cm: '> 110 cm',
    color_hex: '#C4A882',
    description: 'Strata dasar penopang kontur topografi lahan',
  },
];

function findNearestSoilRef(lat: number, lon: number): LocalSoilRefPoint {
  let nearest = LOCAL_SOIL_REFERENCE_GRID[0];
  let bestDist = Number.POSITIVE_INFINITY;

  for (const ref of LOCAL_SOIL_REFERENCE_GRID) {
    const dLat = ref.lat - lat;
    const dLon = ref.lon - lon;
    const distSq = dLat * dLat + dLon * dLon;
    if (distSq < bestDist) {
      bestDist = distSq;
      nearest = ref;
    }
  }
  return nearest;
}

/**
 * Geocoding alamat -> lat/lon.
 * Utamakan Nominatim (on submit), fallback Photon, lalu fallback referensi lokal.
 */
export async function geocodeAddress(query: string): Promise<GeocodeResult[]> {
  const cleaned = query.trim();
  if (!cleaned) return [];

  // Cek jika input langsung berupa koordinat "lat, lon"
  const coordMatch = cleaned.match(
    /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/
  );
  if (coordMatch) {
    const lat = Number(coordMatch[1]);
    const lon = Number(coordMatch[2]);
    if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      return [
        {
          display_name: `Koordinat (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
          short_label: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
          lat,
          lon,
          provider: 'local_reference',
        },
      ];
    }
  }

  // 1. Nominatim (on submit/Enter)
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=4&countrycodes=id&q=${encodeURIComponent(
      cleaned
    )}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timeout);

    if (res.ok) {
      const data = (await res.json()) as Array<{
        display_name: string;
        lat: string;
        lon: string;
      }>;
      if (Array.isArray(data) && data.length > 0) {
        return data.map((item) => ({
          display_name: item.display_name,
          short_label: item.display_name.split(',').slice(0, 3).join(', '),
          lat: Number(item.lat),
          lon: Number(item.lon),
          provider: 'nominatim' as const,
        }));
      }
    }
  } catch {
    // Lanjut ke fallback Photon
  }

  // 2. Photon fallback
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
      `${cleaned}, Indonesia`
    )}&limit=4`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (res.ok) {
      const json = (await res.json()) as {
        features?: Array<{
          geometry?: { coordinates?: [number, number] };
          properties?: {
            name?: string;
            city?: string;
            county?: string;
            state?: string;
          };
        }>;
      };
      const features = json.features ?? [];
      if (features.length > 0) {
        return features
          .filter((f) => Array.isArray(f.geometry?.coordinates))
          .map((f) => {
            const [lon, lat] = f.geometry!.coordinates!;
            const parts = [
              f.properties?.name,
              f.properties?.county ?? f.properties?.city,
              f.properties?.state,
            ].filter(Boolean);
            const label = parts.join(', ') || cleaned;
            return {
              display_name: label,
              short_label: label,
              lat,
              lon,
              provider: 'photon' as const,
            };
          });
      }
    }
  } catch {
    // Lanjut ke fallback referensi lokal
  }

  // 3. Fallback referensi lokal Indonesia
  const lower = cleaned.toLowerCase();
  const matched = LOCAL_SOIL_REFERENCE_GRID.filter((ref) =>
    ref.region_name.toLowerCase().includes(lower)
  );
  const candidates =
    matched.length > 0 ? matched : [LOCAL_SOIL_REFERENCE_GRID[0]];

  return candidates.map((ref) => ({
    display_name: ref.region_name,
    short_label: ref.region_name,
    lat: ref.lat,
    lon: ref.lon,
    provider: 'local_reference' as const,
  }));
}

/**
 * Ambil grid elevasi 5x5 via Open-Meteo Elevation (Copernicus GLO-90)
 * dengan fallback relief mikro deterministik bila API timeout/offline.
 */
export async function fetchElevationGrid(
  polygon: QuadPolygon,
  preferSeededDemnas = false
): Promise<ElevationGridData> {
  const rows = 5;
  const cols = 5;
  const samples = sampleGridPoints(polygon, rows, cols);
  const [cLat, cLon] = computeCentroid(polygon);

  if (preferSeededDemnas) {
    return buildMicroReliefElevation(
      cLat,
      cLon,
      rows,
      cols,
      426,
      'demnas_offline',
      'DEMNAS ~8 m (pra-olahan)'
    );
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const latParam = samples.map((p) => p[0].toFixed(5)).join(',');
    const lonParam = samples.map((p) => p[1].toFixed(5)).join(',');
    const url = `https://api.open-meteo.com/v1/elevation?latitude=${latParam}&longitude=${lonParam}`;

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (res.ok) {
      const data = (await res.json()) as { elevation?: number[] };
      if (Array.isArray(data.elevation) && data.elevation.length === rows * cols) {
        const grid: number[][] = [];
        let minM = Number.POSITIVE_INFINITY;
        let maxM = Number.NEGATIVE_INFINITY;
        let sumM = 0;

        for (let r = 0; r < rows; r++) {
          const rowVals: number[] = [];
          for (let c = 0; c < cols; c++) {
            const raw = Number(data.elevation[r * cols + c] ?? 0);
            // Tambahkan relief mikro tipis agar poligon kecil tetap punya variasi faset 3D
            const micro =
              Math.sin((r + 1) * 1.15 + c * 0.65) * 1.4 + (rows - r) * 0.4;
            const val = Math.max(0, Math.round((raw + micro) * 10) / 10);
            rowVals.push(val);
            minM = Math.min(minM, val);
            maxM = Math.max(maxM, val);
            sumM += val;
          }
          grid.push(rowVals);
        }

        const avgM = Math.round((sumM / (rows * cols)) * 10) / 10;
        const relief = Math.max(1, maxM - minM);
        const slopeDeg = Math.min(28, Math.max(1.5, Math.round((relief / 140) * 57.3 * 10) / 10));

        return {
          source: 'open_meteo_glo90',
          source_label: 'Copernicus GLO-90 / Open-Meteo',
          min_m: Math.round(minM),
          max_m: Math.round(maxM),
          avg_m: avgM,
          slope_deg: slopeDeg,
          rows,
          cols,
          grid,
        };
      }
    }
  } catch {
    // Fallback ke relief mikro deterministik
  }

  const nearest = findNearestSoilRef(cLat, cLon);
  return buildMicroReliefElevation(
    cLat,
    cLon,
    rows,
    cols,
    nearest.base_elevation_m,
    'fallback',
    'Estimasi Relief Mikro (Fallback Lokal)'
  );
}

function buildMicroReliefElevation(
  cLat: number,
  cLon: number,
  rows: number,
  cols: number,
  baseElevation: number,
  source: ElevationGridData['source'],
  sourceLabel: string
): ElevationGridData {
  const seed = Math.abs(Math.sin(cLat * 37.3 + cLon * 19.7));
  const tilt = 14 + seed * 22;
  const grid: number[][] = [];
  let minM = Number.POSITIVE_INFINITY;
  let maxM = Number.NEGATIVE_INFINITY;
  let sumM = 0;

  for (let r = 0; r < rows; r++) {
    const rowVals: number[] = [];
    for (let c = 0; c < cols; c++) {
      const u = c / Math.max(1, cols - 1);
      const v = r / Math.max(1, rows - 1);
      const wave =
        (1 - u) * tilt * 0.55 +
        (1 - v) * tilt * 0.45 +
        Math.sin(u * Math.PI * 1.4 + seed * 3) * 4.5 +
        Math.cos(v * Math.PI * 1.2) * 3.2;
      const val = Math.max(5, Math.round((baseElevation - tilt * 0.45 + wave) * 10) / 10);
      rowVals.push(val);
      minM = Math.min(minM, val);
      maxM = Math.max(maxM, val);
      sumM += val;
    }
    grid.push(rowVals);
  }

  const avgM = Math.round((sumM / (rows * cols)) * 10) / 10;
  const slopeDeg = Math.min(
    22,
    Math.max(2.4, Math.round(((maxM - minM) / 170) * 57.3 * 10) / 10)
  );

  return {
    source,
    source_label: sourceLabel,
    min_m: Math.round(minM),
    max_m: Math.round(maxM),
    avg_m: avgM,
    slope_deg: slopeDeg,
    rows,
    cols,
    grid,
  };
}

/**
 * Lookup profil tanah otomatis (nearest-neighbor dari `soil_reference_grid`)
 * serta pemetaan profil fisik per zona (1 / 2 / 3 / 4 zona).
 */
export function buildSoilAndZoneProfiles(
  polygon: QuadPolygon,
  layout: GridLayout,
  elevationGrid: ElevationGridData
): {
  soilProfile: SoilProfile;
  zones: ZonePhysicalProfile[];
  totalAreaHa: number;
  centroid: LatLngPoint;
} {
  const centroid = computeCentroid(polygon);
  const totalAreaHa = computePolygonAreaHectares(polygon);
  const ref = findNearestSoilRef(centroid[0], centroid[1]);

  // Variasi deterministik ringan berdasarkan elevasi aktual
  const elevAdjust = elevationGrid.avg_m > 800 ? -0.1 : elevationGrid.avg_m < 150 ? 0.2 : 0;
  const phLevel = Math.round((ref.ph_level + elevAdjust) * 10) / 10;

  const soilProfile: SoilProfile = {
    soil_ref_id: ref.soil_ref_id,
    region_name: ref.region_name,
    source: 'soil_reference_grid (PostGIS Referensi)',
    soil_texture: ref.soil_texture,
    ph_level: phLevel,
    organic_matter_pct: ref.organic_matter_pct,
    moisture_level: ref.moisture_level,
    drainage_score: ref.drainage_score,
    strata_profile: DEFAULT_SOIL_STRATA,
    dataset_version: 'v3.0-mvp',
  };

  const subdivided = subdivideQuadByLayout(polygon, layout);
  const elevSpan = Math.max(4, elevationGrid.max_m - elevationGrid.min_m);

  const zones: ZonePhysicalProfile[] = subdivided.map((sub, index) => {
    // Hitung elevasi & lereng per sub-zona dari posisi grid
    const centerU =
      (sub.coordinates_normalized[0][0] + sub.coordinates_normalized[2][0]) / 2;
    const centerV =
      (sub.coordinates_normalized[0][1] + sub.coordinates_normalized[2][1]) / 2;
    const rowIdx = Math.min(
      elevationGrid.rows - 1,
      Math.max(0, Math.round(centerV * (elevationGrid.rows - 1)))
    );
    const colIdx = Math.min(
      elevationGrid.cols - 1,
      Math.max(0, Math.round(centerU * (elevationGrid.cols - 1)))
    );

    const elevAvg =
      Math.round(
        (elevationGrid.grid[rowIdx]?.[colIdx] ?? elevationGrid.avg_m) * 10
      ) / 10;

    const slopeOffset = ((index % 2 === 0 ? 1 : -1) * (index + 1) * 0.9) + (elevSpan > 25 ? 1.2 : 0);
    const zoneSlope = Math.min(
      26,
      Math.max(1.5, Math.round((elevationGrid.slope_deg + slopeOffset) * 10) / 10)
    );

    // Zona elevasi lebih rendah cenderung drainase sedikit lebih rendah & kelembapan lebih tinggi
    const isLowerZone = elevAvg < elevationGrid.avg_m;
    const zoneDrainage = Math.min(
      95,
      Math.max(38, Math.round(soilProfile.drainage_score + (isLowerZone ? -7 : 5)))
    );
    const zoneMoisture: Level =
      isLowerZone && soilProfile.moisture_level === 'sedang'
        ? 'tinggi'
        : soilProfile.moisture_level;

    return {
      zone_code: sub.zone_code,
      area_hectares: sub.area_hectares,
      elevation_avg: Math.round(elevAvg),
      slope_deg: zoneSlope,
      soil_texture: soilProfile.soil_texture,
      ph_level: Math.round((soilProfile.ph_level + (index % 2 === 0 ? 0.1 : -0.1)) * 10) / 10,
      organic_matter_pct:
        Math.round((soilProfile.organic_matter_pct + (isLowerZone ? 0.2 : -0.1)) * 10) / 10,
      moisture_level: zoneMoisture,
      drainage_score: zoneDrainage,
      polygon: sub.polygon,
      centroid: sub.centroid,
      coordinates_normalized: sub.coordinates_normalized,
    };
  });

  return { soilProfile, zones, totalAreaHa, centroid };
}

/**
 * Simpan lahan baru via backend FastAPI (`POST /api/v1/farms`) bila tersedia,
 * atau buat record lokal yang 100% identik dengan kontrak v3.0 saat mode FE-only.
 */
export async function createFarmApi(
  payload: CreateFarmRequest,
  authToken?: string | null
): Promise<FarmRecord> {
  if (API_BASE_URL) {
    const res = await fetch(`${API_BASE_URL}/api/v1/farms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: JSON.stringify(payload),
    });

    if (res.status === 409) {
      throw new Error('Kuota maksimal 5 lahan per akun sudah tercapai.');
    }

    if (!res.ok) {
      const errBody = await res.json().catch(() => null);
      const msg =
        errBody?.error?.message ??
        `Gagal menyimpan lahan (HTTP ${res.status}).`;
      throw new Error(msg);
    }

    return (await res.json()) as FarmRecord;
  }

  // Mode FE-only (siap langsung disambungkan ke backend FastAPI)
  const elevationGrid =
    payload.elevation_grid ?? (await fetchElevationGrid(payload.boundary_polygon));
  const { soilProfile, zones, totalAreaHa, centroid } = buildSoilAndZoneProfiles(
    payload.boundary_polygon,
    payload.grid_layout,
    elevationGrid
  );

  const now = new Date().toISOString();
  return {
    id: `farm_${Date.now().toString(36)}`,
    name: payload.name.trim(),
    address_query: payload.address_query.trim(),
    boundary_polygon: payload.boundary_polygon,
    centroid,
    area_hectares: totalAreaHa,
    elevation_source: elevationGrid.source,
    elevation_source_label: elevationGrid.source_label,
    elevation_grid: elevationGrid,
    soil_profile: payload.soil_profile ?? soilProfile,
    zone_count: payload.zone_count,
    grid_layout: payload.grid_layout,
    selection_mode: payload.selection_mode,
    selected_crops: payload.selected_crops,
    zones: payload.zones ?? zones,
    is_seeded: false,
    dataset_version: 'v3.0-mvp',
    created_at: now,
    updated_at: now,
  };
}

export async function deleteFarmApi(
  farmId: string,
  authToken?: string | null
): Promise<void> {
  if (!API_BASE_URL) return;

  const res = await fetch(`${API_BASE_URL}/api/v1/farms/${farmId}`, {
    method: 'DELETE',
    headers: {
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    },
  });

  if (!res.ok && res.status !== 404) {
    throw new Error(`Gagal menghapus lahan (HTTP ${res.status}).`);
  }
}
