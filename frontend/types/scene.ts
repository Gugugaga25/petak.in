export type CropType = 'cabai_rawit' | 'padi' | 'jagung' | 'tomat' | 'kosong';
export type PlantedCrop = 'cabai_rawit' | 'padi' | 'jagung' | 'tomat';
export type ZoneId = 'Z-A' | 'Z-B' | 'Z-C' | 'Z-D';
export type ZoneCount = 1 | 2 | 3 | 4;
export type GridLayout = '1x1' | '1x2' | '1x3' | '2x2';
export type SelectionMode = 'manual' | 'auto_suggest';
export type WarningSeverity = 'low' | 'medium' | 'high';
export type Trend = 'naik' | 'stabil' | 'turun';
export type Level = 'rendah' | 'sedang' | 'tinggi';
export type ElevationSource = 'demnas_offline' | 'open_meteo_glo90' | 'fallback';

export type LatLngPoint = [number, number]; // [lat, lon]
export type QuadPolygon = [LatLngPoint, LatLngPoint, LatLngPoint, LatLngPoint]; // [TL, TR, BR, BL]

export const MAX_FARMS_PER_ACCOUNT = 5;

export const CROP_COLORS: Record<CropType, string> = {
  cabai_rawit: '#DC2626',
  padi: '#65A30D',
  jagung: '#EAB308',
  tomat: '#F97316',
  kosong: '#6B7280',
};

export const ZONE_PRESET_MAP: Record<ZoneCount, GridLayout> = {
  1: '1x1',
  2: '1x2',
  3: '1x3',
  4: '2x2',
};

export const ZONE_PALETTE: Record<
  ZoneId,
  { fill: string; stroke: string; badgeBg: string; dot: string }
> = {
  'Z-A': {
    fill: '#C49A3A',
    stroke: '#325711',
    badgeBg: '#27460D',
    dot: '#E19F15',
  },
  'Z-B': {
    fill: '#B86E43',
    stroke: '#325711',
    badgeBg: '#7C3A16',
    dot: '#DC2626',
  },
  'Z-C': {
    fill: '#7EA546',
    stroke: '#325711',
    badgeBg: '#325711',
    dot: '#65A30D',
  },
  'Z-D': {
    fill: '#5E8A38',
    stroke: '#325711',
    badgeBg: '#254312',
    dot: '#16A34A',
  },
};

export interface CropCatalogItem {
  id: PlantedCrop;
  display_name: string;
  color_hex: string;
  agronomy_summary: string;
  ideal_elevation_label: string;
  price_trend: Trend;
  demand_level: Level;
  tags: [string, string];
}

export const MVP_CROP_CATALOG: CropCatalogItem[] = [
  {
    id: 'padi',
    display_name: 'Padi',
    color_hex: CROP_COLORS.padi,
    agronomy_summary: 'Kebutuhan air tinggi · Toleran kelembapan tinggi',
    ideal_elevation_label: '0–800 mdpl',
    price_trend: 'stabil',
    demand_level: 'tinggi',
    tags: ['Butuh Air Tinggi', 'Permintaan Stabil'],
  },
  {
    id: 'cabai_rawit',
    display_name: 'Cabai Rawit',
    color_hex: CROP_COLORS.cabai_rawit,
    agronomy_summary: 'Sensitif genangan · Butuh drainase baik',
    ideal_elevation_label: '150–1.200 mdpl',
    price_trend: 'naik',
    demand_level: 'tinggi',
    tags: ['Drainase Baik', 'Permintaan Tinggi'],
  },
  {
    id: 'jagung',
    display_name: 'Jagung',
    color_hex: CROP_COLORS.jagung,
    agronomy_summary: 'Adaptif lahan miring · Toleransi kekeringan sedang',
    ideal_elevation_label: '100–1.000 mdpl',
    price_trend: 'stabil',
    demand_level: 'sedang',
    tags: ['Adaptif Lereng', 'Tren Harga Stabil'],
  },
  {
    id: 'tomat',
    display_name: 'Tomat',
    color_hex: CROP_COLORS.tomat,
    agronomy_summary: 'Optimal dataran menengah–tinggi · Drainase lancar',
    ideal_elevation_label: '350–1.400 mdpl',
    price_trend: 'naik',
    demand_level: 'tinggi',
    tags: ['Dataran Menengah', 'Sensitif Genangan'],
  },
];

