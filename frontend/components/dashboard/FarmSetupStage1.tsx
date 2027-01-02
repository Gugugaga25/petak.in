'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Check,
  Compass,
  Droplets,
  Grid2x2,
  Layers,
  Loader2,
  LocateFixed,
  LogOut,
  Map as MapIcon,
  MapPin,
  Mountain,
  RotateCcw,
  ScanSearch,
  Search,
  Sparkles,
  Sprout,
  Trash2,
  User,
} from 'lucide-react';
import PetakLogo from '@/components/PetakLogo';
import {
  MAX_FARMS_PER_ACCOUNT,
  MVP_CROP_CATALOG,
  ZONE_LAYOUT_OPTIONS,
  ZONE_PRESET_MAP,
  type ElevationGridData,
  type GeocodeResult,
  type GridLayout,
  type LatLngPoint,
  type PlantedCrop,
  type QuadPolygon,
  type SelectionMode,
  type ZoneCount,
  type ZoneId,
} from '@/types/scene';
import {
  createDefaultQuadAround,
  formatCoordPair,
  isConvexQuad,
  roundCoord,
} from '@/lib/geo/polygon';
import {
  buildSoilAndZoneProfiles,
  createFarmApi,
  deleteFarmApi,
  fetchElevationGrid,
  geocodeAddress,
} from '@/lib/api/farms';
import { useFarmStore } from '@/store/useFarmStore';

const FarmPolygonMap = dynamic(
  () => import('@/components/map/FarmPolygonMap'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[380px] w-full flex-col items-center justify-center gap-3 rounded-2xl border border-[#DCE5D5] bg-[#E7F0DF]/70 text-[#58654E]">
        <Loader2 className="h-6 w-6 animate-spin text-[#2D5512]" />
        <p className="text-xs font-medium">Memuat peta 2D Leaflet...</p>
      </div>
    ),
  }
);

const DEMO_LAT = -6.7238;
const DEMO_LON = 107.0245;

const POINT_META: Array<{ label: string; corner: string }> = [
  { label: 'Titik 1', corner: 'Kiri Atas' },
  { label: 'Titik 2', corner: 'Kanan Atas' },
  { label: 'Titik 3', corner: 'Kanan Bawah' },
  { label: 'Titik 4', corner: 'Kiri Bawah' },
];

function formatPointInput(point: LatLngPoint): string {
  return `${point[0].toFixed(5)}, ${point[1].toFixed(5)}`;
}

function parseCoordInput(raw: string): LatLngPoint | null {
  const cleaned = raw.trim().replace(/[()]/g, '');
  if (!cleaned) return null;
  const parts = cleaned.split(/[\s,;]+/).filter(Boolean);
  if (parts.length !== 2) return null;
  const lat = Number(parts[0]);
  const lon = Number(parts[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  return [roundCoord(lat), roundCoord(lon)];
}

function LayoutPreviewSvg({
  layout,
  active,
}: {
  layout: GridLayout;
  active: boolean;
}) {
  const fill = active ? 'rgba(255,255,255,0.22)' : '#EEF3E6';
  const stroke = active ? '#FFFFFF' : '#2D5512';

  const rects: Array<{ x: number; y: number; w: number; h: number }> = (() => {
    switch (layout) {
      case '1x1':
        return [{ x: 2, y: 2, w: 36, h: 24 }];
      case '1x2':
        return [
          { x: 2, y: 2, w: 17, h: 24 },
          { x: 21, y: 2, w: 17, h: 24 },
        ];
      case '2x1':
        return [
          { x: 2, y: 2, w: 36, h: 11 },
          { x: 2, y: 15, w: 36, h: 11 },
        ];
      case '1x3':
        return [
          { x: 2, y: 2, w: 10.6, h: 24 },
          { x: 14.7, y: 2, w: 10.6, h: 24 },
          { x: 27.4, y: 2, w: 10.6, h: 24 },
        ];
      case '3x1':
        return [
          { x: 2, y: 2, w: 36, h: 6.7 },
          { x: 2, y: 10.65, w: 36, h: 6.7 },
          { x: 2, y: 19.3, w: 36, h: 6.7 },
        ];
      case '1l2r':
        return [
          { x: 2, y: 2, w: 17, h: 24 },
          { x: 21, y: 2, w: 17, h: 11 },
          { x: 21, y: 15, w: 17, h: 11 },
        ];
      case '1x4':
        return [
          { x: 2, y: 2, w: 7.5, h: 24 },
          { x: 11.5, y: 2, w: 7.5, h: 24 },
          { x: 21, y: 2, w: 7.5, h: 24 },
          { x: 30.5, y: 2, w: 7.5, h: 24 },
        ];
      case '4x1':
        return [
          { x: 2, y: 2, w: 36, h: 4.5 },
          { x: 2, y: 8.5, w: 36, h: 4.5 },
          { x: 2, y: 15, w: 36, h: 4.5 },
          { x: 2, y: 21.5, w: 36, h: 4.5 },
        ];
      case '2x2':
      default:
        return [
          { x: 2, y: 2, w: 17, h: 11 },
          { x: 21, y: 2, w: 17, h: 11 },
          { x: 2, y: 15, w: 17, h: 11 },
          { x: 21, y: 15, w: 17, h: 11 },
        ];
    }
  })();

  return (
    <svg
      viewBox="0 0 40 28"
      className="h-7 w-10 shrink-0"
      aria-hidden="true"
    >
      {rects.map((r, i) => (
        <rect
          key={i}
          x={r.x}
          y={r.y}
          width={r.w}
          height={r.h}
          rx={2}
          fill={fill}
          stroke={stroke}
          strokeWidth={1.3}
        />
      ))}
    </svg>
  );
}

export default function FarmSetupStage1() {
  const router = useRouter();
  const farms = useFarmStore((s) => s.farms);
  const addFarm = useFarmStore((s) => s.addFarm);
  const removeFarm = useFarmStore((s) => s.removeFarm);
  const setActiveFarmId = useFarmStore((s) => s.setActiveFarmId);

  // State Form
  const [farmName, setFarmName] = useState('');
  const [addressQuery, setAddressQuery] = useState('');
  const [geocodeCandidates, setGeocodeCandidates] = useState<GeocodeResult[]>(
    []
  );
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);
  const [isLocatingGps, setIsLocatingGps] = useState(false);

  // Poligon 4 titik & sinkronisasi 2 arah dengan 4 textbox
  const [polygon, setPolygon] = useState<QuadPolygon>(() =>
    createDefaultQuadAround(DEMO_LAT, DEMO_LON, 108, 84)
  );
  const [pointInputs, setPointInputs] = useState<
    [string, string, string, string]
  >(() => {
    const initial = createDefaultQuadAround(DEMO_LAT, DEMO_LON, 108, 84);
    return [
      formatPointInput(initial[0]),
      formatPointInput(initial[1]),
      formatPointInput(initial[2]),
      formatPointInput(initial[3]),
    ];
  });
  const [pointErrors, setPointErrors] = useState<
    [string | null, string | null, string | null, string | null]
  >([null, null, null, null]);
  const [focusedPointIdx, setFocusedPointIdx] = useState<number | null>(null);

  // Mode pemilihan komoditas (manual 1-4 | auto_suggest) & template bentuk zona
  const [selectionMode, setSelectionMode] = useState<SelectionMode>('manual');
  const [selectedCrops, setSelectedCrops] = useState<PlantedCrop[]>([
    'padi',
    'cabai_rawit',
    'jagung',
    'tomat',
  ]);
  const [aiZoneCount, setAiZoneCount] = useState<ZoneCount>(4);
  const [gridLayout, setGridLayout] = useState<GridLayout>('2x2');
  const [selectedZoneId, setSelectedZoneId] = useState<ZoneId>('Z-A');
  const [flyTrigger, setFlyTrigger] = useState(0);

  // Jumlah zona efektif: di mode manual otomatis mengikuti jumlah komoditas terpilih
  const zoneCount: ZoneCount =
    selectionMode === 'manual'
      ? (Math.min(4, Math.max(1, selectedCrops.length)) as ZoneCount)
      : aiZoneCount;

  // Hasil pemindaian elevasi & profil tanah otomatis
  const [elevationGrid, setElevationGrid] = useState<ElevationGridData>(() => ({
    source: 'demnas_offline',
    source_label: 'DEMNAS ~8 m (pra-olahan)',
    min_m: 405,
    max_m: 448,
    avg_m: 425.2,
    slope_deg: 7.4,
    rows: 5,
    cols: 5,
    grid: [
      [448, 441, 434, 427, 421],
      [443, 437, 430, 423, 417],
      [438, 431, 425, 419, 413],
      [432, 426, 420, 414, 409],
      [426, 420, 415, 410, 405],
    ],
  }));
  const [isScanningSpatial, setIsScanningSpatial] = useState(false);

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackInfo, setFeedbackInfo] = useState<string | null>(null);
  const scanRequestIdRef = useRef(0);

  // Auto-hide toast info sukses setelah 4 detik
  useEffect(() => {
    if (!feedbackInfo) return;
    const timer = window.setTimeout(() => {
      setFeedbackInfo(null);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [feedbackInfo]);

  const isQuotaReached = farms.length >= MAX_FARMS_PER_ACCOUNT;
  const availableLayoutOptions = ZONE_LAYOUT_OPTIONS[zoneCount];

  // Pastikan gridLayout selalu valid untuk zoneCount aktif
  useEffect(() => {
    const validLayouts = ZONE_LAYOUT_OPTIONS[zoneCount].map((o) => o.layout);
    if (!validLayouts.includes(gridLayout)) {
      setGridLayout(ZONE_PRESET_MAP[zoneCount]);
    }
    const validZoneIds: ZoneId[] =
      zoneCount === 1
        ? ['Z-A']
        : zoneCount === 2
          ? ['Z-A', 'Z-B']
          : zoneCount === 3
            ? ['Z-A', 'Z-B', 'Z-C']
            : ['Z-A', 'Z-B', 'Z-C', 'Z-D'];
    if (!validZoneIds.includes(selectedZoneId)) {
      setSelectedZoneId('Z-A');
    }
  }, [zoneCount, gridLayout, selectedZoneId]);

  // Sinkronisasi poligon -> 4 textbox (saat user drag di peta atau cari lokasi)
  useEffect(() => {
    setPointInputs((prev) => {
      const next: [string, string, string, string] = [...prev];
      for (let i = 0; i < 4; i++) {
        if (focusedPointIdx === i) continue;
        next[i] = formatPointInput(polygon[i]);
      }
      return next;
    });
  }, [polygon, focusedPointIdx]);

  // Hitung profil tanah & profil per zona secara reaktif
  const { soilProfile, zones, totalAreaHa, centroid } = useMemo(
    () => buildSoilAndZoneProfiles(polygon, gridLayout, elevationGrid),
    [polygon, gridLayout, elevationGrid]
  );

  const activeZone = useMemo(
    () => zones.find((z) => z.zone_code === selectedZoneId) ?? zones[0],
    [zones, selectedZoneId]
  );

  const runSpatialScan = useCallback(
    async (targetPolygon: QuadPolygon, preferSeeded = false) => {
      const reqId = ++scanRequestIdRef.current;
      setIsScanningSpatial(true);
      try {
        const nextElev = await fetchElevationGrid(targetPolygon, preferSeeded);
        if (reqId === scanRequestIdRef.current) {
          setElevationGrid(nextElev);
        }
      } finally {
        if (reqId === scanRequestIdRef.current) {
          setIsScanningSpatial(false);
        }
      }
    },
    []
  );

  const applyLocationCenter = useCallback(
    (lat: number, lon: number, label?: string, preferSeeded = false) => {
      const nextPoly = createDefaultQuadAround(lat, lon, 108, 84);
      setPolygon(nextPoly);
      setPointErrors([null, null, null, null]);
      setFlyTrigger((n) => n + 1);
      setGeocodeCandidates([]);
      setFeedbackError(null);
      if (label) {
        setAddressQuery(label);
      }
      void runSpatialScan(nextPoly, preferSeeded);
    },
    [runSpatialScan]
  );

  const applyPointFromInput = useCallback(
    (index: number, rawValue: string, showErrorOnInvalid: boolean) => {
      const parsed = parseCoordInput(rawValue);
      if (!parsed) {
        if (showErrorOnInvalid) {
          setPointErrors((prev) => {
            const next: [
              string | null,
              string | null,
              string | null,
              string | null,
            ] = [...prev];
            next[index] = 'Format: lat, lon';
            return next;
          });
        }
        return false;
      }

      const nextPoly = [...polygon] as QuadPolygon;
      nextPoly[index] = parsed;

      if (!isConvexQuad(nextPoly)) {
        if (showErrorOnInvalid) {
          setPointErrors((prev) => {
            const next: [
              string | null,
              string | null,
              string | null,
              string | null,
            ] = [...prev];
            next[index] = 'Titik saling menyilang';
            return next;
          });
        }
        return false;
      }

      setPointErrors((prev) => {
        const next: [
          string | null,
          string | null,
          string | null,
          string | null,
        ] = [...prev];
        next[index] = null;
        return next;
      });
      setPolygon(nextPoly);
      setFlyTrigger((n) => n + 1);
      void runSpatialScan(nextPoly, false);
      return true;
    },
    [polygon, runSpatialScan]
  );

  const handlePointChange = (index: number, value: string) => {
    setPointInputs((prev) => {
      const next: [string, string, string, string] = [...prev];
      next[index] = value;
      return next;
    });
    // Terapkan otomatis jika format koordinat valid
    if (parseCoordInput(value)) {
      applyPointFromInput(index, value, false);
    } else if (pointErrors[index]) {
      setPointErrors((prev) => {
        const next: [
          string | null,
          string | null,
          string | null,
          string | null,
        ] = [...prev];
        next[index] = null;
        return next;
      });
    }
  };

  const handleGeocodeSearch = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) {
      setFeedbackError(
        'Masukkan nama desa, kecamatan, kota, atau koordinat terlebih dahulu.'
      );
      return;
    }

    setIsSearchingAddress(true);
    setFeedbackError(null);
    setFeedbackInfo(null);

    try {
      const results = await geocodeAddress(trimmed);
      if (results.length === 0) {
        setFeedbackError(
          'Lokasi tidak ditemukan. Coba gunakan nama desa/kecamatan atau tempel koordinat pada Titik 1–4.'
        );
        return;
      }

      const top = results[0];
      applyLocationCenter(top.lat, top.lon, top.short_label);

      if (results.length === 1) {
        setFeedbackInfo(
          `Peta diarahkan ke ${top.short_label}. Titik 1–4 & profil tanah diperbarui.`
        );
      } else {
        setGeocodeCandidates(results);
        setFeedbackInfo(
          `Ditemukan ${results.length} lokasi. Menampilkan ${top.short_label} (pilih saran lain jika perlu).`
        );
      }
    } finally {
      setIsSearchingAddress(false);
    }
  };

  const handleUseGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setFeedbackError('Browser Anda tidak mendukung akses GPS.');
      return;
    }

    setIsLocatingGps(true);
    setFeedbackError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        applyLocationCenter(
          latitude,
          longitude,
          `Lokasi GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`
        );
        setFeedbackInfo(
          'Koordinat GPS ditemukan. Titik 1–4 & pemindaian tanah diperbarui.'
        );
        setIsLocatingGps(false);
      },
      () => {
        setFeedbackError(
          'Izin GPS ditolak atau tidak tersedia. Gunakan pencarian lokasi atau isi Titik 1–4.'
        );
        setIsLocatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const handleLoadDemoData = () => {
    setFarmName('Koperasi Tani Mekar Jaya - Blok Utara');
    setAddressQuery('Kec. Cipanas, Kab. Cianjur, Jawa Barat');
    setSelectionMode('manual');
    setSelectedCrops(['padi', 'cabai_rawit', 'jagung', 'tomat']);
    setGridLayout('2x2');
    setSelectedZoneId('Z-A');
    applyLocationCenter(
      DEMO_LAT,
      DEMO_LON,
      'Kec. Cipanas, Kab. Cianjur, Jawa Barat',
      true
    );
    setFeedbackInfo('Data demo Cipanas (DEMNAS ~8 m pra-olahan) berhasil dimuat.');
  };

  const handleToggleCrop = (cropId: PlantedCrop) => {
    if (selectionMode !== 'manual') return;
    setSelectedCrops((prev) => {
      if (prev.includes(cropId)) {
        if (prev.length === 1) return prev;
        return prev.filter((c) => c !== cropId);
      }
      return [...prev, cropId];
    });
  };

  const handleResetPolygon = () => {
    const resetQuad = createDefaultQuadAround(centroid[0], centroid[1], 108, 84);
    setPolygon(resetQuad);
    setPointErrors([null, null, null, null]);
    setFlyTrigger((n) => n + 1);
    void runSpatialScan(resetQuad, false);
  };

  const handleDeleteFarm = async (farmId: string) => {
    try {
      await deleteFarmApi(farmId);
      removeFarm(farmId);
      setFeedbackInfo('Lahan uji coba berhasil dihapus.');
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Gagal menghapus lahan.'
      );
    }
  };

  const handleCreateFarmAndProceed = async () => {
    setFeedbackError(null);

    if (!farmName.trim()) {
      setFeedbackError('Nama Lahan / Koperasi wajib diisi.');
      return;
    }
    if (selectionMode === 'manual' && selectedCrops.length === 0) {
      setFeedbackError('Pilih minimal 1 komoditas atau ubah ke mode Saran AI.');
      return;
    }
    if (isQuotaReached) {
      setFeedbackError(
        `Kuota maksimal ${MAX_FARMS_PER_ACCOUNT} lahan per akun tercapai. Hapus salah satu lahan uji coba di menu akun pojok kanan atas untuk menambah lahan baru.`
      );
      return;
    }

    const resolvedAddress =
      addressQuery.trim() ||
      `Lahan (${formatCoordPair(centroid[0], centroid[1])})`;

    setIsSubmitting(true);
    try {
      const created = await createFarmApi({
        name: farmName.trim(),
        address_query: resolvedAddress,
        boundary_polygon: polygon,
        zone_count: zoneCount,
        grid_layout: gridLayout,
        selection_mode: selectionMode,
        selected_crops:
          selectionMode === 'auto_suggest'
            ? ['padi', 'cabai_rawit', 'jagung', 'tomat']
            : selectedCrops,
        elevation_grid: elevationGrid,
        soil_profile: soilProfile,
        zones,
      });

      addFarm(created);
      router.push(`/dashboard/${created.id}`);
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Gagal menyimpan konfigurasi lahan.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const moistureLabel =
    soilProfile.moisture_level === 'tinggi'
      ? 'Tinggi'
      : soilProfile.moisture_level === 'sedang'
        ? 'Sedang'
        : 'Rendah';

  const activeLayoutLabel =
    availableLayoutOptions.find((o) => o.layout === gridLayout)?.shortLabel ??
    gridLayout;

  const hasPointError = pointErrors.some(Boolean);

  return (
    <div className="min-h-screen flex flex-col bg-[#F2F5ED] text-[#1D2C11]">
      {/* ================= TOP BAR MINIMALIS ================= */}
      <header className="sticky top-0 z-40 border-b border-[#E3E9DC] bg-[#FAFBF7]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6 sm:py-3">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center transition-transform duration-200 hover:scale-[1.02]"
          >
            <PetakLogo iconClassName="h-6 w-auto" textClassName="text-[20px]" />
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleLoadDemoData}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE5D5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2E3629] shadow-[0_2px_8px_-2px_rgba(34,58,16,0.06)] transition-all hover:bg-[#EEF3E6] active:scale-[0.98] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#2D5512]" />
              <span>Isi Data Demo</span>
            </button>

            {/* Icon User + Hover Dropdown (Daftar Lahan Tersimpan & Logout) */}
            <div className="group relative">
              <button
                type="button"
                aria-label="Menu akun"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DDE5D5] bg-white text-[#2D5512] shadow-[0_2px_10px_-2px_rgba(34,58,16,0.08)] transition-all group-hover:border-[#2D5512]/40 group-hover:bg-[#EEF3E6] cursor-pointer"
              >
                <User className="h-4 w-4" />
              </button>

              <div className="invisible pointer-events-none absolute right-0 top-full w-80 pt-2 opacity-0 transition-all duration-150 group-hover:visible group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:visible group-focus-within:pointer-events-auto group-focus-within:opacity-100 z-50">
                <div className="rounded-2xl border border-[#E3E9DC] bg-white p-3 shadow-[0_14px_32px_-8px_rgba(29,44,17,0.18)]">
                      <Link
                        href="/dashboard/lahan"
                        className="mb-2 flex items-center justify-between rounded-xl border-b border-[#EDF1E8] px-1.5 pb-2 pt-0.5 transition-colors hover:bg-[#EEF3E6]/70 group/header"
                      >
                        <span className="text-xs font-bold text-[#1D2C11] group-hover/header:text-[#2D5512]">
                          Daftar Lahan Tersimpan
                        </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4E5] px-2 py-0.5 text-[11px] font-bold text-[#2D5512] tabular-nums">
                            <span>
                              {farms.length}/{MAX_FARMS_PER_ACCOUNT}
                            </span>
                            <ArrowRight className="h-3 w-3 transition-transform group-hover/header:translate-x-0.5" />
                          </span>
                      </Link>

                      <div className="panel-scroll max-h-60 space-y-2 overflow-y-auto pr-0.5">
                        {farms.map((farm) => (
                          <div
                            key={farm.id}
                            className="flex items-start justify-between gap-2 rounded-xl border border-[#E5EBE0] bg-[#FAFBF7] p-2.5"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setActiveFarmId(farm.id);
                                router.push(`/dashboard/${farm.id}`);
                              }}
                              className="flex-1 text-left cursor-pointer group/item"
                            >
                              <div className="flex items-center gap-1.5">
                                <p className="line-clamp-1 text-xs font-bold text-[#1D2C11] group-hover/item:text-[#2D5512]">
                                  {farm.name}
                                </p>
                                {farm.is_seeded && (
                                  <span className="shrink-0 rounded-full bg-[#E9F5DD] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#2D5512]">
                                    Demo
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 line-clamp-1 text-[11px] text-[#58654E]">
                                {farm.address_query}
                              </p>
                              <p className="mt-1 text-[10.5px] font-medium text-[#58654E] tabular-nums">
                                {farm.area_hectares.toFixed(2)} Ha ·{' '}
                                {farm.zone_count} Zona · {farm.elevation_grid.min_m}–
                                {farm.elevation_grid.max_m} mdpl
                              </p>
                            </button>
                            {!farm.is_seeded && (
                              <button
                                type="button"
                                onClick={() => void handleDeleteFarm(farm.id)}
                                title="Hapus lahan uji coba"
                                className="rounded-full p-1.5 text-[#7F8978] transition-colors hover:bg-[#FEE2E2] hover:text-[#DC2626] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                        <div className="mt-2.5 space-y-1 border-t border-[#EDF1E8] pt-2">
                          <Link
                            href="/dashboard/lahan"
                            className="flex items-center justify-between rounded-xl bg-[#F4F8EE] px-2.5 py-2 text-xs font-semibold text-[#2D5512] transition-colors hover:bg-[#E7F0DF]"
                          >
                            <span>Lihat Semua Lahan (5 Slot)</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                          <Link
                            href="/sign-in"
                            className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
                          >
                            <LogOut className="h-4 w-4" />
                            <span>Logout</span>
                          </Link>
                        </div>
                      </div>
                  </div>
                </div>
              </div>
            </div>
          </header>

          {/* ================= FLOATING TOAST NOTIFIKASI ================= */}
          {(feedbackError || feedbackInfo) && (
            <div
              role={feedbackError ? 'alert' : 'status'}
              className="fixed left-1/2 top-[68px] z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 animate-auth-fade-slide"
            >
              {feedbackError ? (
                <div className="flex items-center gap-2 rounded-full border border-[#FCA5A5] bg-[#FEF2F2]/95 px-4 py-2 text-xs font-medium text-[#991B1B] shadow-[0_10px_28px_-6px_rgba(153,27,27,0.22)] backdrop-blur-md">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                  <span>{feedbackError}</span>
                  <button
                    type="button"
                    onClick={() => setFeedbackError(null)}
                    className="ml-1 text-[10px] font-semibold text-[#B91C1C]/80 hover:text-[#7F1D1D] cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-full border border-[#DCE5D5] bg-white/95 px-4 py-2 text-xs font-medium text-[#1D2C11] shadow-[0_10px_28px_-6px_rgba(29,44,17,0.18)] backdrop-blur-md">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#2D5512]" />
                  <span>{feedbackInfo}</span>
                  <button
                    type="button"
                    onClick={() => setFeedbackInfo(null)}
                    className="ml-1 text-[10px] font-semibold text-[#7A8472] hover:text-[#1D2C11] cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ================= MAIN 2-COLUMN WORKSPACE ================= */}
          <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-3.5 sm:px-6 lg:py-4">
            <div className="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-12">
              {/* ================= PANEL KIRI: PROFIL LOKASI & PARAMETER USAHA ================= */}
              <section className="flex min-w-0 flex-col rounded-3xl border border-[#E3E9DC] bg-white p-4 shadow-[0_4px_16px_-4px_rgba(34,58,16,0.07)] sm:p-4 lg:col-span-5">
                {/* Panel Header */}
                <div className="mb-3 flex items-center gap-2.5 border-b border-[#EDF1E8] pb-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EEF3E6] text-[#2D5512]">
                    <Building2 className="h-3.5 w-3.5" />
                  </div>
                  <h1 className="truncate text-[14.5px] font-bold tracking-tight text-[#1D2C11]">
                    1. Profil Lokasi &amp; Parameter Usaha
                  </h1>
                </div>

                {/* Input Nama Lahan */}
                <div className="mb-3">
                  <label
                    htmlFor="farm-name"
                    className="mb-1 block text-xs font-semibold text-[#1D2C11]"
                  >
                    Nama Lahan / Koperasi
                  </label>
                  <input
                    id="farm-name"
                    type="text"
                    value={farmName}
                    onChange={(e) => setFarmName(e.target.value)}
                    placeholder="cth: Koperasi Tani Mekar Jaya - Blok Utara"
                    className="w-full rounded-full border border-[#DCE5D5] bg-[#FAFBF7] px-3.5 py-2 text-[13px] font-medium text-[#1D2C11] transition-colors focus:border-[#2D5512] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2D5512]/20 placeholder:text-[12px] placeholder:font-normal placeholder:text-[#98A192]"
                  />
                </div>

                {/* Lokasi Lahan: Helper Cari Alamat / GPS + 4 Textbox Titik Koordinat */}
                <div className="mb-3">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label
                      htmlFor="farm-address"
                      className="text-xs font-semibold text-[#1D2C11]"
                    >
                      Lokasi Lahan{' '}
                      <span className="text-[10px] font-normal text-[#7A8472]">
                        (4 titik batas)
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={handleUseGps}
                      disabled={isLocatingGps}
                      className="inline-flex items-center gap-1 rounded-full border border-[#DCE5D5] bg-white px-2.5 py-0.5 text-[10.5px] font-semibold text-[#2E3629] transition-colors hover:bg-[#EEF3E6] disabled:opacity-60 cursor-pointer"
                    >
                      {isLocatingGps ? (
                        <Loader2 className="h-3 w-3 animate-spin text-[#2D5512]" />
                      ) : (
                        <LocateFixed className="h-3 w-3 text-[#2D5512]" />
                      )}
                      <span>Gunakan GPS</span>
                    </button>
                  </div>

                  {/* Helper Pencarian Alamat Cepat */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleGeocodeSearch(addressQuery);
                    }}
                    className="mb-2 flex items-center gap-2"
                  >
                    <div className="relative min-w-0 flex-1">
                      <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7F8978]" />
                      <input
                        id="farm-address"
                        type="text"
                        value={addressQuery}
                        onChange={(e) => setAddressQuery(e.target.value)}
                        placeholder="Cari cepat desa/kecamatan (opsional)..."
                        className="w-full rounded-full border border-[#DCE5D5] bg-[#FAFBF7] py-1.5 pl-8.5 pr-3 text-[12px] text-[#1D2C11] transition-colors focus:border-[#2D5512] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2D5512]/20 placeholder:text-[11px] placeholder:text-[#98A192]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isSearchingAddress}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#2D5512] px-3.5 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#23430D] disabled:opacity-60 cursor-pointer"
                    >
                      {isSearchingAddress ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Search className="h-3 w-3" />
                      )}
                      <span>Cari</span>
                    </button>
                  </form>

                  {geocodeCandidates.length > 1 && (
                    <div className="mb-2 rounded-2xl border border-[#DCE5D5] bg-[#FAFBF7] p-1.5 shadow-xs">
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#7A8472]">
                        Pilih hasil lokasi terdekat
                      </p>
                      {geocodeCandidates.map((cand, idx) => (
                        <button
                          key={`${cand.lat}-${cand.lon}-${idx}`}
                          type="button"
                          onClick={() =>
                            applyLocationCenter(cand.lat, cand.lon, cand.short_label)
                          }
                          className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs text-[#2E3629] transition-colors hover:bg-[#EEF3E6] cursor-pointer"
                        >
                          <span className="line-clamp-1">{cand.display_name}</span>
                          <span className="shrink-0 text-[10px] text-[#7A8472] tabular-nums">
                            {cand.lat.toFixed(3)}, {cand.lon.toFixed(3)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Grid 2x2 Textbox Koordinat Titik 1 - Titik 4 */}
                  <div className="grid grid-cols-1 gap-x-2.5 gap-y-1.5 sm:grid-cols-2">
                    {POINT_META.map((meta, idx) => {
                      const err = pointErrors[idx];
                      return (
                        <div key={meta.label} className="flex flex-col gap-0.5">
                          <label
                            htmlFor={`point-coord-${idx}`}
                            className="flex items-baseline justify-between gap-1 px-0.5"
                          >
                            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#1D2C11]">
                              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#2D5512] text-[9.5px] font-bold text-white">
                                {idx + 1}
                              </span>
                              <span>{meta.label}</span>
                            </span>
                            <span className="text-[10px] font-normal text-[#7A8472]">
                              {meta.corner}
                            </span>
                          </label>
                          <input
                            id={`point-coord-${idx}`}
                            type="text"
                            value={pointInputs[idx]}
                            onFocus={() => setFocusedPointIdx(idx)}
                            onChange={(e) => handlePointChange(idx, e.target.value)}
                            onBlur={(e) => {
                              setFocusedPointIdx(null);
                              applyPointFromInput(idx, e.target.value, true);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                applyPointFromInput(idx, pointInputs[idx], true);
                                e.currentTarget.blur();
                              }
                            }}
                            placeholder="-6.7238, 107.0245"
                            className={`w-full rounded-xl border px-3 py-1.5 text-[12px] font-medium text-[#1D2C11] tabular-nums transition-colors focus:bg-white focus:outline-none focus:ring-2 ${err
                                ? 'border-[#DC2626] bg-[#FEF2F2] focus:border-[#DC2626] focus:ring-[#DC2626]/20'
                                : 'border-[#DCE5D5] bg-[#FAFBF7] focus:border-[#2D5512] focus:ring-[#2D5512]/20'
                              }`}
                          />
                          {err && (
                            <span className="px-0.5 text-[10px] font-medium text-[#DC2626]">
                              {err}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-1 flex items-center justify-between gap-2 px-0.5">
                    <p className="text-[10px] text-[#7A8472]">
                      Sinkron 2 arah dengan geser marker bernomor 1–4 di peta.
                    </p>
                    {hasPointError && (
                      <button
                        type="button"
                        onClick={() => {
                          for (let i = 0; i < 4; i++) {
                            applyPointFromInput(i, pointInputs[i], true);
                          }
                        }}
                        className="rounded-full bg-[#2D5512] px-2.5 py-0.5 text-[10px] font-semibold text-white cursor-pointer hover:bg-[#23430D]"
                      >
                        Terapkan
                      </button>
                    )}
                  </div>
                </div>

                {/* Kandidat Komoditas Simulasi (DI ATAS Template Bentuk Zona) */}
                <div className="mb-3">
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Sprout className="h-3.5 w-3.5 text-[#2D5512]" />
                      <span className="text-xs font-semibold text-[#1D2C11]">
                        Kandidat Komoditas
                      </span>
                    </div>

                    <div className="inline-flex rounded-full bg-[#EEF3E6] p-0.5 text-[10.5px] font-semibold">
                      <button
                        type="button"
                        onClick={() => setSelectionMode('manual')}
                        className={`rounded-full px-2.5 py-0.5 transition-colors cursor-pointer ${selectionMode === 'manual'
                            ? 'bg-[#2D5512] text-white shadow-xs'
                            : 'text-[#58654E] hover:text-[#1D2C11]'
                          }`}
                      >
                        Manual ({selectedCrops.length}/4)
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectionMode('auto_suggest')}
                        className={`rounded-full px-2.5 py-0.5 transition-colors cursor-pointer ${selectionMode === 'auto_suggest'
                            ? 'bg-[#2D5512] text-white shadow-xs'
                            : 'text-[#58654E] hover:text-[#1D2C11]'
                          }`}
                      >
                        Saran AI
                      </button>
                    </div>
                  </div>

                  <p className="mb-2 text-[10px] text-[#7A8472]">
                    {selectionMode === 'manual'
                      ? `Dipilih ${selectedCrops.length} komoditas — lahan otomatis dibagi menjadi ${zoneCount} zona.`
                      : 'Agen AI akan mengevaluasi seluruh 4 komoditas resmi MVP di setiap zona.'}
                  </p>

                  {selectionMode === 'auto_suggest' ? (
                    <div className="rounded-2xl border border-[#DCE5D5] bg-[#EEF4E5] p-3 animate-auth-fade-slide">
                      <div className="flex items-start gap-2.5">
                        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2D5512] text-white">
                          <Sparkles className="h-3 w-3" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11.5px] font-bold text-[#1D2C11]">
                            Mode Saran AI Aktif
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            {MVP_CROP_CATALOG.map((crop) => (
                              <span
                                key={crop.id}
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5D5] bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#2E3629]"
                              >
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: crop.color_hex }}
                                />
                                <span>{crop.display_name}</span>
                              </span>
                            ))}
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <span className="text-[10px] font-semibold text-[#58654E]">
                              Jumlah Zona:
                            </span>
                            <div className="flex items-center gap-1">
                              {([1, 2, 3, 4] as ZoneCount[]).map((cnt) => (
                                <button
                                  key={cnt}
                                  type="button"
                                  onClick={() => setAiZoneCount(cnt)}
                                  className={`h-5 w-6 rounded-full text-[10.5px] font-bold transition-colors cursor-pointer ${aiZoneCount === cnt
                                      ? 'bg-[#2D5512] text-white'
                                      : 'bg-white text-[#4E5B46] hover:bg-[#E2EAD6]'
                                    }`}
                                >
                                  {cnt}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5 animate-auth-fade-slide">
                      {MVP_CROP_CATALOG.map((crop) => {
                        const isChecked = selectedCrops.includes(crop.id);

                        return (
                          <button
                            key={crop.id}
                            type="button"
                            onClick={() => handleToggleCrop(crop.id)}
                            className={`flex items-center justify-between gap-2 rounded-full border px-3 py-1.5 text-left transition-all cursor-pointer ${isChecked
                                ? 'border-[#2D5512] bg-[#F1F6EB] shadow-2xs'
                                : 'border-[#DCE5D5] bg-white hover:border-[#A8BD95]'
                              }`}
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: crop.color_hex }}
                              />
                              <span className="truncate text-[12px] font-semibold text-[#1D2C11]">
                                {crop.display_name}
                              </span>
                            </div>
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${isChecked
                                  ? 'border-[#2D5512] bg-[#2D5512] text-white'
                                  : 'border-[#C7CFC1] bg-white'
                                }`}
                            >
                              {isChecked && (
                                <Check className="h-2.5 w-2.5 stroke-[3]" />
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Template Bentuk Zona (Dinamis sesuai jumlah zona/komoditas) */}
                <div className="mb-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D2C11]">
                      <Grid2x2 className="h-3.5 w-3.5 text-[#2D5512]" />
                      <span>
                        Template Bentuk Zona{' '}
                        <span className="text-[10px] font-normal text-[#7A8472]">
                          ({zoneCount} zona)
                        </span>
                      </span>
                    </span>
                    <span className="rounded-full bg-[#EEF3E6] px-2 py-0.5 text-[10px] font-semibold text-[#58654E]">
                      {activeLayoutLabel}
                    </span>
                  </div>

                  <div
                    className={`grid gap-1.5 ${availableLayoutOptions.length === 1
                        ? 'grid-cols-1'
                        : availableLayoutOptions.length === 2
                          ? 'grid-cols-2'
                          : 'grid-cols-3'
                      }`}
                  >
                    {availableLayoutOptions.map((opt) => {
                      const isActive = gridLayout === opt.layout;
                      return (
                        <button
                          key={opt.layout}
                          type="button"
                          onClick={() => setGridLayout(opt.layout)}
                          className={`flex flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2 text-center transition-all cursor-pointer ${isActive
                              ? 'border-[#2D5512] bg-[#2D5512] text-white shadow-sm'
                              : 'border-[#DCE5D5] bg-[#FAFBF7] text-[#2E3629] hover:border-[#9EB58A] hover:bg-[#EEF3E6]'
                            }`}
                        >
                          <LayoutPreviewSvg layout={opt.layout} active={isActive} />
                          <span className="text-[10.5px] font-semibold leading-tight">
                            {opt.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Kartu Pemindaian Spasial & Profil Tanah Otomatis (Read-Only) */}
                <div className="rounded-2xl border border-[#DCE5D5] bg-[#EEF4E5] p-3">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-[#1D2C11]">
                      <ScanSearch className="h-3.5 w-3.5 shrink-0 text-[#2D5512]" />
                      <span>Pemindaian Spasial &amp; Profil Tanah</span>
                    </div>
                    {isScanningSpatial ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-[#2D5512]">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Memindai...
                      </span>
                    ) : (
                      <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-medium text-[#58654E]">
                        Otomatis
                      </span>
                    )}
                  </div>

                  {isScanningSpatial ? (
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <div
                          key={i}
                          className="h-11 animate-pulse rounded-xl bg-white/75"
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                      <div className="min-w-0 rounded-xl border border-[#E5EBE0] bg-white/95 px-2.5 py-1.5">
                        <p className="flex items-center gap-1 text-[10px] text-[#7A8472]">
                          <Mountain className="h-2.5 w-2.5 shrink-0 text-[#2D5512]" />
                          Elevasi
                        </p>
                        <p className="mt-0.5 truncate text-[11.5px] font-bold text-[#1D2C11] tabular-nums">
                          {elevationGrid.min_m}–{elevationGrid.max_m} mdpl
                        </p>
                      </div>

                      <div className="min-w-0 rounded-xl border border-[#E5EBE0] bg-white/95 px-2.5 py-1.5">
                        <p className="flex items-center gap-1 text-[10px] text-[#7A8472]">
                          <Compass className="h-2.5 w-2.5 shrink-0 text-[#2D5512]" />
                          Kemiringan
                        </p>
                        <p className="mt-0.5 text-[11.5px] font-bold text-[#1D2C11] tabular-nums">
                          {elevationGrid.slope_deg.toFixed(1)}°
                        </p>
                      </div>

                      <div className="min-w-0 rounded-xl border border-[#E5EBE0] bg-white/95 px-2.5 py-1.5">
                        <p className="text-[10px] text-[#7A8472]">
                          pH &amp; Organik
                        </p>
                        <p className="mt-0.5 truncate text-[11.5px] font-bold text-[#1D2C11] tabular-nums">
                          pH {soilProfile.ph_level.toFixed(1)} ·{' '}
                          {soilProfile.organic_matter_pct.toFixed(1)}%
                        </p>
                      </div>

                      <div className="col-span-2 min-w-0 rounded-xl border border-[#E5EBE0] bg-white/95 px-2.5 py-1.5 sm:col-span-1">
                        <p className="flex items-center gap-1 text-[10px] text-[#7A8472]">
                          <Layers className="h-2.5 w-2.5 shrink-0 text-[#2D5512]" />
                          Tekstur Tanah
                        </p>
                        <p
                          title={soilProfile.soil_texture}
                          className="mt-0.5 truncate text-[11px] font-bold text-[#1D2C11]"
                        >
                          {soilProfile.soil_texture}
                        </p>
                      </div>

                      <div className="min-w-0 rounded-xl border border-[#E5EBE0] bg-white/95 px-2.5 py-1.5">
                        <p className="flex items-center gap-1 text-[10px] text-[#7A8472]">
                          <Droplets className="h-2.5 w-2.5 shrink-0 text-[#2D5512]" />
                          Kelembapan
                        </p>
                        <p className="mt-0.5 text-[11.5px] font-bold text-[#1D2C11]">
                          {moistureLabel}
                        </p>
                      </div>

                      <div className="min-w-0 rounded-xl border border-[#E5EBE0] bg-white/95 px-2.5 py-1.5">
                        <p className="text-[10px] text-[#7A8472]">Drainase</p>
                        <p className="mt-0.5 text-[11.5px] font-bold text-[#1D2C11] tabular-nums">
                          {soilProfile.drainage_score}/100
                        </p>
                      </div>
                    </div>
                  )}

                  <p className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#7A8472]">
                    <span>
                      Elevasi:{' '}
                      <strong className="font-semibold text-[#58654E]">
                        {elevationGrid.source_label}
                      </strong>
                    </span>
                    <span>
                      Ref. Tanah:{' '}
                      <strong className="font-semibold text-[#58654E]">
                        {soilProfile.region_name.split(',')[0]}
                      </strong>
                    </span>
                  </p>
                </div>
              </section>

              {/* ================= PANEL KANAN: PETA BATAS LAHAN & PEMBAGIAN ZONA ================= */}
              <section className="flex min-w-0 flex-col rounded-3xl border border-[#E3E9DC] bg-white p-4 shadow-[0_4px_16px_-4px_rgba(34,58,16,0.07)] lg:col-span-7">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#EDF1E8] pb-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EEF3E6] text-[#2D5512]">
                      <MapIcon className="h-3.5 w-3.5" />
                    </div>
                    <h2 className="truncate text-[14.5px] font-bold tracking-tight text-[#1D2C11]">
                      2. Peta Batas Lahan &amp; Pembagian Zona
                    </h2>
                  </div>

                  <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#DCE5D5] bg-[#FAFBF7] px-2.5 py-0.5 text-[10.5px] font-medium text-[#58654E] tabular-nums">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#2D5512]" />
                    <span>{formatCoordPair(centroid[0], centroid[1])}</span>
                  </div>
                </div>

                {/* Kanvas Peta Leaflet 2D */}
                <div className="h-[380px] flex-1 sm:h-[440px] lg:h-auto lg:min-h-[450px]">
                  <FarmPolygonMap
                    polygon={polygon}
                    zones={zones}
                    selectedZoneId={activeZone.zone_code}
                    flyTrigger={flyTrigger}
                    onPolygonDrag={(next) => setPolygon(next)}
                    onPolygonCommit={(next) => {
                      setPolygon(next);
                      void runSpatialScan(next, false);
                    }}
                    onSelectZone={(id) => setSelectedZoneId(id)}
                    onResetPolygon={handleResetPolygon}
                  />
                </div>

                {/* Ringkasan Metrik Bawah Peta */}
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EDF1E8] bg-[#FAFBF7] px-3.5 py-2 text-[11px] text-[#58654E] sm:text-xs">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span>
                      Luas:{' '}
                      <strong className="text-[#1D2C11] tabular-nums">
                        {totalAreaHa.toFixed(2).replace('.', ',')} Ha
                      </strong>
                    </span>
                    <span className="text-[#B6C4AA]">•</span>
                    <span>
                      Elevasi:{' '}
                      <strong className="text-[#1D2C11] tabular-nums">
                        {elevationGrid.min_m}–{elevationGrid.max_m} mdpl
                      </strong>
                    </span>
                    <span className="text-[#B6C4AA]">•</span>
                    <span>
                      Zona:{' '}
                      <strong className="text-[#1D2C11]">
                        {zoneCount} ({activeLayoutLabel})
                      </strong>
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-[#2D5512]">
                    {elevationGrid.source_label}
                  </span>
                </div>

                {isQuotaReached && (
                  <p className="mt-3 rounded-2xl border border-[#FCD34D] bg-[#FFFBEB] px-3.5 py-2 text-[11px] font-medium text-[#92400E]">
                    Kuota maksimal {MAX_FARMS_PER_ACCOUNT} lahan per akun tercapai.
                    Hapus salah satu lahan uji coba di menu akun pojok kanan atas
                    untuk menyimpan lahan baru.
                  </p>
                )}

                {/* Tombol CTA Utama */}
                <button
                  type="button"
                  onClick={() => void handleCreateFarmAndProceed()}
                  disabled={isSubmitting || isQuotaReached}
                  className="group mt-3.5 flex w-full items-center justify-center gap-2 rounded-full bg-[#2D5512] px-6 py-3 text-sm font-semibold text-white shadow-[0_4px_14px_-2px_rgba(34,58,16,0.22)] transition-all duration-200 hover:bg-[#23430D] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Menyimpan Poligon &amp; Menyiapkan Diorama 3D...</span>
                    </>
                  ) : (
                    <>
                      <span>Bangun Kembaran Lahan 3D &amp; Lanjut Analisis</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>

                <p className="mt-2 text-center text-[10.5px] text-[#6A7463]">
                  <strong>Decision Support:</strong> petak.in menyajikan sintesis
                  data spasial &amp; pasar tanpa prediksi Rupiah, profit, hasil
                  panen, jadwal tanam, maupun BEP.
                </p>
              </section>
            </div>
          </main>
        </div>
        );
}