export interface WarningPin {
  severity: WarningSeverity;
  title: string;
  message: string;
}

export interface CropOption {
  crop: PlantedCrop;
  market_trend: Trend;
  demand_level: Level;
  suitability_score: number;
  risk_score: number;
  reasoning: string;
  warning_pin?: WarningPin | null;
}

export interface ZoneState {
  zone_id: ZoneId;
  crop: CropType;
  color_hex: string;
  market_trend: Trend | null;
  demand_level: Level | null;
  suitability_score: number | null;
  risk_score: number | null;
  reasoning: string;
  warning_pin?: WarningPin | null;
  alternatives: CropOption[];
}

export interface SceneState {
  farm_id: string;
  revision: number;
  data_label: 'Skenario Validasi/Simulasi';
  generated_at: string;
  summary: string;
  assumptions: string[];
  zones: ZoneState[];
}

export interface SceneResponse {
  reasoning_steps: string[];
  scene: SceneState;
}

export interface ScenePatch {
  base_revision: number;
  reasoning_steps: string[];
  summary: string;
  assumptions: string[];
  zones: ZoneState[];
  alternative_recommendations?: CropOption[];
}

export interface SoilStratum {
  layer_name: string;
  depth_cm: string;
  color_hex: string;
  description: string;
}

export interface SoilProfile {
  soil_ref_id: string;
  region_name: string;
  source: string;
  soil_texture: string;
  ph_level: number;
  organic_matter_pct: number;
  moisture_level: Level;
  drainage_score: number;
  strata_profile: SoilStratum[];
  dataset_version: string;
}

export interface ElevationGridData {
  source: ElevationSource;
  source_label: string;
  min_m: number;
  max_m: number;
  avg_m: number;
  slope_deg: number;
  rows: number;
  cols: number;
  grid: number[][];
}

export interface ZonePhysicalProfile {
  zone_code: ZoneId;
  area_hectares: number;
  elevation_avg: number;
  slope_deg: number;
  soil_texture: string;
  ph_level: number;
  organic_matter_pct: number;
  moisture_level: Level;
  drainage_score: number;
  polygon: QuadPolygon;
  centroid: LatLngPoint;
  coordinates_normalized: [number, number][];
}

export interface FarmRecord {
  id: string;
  name: string;
  address_query: string;
  boundary_polygon: QuadPolygon;
  centroid: LatLngPoint;
  area_hectares: number;
  elevation_source: ElevationSource;
  elevation_source_label: string;
  elevation_grid: ElevationGridData;
  soil_profile: SoilProfile;
  zone_count: ZoneCount;
  grid_layout: GridLayout;
  selection_mode: SelectionMode;
  selected_crops: PlantedCrop[];
  zones: ZonePhysicalProfile[];
  is_seeded: boolean;
  dataset_version: string;
  created_at: string;
  updated_at: string;
}

export interface CreateFarmRequest {
  name: string;
  address_query: string;
  boundary_polygon: QuadPolygon;
  zone_count: ZoneCount;
  grid_layout: GridLayout;
  selection_mode: SelectionMode;
  selected_crops: PlantedCrop[];
  elevation_grid?: ElevationGridData;
  soil_profile?: SoilProfile;
  zones?: ZonePhysicalProfile[];
}

export interface GeocodeResult {
  display_name: string;
  short_label: string;
  lat: number;
  lon: number;
  provider: 'nominatim' | 'photon' | 'local_reference';
}
