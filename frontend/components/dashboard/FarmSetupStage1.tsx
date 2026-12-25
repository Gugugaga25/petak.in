'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  Compass,
  Droplets,
  FolderOpen,
  Grid2x2,
  Layers,
  Loader2,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Mountain,
  RotateCcw,
  ScanSearch,
  Search,
  Sparkles,
  Sprout,
  Trash2,
} from 'lucide-react';
import PetakLogo from '@/components/PetakLogo';
import {
  MAX_FARMS_PER_ACCOUNT,
  MVP_CROP_CATALOG,
  ZONE_PRESET_MAP,
  type ElevationGridData,
  type GeocodeResult,
  type PlantedCrop,
  type QuadPolygon,
  type SelectionMode,
  type ZoneCount,
  type ZoneId,
} from '@/types/scene';
import {
  createDefaultQuadAround,
  formatCoordPair,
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
      <div className="flex h-full min-h-[420px] w-full flex-col items-center justify-center gap-3 rounded-2xl border border-[#C8D6BC] bg-[#E7F0DF]/70 text-[#4E5B46]">
        <Loader2 className="h-6 w-6 animate-spin text-[#325711]" />
        <p className="text-xs font-medium">Memuat peta 2D Leaflet...</p>
      </div>
    ),
  }
);

const DEMO_LAT = -6.7238;
const DEMO_LON = 107.0245;

const ZONE_COUNT_OPTIONS: Array<{
  count: ZoneCount;
  layoutLabel: string;
  title: string;
}> = [
    { count: 1, layoutLabel: '1×1', title: '1 Zona' },
    { count: 2, layoutLabel: '1×2', title: '2 Zona' },
    { count: 3, layoutLabel: '1×3', title: '3 Zona' },
    { count: 4, layoutLabel: '2×2', title: '4 Zona' },
  ];

export default function FarmSetupStage1() {
  const router = useRouter();
  const farms = useFarmStore((s) => s.farms);
  const addFarm = useFarmStore((s) => s.addFarm);
  const removeFarm = useFarmStore((s) => s.removeFarm);
  const setActiveFarmId = useFarmStore((s) => s.setActiveFarmId);

  // State Form Stage 1 (kosong di awal agar contoh tampil sebagai placeholder abu-abu pudar)
  const [farmName, setFarmName] = useState('');
  const [addressQuery, setAddressQuery] = useState('');
  const [mapSearchInput, setMapSearchInput] = useState('');
  const [geocodeCandidates, setGeocodeCandidates] = useState<GeocodeResult[]>(
    []
  );
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);
  const [isLocatingGps, setIsLocatingGps] = useState(false);

  // Poligon 4 titik & preset zona (1 / 2 / 3 / 4)
  const [polygon, setPolygon] = useState<QuadPolygon>(() =>
    createDefaultQuadAround(DEMO_LAT, DEMO_LON, 108, 84)
  );
  const [zoneCount, setZoneCount] = useState<ZoneCount>(4);
  const [selectedZoneId, setSelectedZoneId] = useState<ZoneId>('Z-A');
  const [flyTrigger, setFlyTrigger] = useState(0);

  // Mode pemilihan komoditas (manual 1-4 | auto_suggest)
  const [selectionMode, setSelectionMode] = useState<SelectionMode>('manual');
  const [selectedCrops, setSelectedCrops] = useState<PlantedCrop[]>([
    'padi',
    'cabai_rawit',
    'jagung',
    'tomat',
  ]);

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

  // UI state (saved farms drawer, submit, feedback)
  const [isFarmsMenuOpen, setIsFarmsMenuOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackInfo, setFeedbackInfo] = useState<string | null>(null);
  const scanRequestIdRef = useRef(0);

  const gridLayout = ZONE_PRESET_MAP[zoneCount];
  const isQuotaReached = farms.length >= MAX_FARMS_PER_ACCOUNT;

  // Hitung profil tanah & profil per zona secara reaktif setiap poligon / preset berubah
  const { soilProfile, zones, totalAreaHa, centroid } = useMemo(
    () => buildSoilAndZoneProfiles(polygon, gridLayout, elevationGrid),
    [polygon, gridLayout, elevationGrid]
  );

  // Pastikan selectedZoneId selalu valid ketika preset zona dikecilkan (mis. 4 -> 2)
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

  const handleGeocodeSearch = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) {
      setFeedbackError('Masukkan nama desa, kecamatan, kota, atau koordinat terlebih dahulu.');
      return;
    }

    setIsSearchingAddress(true);
    setFeedbackError(null);
    setFeedbackInfo(null);

    try {
      const results = await geocodeAddress(trimmed);
      if (results.length === 0) {
        setFeedbackError('Lokasi tidak ditemukan. Coba gunakan nama kecamatan/kota atau koordinat.');
        return;
      }

      if (results.length === 1) {
        const top = results[0];
        applyLocationCenter(top.lat, top.lon, top.short_label);
        setFeedbackInfo(`Peta diarahkan ke ${top.short_label}. Profil tanah & elevasi diperbarui.`);
      } else {
        setGeocodeCandidates(results);
        const top = results[0];
        applyLocationCenter(top.lat, top.lon, top.short_label);
        setFeedbackInfo(
          `Ditemukan ${results.length} lokasi. Menampilkan ${top.short_label} (klik saran lain jika perlu).`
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
        setFeedbackInfo('Koordinat GPS ditemukan. Poligon 4 titik & pemindaian tanah diperbarui.');
        setIsLocatingGps(false);
      },
      () => {
        setFeedbackError(
          'Izin GPS ditolak atau tidak tersedia. Gunakan pencarian alamat sebagai gantinya.'
        );
        setIsLocatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const handleLoadDemoData = () => {
    setFarmName('Koperasi Tani Mekar Jaya - Blok Utara');
    setAddressQuery('Kec. Cipanas, Kab. Cianjur, Jawa Barat');
    setMapSearchInput('');
    setZoneCount(4);
    setSelectedZoneId('Z-A');
    setSelectionMode('manual');
    setSelectedCrops(['padi', 'cabai_rawit', 'jagung', 'tomat']);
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
        if (prev.length === 1) return prev; // Minimal 1 komoditas aktif pada mode manual
        return prev.filter((c) => c !== cropId);
      }
      return [...prev, cropId];
    });
  };

  const handleZoneCountChange = (nextCount: ZoneCount) => {
    setZoneCount(nextCount);
    const validIds: ZoneId[] =
      nextCount === 1
        ? ['Z-A']
        : nextCount === 2
          ? ['Z-A', 'Z-B']
          : nextCount === 3
            ? ['Z-A', 'Z-B', 'Z-C']
            : ['Z-A', 'Z-B', 'Z-C', 'Z-D'];
    if (!validIds.includes(selectedZoneId)) {
      setSelectedZoneId('Z-A');
    }
  };

  const handleStartNewFarmDraft = () => {
    setIsFarmsMenuOpen(false);
    setFarmName('');
    setAddressQuery('');
    setMapSearchInput('');
    setGeocodeCandidates([]);
    setFeedbackError(null);
    setFeedbackInfo(
      'Siap menambah lahan baru. Masukkan Desa/Kecamatan atau koordinat lalu geser poligon ke petak lahan Anda.'
    );
  };
  const handleResetPolygon = () => {
    const resetQuad = createDefaultQuadAround(centroid[0], centroid[1], 108, 84);
    setPolygon(resetQuad);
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
    if (!addressQuery.trim()) {
      setFeedbackError('Alamat / Lokasi Lahan wajib diisi.');
      return;
    }
    if (selectionMode === 'manual' && selectedCrops.length === 0) {
      setFeedbackError('Pilih minimal 1 komoditas atau ubah ke mode Saran AI.');
      return;
    }
    if (isQuotaReached) {
      setFeedbackError(
        `Kuota maksimal ${MAX_FARMS_PER_ACCOUNT} lahan per akun tercapai. Hapus salah satu lahan uji coba di menu "Lahan Saya" untuk menambah lahan baru.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createFarmApi({
        name: farmName.trim(),
        address_query: addressQuery.trim(),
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

  return (
    <div className="min-h-screen bg-[#DCE9C0]/55 text-[#1F241D]">
      {/* ================= TOP BAR ================= */}
      <header className="sticky top-0 z-40 border-b border-[#C5D5B8] bg-[#FAFBF5]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center transition-transform duration-200 hover:scale-[1.02]"
            >
              <PetakLogo iconClassName="h-6 w-auto" textClassName="text-[18px]" />
            </Link>
            <span className="hidden h-5 w-px bg-[#DCE2D7] sm:inline-block" />
            <span className="hidden text-xs font-medium text-[#55644C] sm:inline-block">
              Spatial Decision Twin
            </span>
          </div>

          {/* Center Stage Pill + Multi-Farm Quota Switcher */}
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#325711] px-4 py-1.5 text-xs font-semibold text-white shadow-sm">
              <span>Stage 1 · Setup &amp; Batas Lahan</span>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setIsFarmsMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE2D7] bg-[#EAEFE4] px-3.5 py-1.5 text-xs font-semibold text-[#2C3A24] transition-colors hover:bg-[#DFE7D6] cursor-pointer"
              >
                <FolderOpen className="h-3.5 w-3.5 text-[#325711]" />
                <span>Lahan Saya</span>
                <span className="rounded-full bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#325711] tabular-nums">
                  {farms.length}/{MAX_FARMS_PER_ACCOUNT}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${isFarmsMenuOpen ? 'rotate-180' : ''
                    }`}
                />
              </button>

              {isFarmsMenuOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#C8D6BC] bg-[#FAFBF5] p-3 shadow-xl z-50">
                  <div className="mb-2 flex items-center justify-between border-b border-[#EAEFE4] pb-2">
                    <span className="text-xs font-bold text-[#1F241D]">
                      Daftar Lahan Tersimpan
                    </span>
                    <span className="font-mono text-[10px] text-[#55644C] tabular-nums">
                      Kuota {farms.length}/{MAX_FARMS_PER_ACCOUNT}
                    </span>
                  </div>

                  <div className="max-h-64 space-y-2 overflow-y-auto pr-0.5">
                    {farms.map((farm) => (
                      <div
                        key={farm.id}
                        className="flex items-start justify-between gap-2 rounded-xl border border-[#DCE2D7] bg-white p-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setActiveFarmId(farm.id);
                            setIsFarmsMenuOpen(false);
                            router.push(`/dashboard/${farm.id}`);
                          }}
                          className="flex-1 text-left cursor-pointer group"
                        >
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-[#1F241D] group-hover:text-[#325711] line-clamp-1">
                              {farm.name}
                            </p>
                            {farm.is_seeded && (
                              <span className="shrink-0 rounded-full bg-[#E7F0DF] px-1.5 py-0.5 text-[9px] font-semibold text-[#325711]">
                                Demo
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#5F6859] line-clamp-1">
                            {farm.address_query}
                          </p>
                          <p className="mt-1 font-mono text-[10px] text-[#4E5B46] tabular-nums">
                            {farm.area_hectares.toFixed(2)} Ha · {farm.zone_count} Zona ·{' '}
                            {farm.elevation_grid.min_m}–{farm.elevation_grid.max_m} mdpl
                          </p>
                          <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-[#325711]">
                            Buka Analisis 3D →
                          </span>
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

                  <div className="mt-2.5 border-t border-[#EAEFE4] pt-2.5">
                    <button
                      type="button"
                      disabled={isQuotaReached}
                      onClick={handleStartNewFarmDraft}
                      className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#325711] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#27460D] disabled:opacity-50 cursor-pointer"
                    >
                      <span>
                        {isQuotaReached
                          ? `Kuota Penuh (${MAX_FARMS_PER_ACCOUNT}/${MAX_FARMS_PER_ACCOUNT})`
                          : '+ Tambah Lahan Baru'}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Action */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleLoadDemoData}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE2D7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2E3629] shadow-sm transition-all hover:bg-[#EAEFE4] active:scale-[0.98] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#325711]" />
              <span>Isi Otomatis Data Demo</span>
            </button>
          </div>
        </div>
      </header>

      {/* ================= MAIN 2-COLUMN WORKSPACE ================= */}
      <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
        {/* Alert Feedback */}
        {feedbackError && (
          <div className="mb-4 flex items-center gap-2.5 rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#991B1B]">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#DC2626]" />
            <span>{feedbackError}</span>
          </div>
        )}
        {feedbackInfo && !feedbackError && (
          <div className="mb-4 flex items-center justify-between gap-2.5 rounded-2xl border border-[#C5D5B8] bg-[#FAFBF5] px-4 py-2.5 text-xs text-[#2C3A24]">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-[#325711]" />
              <span>{feedbackInfo}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackInfo(null)}
              className="text-[11px] font-semibold text-[#55644C] hover:text-[#1F241D] cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* ================= PANEL KIRI: 1. PROFIL LOKASI & PARAMETER USAHA ================= */}
          <section className="flex flex-col justify-between rounded-3xl border border-[#C8D6BC] bg-[#FAFBF5] p-5 shadow-sm xl:col-span-5">
            <div>
              {/* Panel Header */}
              <div className="mb-5 flex items-center justify-between gap-2 border-b border-[#EAEFE4] pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E7F0DF] text-[#325711]">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <h1 className="text-sm font-bold text-[#1F241D] sm:text-[15px]">
                    1. Profil Lokasi &amp; Parameter Usaha
                  </h1>
                </div>
                <span className="rounded-full border border-[#DCE2D7] bg-[#F3F6EE] px-2.5 py-1 font-mono text-[10px] font-semibold text-[#4E5B46]">
                  Skenario Validasi/Simulasi
                </span>
              </div>

              {/* Input Nama Lahan */}
              <div className="mb-4">
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="farm-name"
                    className="text-xs font-semibold text-[#2E3629]"
                  >
                    Nama Lahan / Koperasi
                  </label>
                  <span className="text-[11px] text-[#6A7463]">
                    Unit Hamparan Kelompok Tani
                  </span>
                </div>
                <input
                  id="farm-name"
                  type="text"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  placeholder="cth: Koperasi Tani Mekar Jaya - Blok Utara"
                  className="w-full rounded-full border border-[#DCE2D7] bg-[#F4F6EF] px-4 py-2.5 text-sm font-medium text-[#1F241D] transition-colors focus:border-[#325711] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#325711]/25 placeholder:text-[#98A192]"
                />
              </div>

              {/* Input Alamat / Lokasi + Cari + GPS (FR-03) */}
              <div className="mb-4">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="farm-address"
                    className="text-xs font-semibold text-[#2E3629]"
                  >
                    Alamat / Lokasi Lahan
                  </label>
                  <button
                    type="button"
                    onClick={handleUseGps}
                    disabled={isLocatingGps}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE2D7] bg-white px-3 py-1 text-[11px] font-semibold text-[#2E3629] transition-colors hover:bg-[#EAEFE4] disabled:opacity-60 cursor-pointer"
                  >
                    {isLocatingGps ? (
                      <Loader2 className="h-3 w-3 animate-spin text-[#325711]" />
                    ) : (
                      <LocateFixed className="h-3 w-3 text-[#325711]" />
                    )}
                    <span>Gunakan GPS</span>
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleGeocodeSearch(addressQuery);
                  }}
                  className="flex items-center gap-2"
                >
                  <div className="relative flex-1">
                    <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F8978]" />
                    <input
                      id="farm-address"
                      type="text"
                      value={addressQuery}
                      onChange={(e) => setAddressQuery(e.target.value)}
                      placeholder="cth: Kec. Cipanas, Kab. Cianjur, Jawa Barat"
                      className="w-full rounded-full border border-[#DCE2D7] bg-white py-2.5 pl-10 pr-4 text-sm text-[#1F241D] transition-colors focus:border-[#325711] focus:outline-none focus:ring-2 focus:ring-[#325711]/25 placeholder:text-[#98A192]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSearchingAddress}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#325711] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#27460D] disabled:opacity-60 cursor-pointer"
                  >
                    {isSearchingAddress ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Search className="h-3.5 w-3.5" />
                    )}
                    <span>Cari</span>
                  </button>
                </form>

                <p className="mt-1.5 text-[10.5px] leading-relaxed text-[#5F6859]">
                  Tips: Ketik Desa/Kecamatan, tempel koordinat Google Maps, atau geser peta ke titik
                  lahan lalu klik <strong>Pindah ke Tengah Peta</strong>.
                </p>

                {/* Saran hasil geocoding bila > 1 */}
                {geocodeCandidates.length > 1 && (
                  <div className="mt-2 rounded-2xl border border-[#DCE2D7] bg-white p-1.5 shadow-sm">
                    <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#6A7463]">
                      Pilih hasil lokasi terdekat
                    </p>
                    {geocodeCandidates.map((cand, idx) => (
                      <button
                        key={`${cand.lat}-${cand.lon}-${idx}`}
                        type="button"
                        onClick={() =>
                          applyLocationCenter(cand.lat, cand.lon, cand.short_label)
                        }
                        className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs text-[#2E3629] transition-colors hover:bg-[#EAEFE4] cursor-pointer"
                      >
                        <span className="line-clamp-1">{cand.display_name}</span>
                        <span className="shrink-0 font-mono text-[10px] text-[#55644C] tabular-nums">
                          {cand.lat.toFixed(3)}, {cand.lon.toFixed(3)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Preset Pembagian Zona (1 / 2 / 3 / 4 Zona — FR-04) */}
              <div className="mb-4">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2E3629]">
                    <Grid2x2 className="h-3.5 w-3.5 text-[#325711]" />
                    <span>Preset Pembagian Zona Lahan</span>
                  </span>
                  <span className="font-mono text-[11px] text-[#55644C]">
                    Layout {gridLayout}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {ZONE_COUNT_OPTIONS.map((opt) => {
                    const isActive = zoneCount === opt.count;
                    return (
                      <button
                        key={opt.count}
                        type="button"
                        onClick={() => handleZoneCountChange(opt.count)}
                        className={`flex flex-col items-center justify-center rounded-2xl border py-2 px-2 text-center transition-all cursor-pointer ${isActive
                          ? 'border-[#325711] bg-[#325711] text-white shadow-sm'
                          : 'border-[#DCE2D7] bg-white text-[#2E3629] hover:border-[#9EB58A] hover:bg-[#F3F7EE]'
                          }`}
                      >
                        <span className="text-xs font-bold">{opt.title}</span>
                        <span
                          className={`mt-0.5 font-mono text-[10px] ${isActive ? 'text-[#DCE9C0]' : 'text-[#6A7463]'
                            }`}
                        >
                          {opt.layoutLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Kartu Pemindaian Spasial & Profil Tanah Otomatis (Read-Only — FR-03) */}
              <div className="mb-5 rounded-2xl border border-[#C8D6BC] bg-[#EEF4E5] p-3.5">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#1F241D]">
                    <ScanSearch className="h-4 w-4 text-[#325711]" />
                    <span>Pemindaian Spasial &amp; Profil Tanah Otomatis</span>
                  </div>
                  {isScanningSpatial ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#325711]">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Memindai...
                    </span>
                  ) : (
                    <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-[#325711]">
                      Read-Only · Otomatis
                    </span>
                  )}
                </div>

                {isScanningSpatial ? (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-12 animate-pulse rounded-xl bg-white/75"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <div className="rounded-xl border border-[#DCE2D7] bg-white/90 px-2.5 py-2">
                      <p className="flex items-center gap-1 text-[10px] text-[#5F6859]">
                        <Mountain className="h-3 w-3 text-[#325711]" />
                        Elevasi
                      </p>
                      <p className="mt-0.5 font-mono text-xs font-bold text-[#1F241D] tabular-nums">
                        {elevationGrid.min_m}–{elevationGrid.max_m} mdpl
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#DCE2D7] bg-white/90 px-2.5 py-2">
                      <p className="flex items-center gap-1 text-[10px] text-[#5F6859]">
                        <Compass className="h-3 w-3 text-[#325711]" />
                        Kemiringan
                      </p>
                      <p className="mt-0.5 font-mono text-xs font-bold text-[#1F241D] tabular-nums">
                        {elevationGrid.slope_deg.toFixed(1)}°
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#DCE2D7] bg-white/90 px-2.5 py-2">
                      <p className="text-[10px] text-[#5F6859]">pH &amp; Organik</p>
                      <p className="mt-0.5 font-mono text-xs font-bold text-[#1F241D] tabular-nums">
                        pH {soilProfile.ph_level.toFixed(1)} ·{' '}
                        {soilProfile.organic_matter_pct.toFixed(1)}%
                      </p>
                    </div>

                    <div className="col-span-2 rounded-xl border border-[#DCE2D7] bg-white/90 px-2.5 py-2 sm:col-span-1">
                      <p className="flex items-center gap-1 text-[10px] text-[#5F6859]">
                        <Layers className="h-3 w-3 text-[#325711]" />
                        Tekstur Tanah
                      </p>
                      <p className="mt-0.5 truncate text-[11px] font-bold text-[#1F241D]">
                        {soilProfile.soil_texture}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#DCE2D7] bg-white/90 px-2.5 py-2">
                      <p className="flex items-center gap-1 text-[10px] text-[#5F6859]">
                        <Droplets className="h-3 w-3 text-[#325711]" />
                        Kelembapan
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-[#1F241D]">
                        {moistureLabel}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#DCE2D7] bg-white/90 px-2.5 py-2">
                      <p className="text-[10px] text-[#5F6859]">Drainase</p>
                      <p className="mt-0.5 font-mono text-xs font-bold text-[#1F241D] tabular-nums">
                        {soilProfile.drainage_score}/100
                      </p>
                    </div>
                  </div>
                )}

                <p className="mt-2.5 flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#4E5B46]">
                  <span>
                    Elevasi: <strong>{elevationGrid.source_label}</strong>
                  </span>
                  <span>
                    Ref. Tanah: <strong>{soilProfile.region_name.split(',')[0]}</strong>
                  </span>
                </p>
              </div>

              {/* Kandidat Komoditas Simulasi (4 Komoditas Resmi MVP + Manual / Auto Suggest) */}
              <div className="mb-5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Sprout className="h-4 w-4 text-[#325711]" />
                    <span className="text-xs font-bold text-[#1F241D]">
                      Kandidat Komoditas Simulasi
                    </span>
                  </div>

                  {/* Toggle selection_mode: manual vs auto_suggest */}
                  <div className="inline-flex rounded-full bg-[#EAEFE4] p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setSelectionMode('manual')}
                      className={`rounded-full px-3 py-1 transition-colors cursor-pointer ${selectionMode === 'manual'
                        ? 'bg-[#325711] text-white shadow-sm'
                        : 'text-[#4E5B46] hover:text-[#1F241D]'
                        }`}
                    >
                      Manual ({selectedCrops.length}/4)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectionMode('auto_suggest')}
                      className={`rounded-full px-3 py-1 transition-colors cursor-pointer ${selectionMode === 'auto_suggest'
                        ? 'bg-[#325711] text-white shadow-sm'
                        : 'text-[#4E5B46] hover:text-[#1F241D]'
                        }`}
                    >
                      Saran AI
                    </button>
                  </div>
                </div>

                <p className="mb-2.5 text-[11px] text-[#5F6859]">
                  {selectionMode === 'manual'
                    ? 'Pilih sendiri 1–4 komoditas yang ingin Anda tanam untuk disimulasikan pada analisis 3D.'
                    : 'Belum yakin mau menanam apa? Biarkan Agen AI memilihkan kombinasi terbaik dari 4 komoditas resmi.'}
                </p>

                {selectionMode === 'auto_suggest' ? (
                  <div className="rounded-2xl border border-[#C8D6BC] bg-[#EEF4E5] p-3.5 animate-auth-fade-slide">
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#325711] text-white">
                        <Sparkles className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#1F241D]">
                          Mode Saran AI Aktif (Otomatis)
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#4E5B46]">
                          Di tahap analisis 3D nanti, Agen AI akan membandingkan kecocokan tanah,
                          elevasi, dan sinyal pasar untuk menyarankan komoditas terbaik di setiap
                          zona secara otomatis.
                        </p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          {MVP_CROP_CATALOG.map((crop) => (
                            <span
                              key={crop.id}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE2D7] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2E3629]"
                            >
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: crop.color_hex }}
                              />
                              <span>{crop.display_name}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 animate-auth-fade-slide">
                    {MVP_CROP_CATALOG.map((crop) => {
                      const isChecked = selectedCrops.includes(crop.id);

                      return (
                        <button
                          key={crop.id}
                          type="button"
                          onClick={() => handleToggleCrop(crop.id)}
                          className={`flex flex-col rounded-2xl border p-3 text-left transition-all cursor-pointer ${isChecked
                            ? 'border-[#325711] bg-[#F3F7EC] shadow-xs'
                            : 'border-[#DCE2D7] bg-white hover:border-[#A8BD95]'
                            }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: crop.color_hex }}
                              />
                              <span className="text-xs font-bold text-[#1F241D]">
                                {crop.display_name}
                              </span>
                            </div>
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${isChecked
                                ? 'border-[#325711] bg-[#325711] text-white'
                                : 'border-[#C7CFC1] bg-white'
                                }`}
                            >
                              {isChecked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                            </span>
                          </div>

                          <p className="mt-1 text-[10px] leading-snug text-[#5F6859]">
                            {crop.agronomy_summary}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center gap-1">
                            {crop.tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full border border-[#DCE2D7] bg-white px-2 py-0.5 text-[10px] font-medium text-[#3B4A33]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Kartu Bawah: Kesiapan Parameter & Sorotan Petak */}
            <div className="rounded-2xl border border-[#C8D6BC] bg-[#F3F7EC] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#1F241D]">
                  Kesiapan Parameter &amp; Sorotan Petak ({activeZone.zone_code})
                </span>
                <span className="text-[11px] font-semibold text-[#325711]">
                  {selectionMode === 'auto_suggest'
                    ? 'Mode Saran AI (4 Komoditas)'
                    : `${selectedCrops.length} Komoditas Siap Dianalisis`}
                </span>
              </div>

              <div className="my-2 h-1.5 w-full overflow-hidden rounded-full bg-[#DCE2D7]">
                <div className="h-full w-full rounded-full bg-[#325711] transition-all duration-300" />
              </div>

              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <div>
                  <p className="text-[10px] text-[#5F6859]">Petak Disorot</p>
                  <p className="font-mono font-bold text-[#1F241D] tabular-nums">
                    {activeZone.zone_code} ({activeZone.area_hectares.toFixed(2)} ha)
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#5F6859]">Elevasi &amp; Lereng</p>
                  <p className="font-mono font-bold text-[#1F241D] tabular-nums">
                    {activeZone.elevation_avg} mdpl · {activeZone.slope_deg.toFixed(1)}°
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#5F6859]">Drainase &amp; pH</p>
                  <p className="font-mono font-bold text-[#1F241D] tabular-nums">
                    {activeZone.drainage_score}/100 · pH {activeZone.ph_level.toFixed(1)}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* ================= PANEL KANAN: 2. PETA BATAS LAHAN & PEMBAGIAN ZONA ================= */}
          <section className="flex flex-col rounded-3xl border border-[#C8D6BC] bg-[#FAFBF5] p-5 shadow-sm xl:col-span-7">
            {/* Header Panel Kanan */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#EAEFE4] pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E7F0DF] text-[#325711]">
                  <MapIcon className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-bold text-[#1F241D] sm:text-[15px]">
                  2. Peta Batas Lahan &amp; Pembagian Zona
                </h2>
              </div>

              <span className="rounded-full border border-[#DCE2D7] bg-[#F3F6EE] px-3 py-1 text-[11px] font-medium text-[#4E5B46]">
                Poligon 4 Titik
              </span>
            </div>

            {/* Search Cepat di Atas Peta + Koordinat Live */}
            <div className="mb-3.5 flex flex-col gap-2 sm:flex-row sm:items-center">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleGeocodeSearch(mapSearchInput || addressQuery);
                }}
                className="relative flex-1"
              >
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7F8978]" />
                <input
                  type="text"
                  value={mapSearchInput}
                  onChange={(e) => setMapSearchInput(e.target.value)}
                  placeholder="Cari patokan lahan, desa, atau koordinat (-6.7324, 107.0412)..."
                  className="w-full rounded-full border border-[#DCE2D7] bg-[#F4F6EF] py-2 pl-10 pr-4 text-xs text-[#1F241D] transition-colors focus:border-[#325711] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#325711]/25 placeholder:text-[#8E9887]"
                />
              </form>

              <div className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#DCE2D7] bg-[#F4F6EF] px-3.5 py-2 font-mono text-[11px] font-semibold text-[#2E3629] tabular-nums">
                <span className="h-2 w-2 rounded-full bg-[#325711]" />
                <span>{formatCoordPair(centroid[0], centroid[1])}</span>
              </div>
            </div>

            {/* Kanvas Peta Leaflet 2D (Poligon 4 Titik Draggable) */}
            <div className="min-h-[430px] flex-1 lg:min-h-[500px]">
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
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EAEFE4] bg-[#F4F6EF] px-4 py-2.5 text-xs text-[#4E5B46]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  Total Luas:{' '}
                  <strong className="font-mono text-[#1F241D] tabular-nums">
                    {totalAreaHa.toFixed(2).replace('.', ',')} Ha
                  </strong>
                </span>
                <span className="text-[#B6C4AA]">•</span>
                <span>
                  Elevasi:{' '}
                  <strong className="font-mono text-[#1F241D] tabular-nums">
                    {elevationGrid.min_m}–{elevationGrid.max_m} mdpl
                  </strong>
                </span>
                <span className="text-[#B6C4AA]">•</span>
                <span>
                  Zona Aktif:{' '}
                  <strong className="font-mono text-[#1F241D]">
                    {zoneCount} ({gridLayout})
                  </strong>
                </span>
              </div>
              <span className="text-[11px] font-medium text-[#325711]">
                {elevationGrid.source_label}
              </span>
            </div>

            {/* Peringatan Kuota 5 Lahan */}
            {isQuotaReached && (
              <p className="mt-3 rounded-2xl border border-[#FCD34D] bg-[#FFFBEB] px-3.5 py-2 text-[11px] font-medium text-[#92400E]">
                Kuota maksimal {MAX_FARMS_PER_ACCOUNT} lahan per akun tercapai. Hapus salah satu
                lahan uji coba di menu <strong>Lahan Saya</strong> untuk menyimpan lahan baru.
              </p>
            )}

            {/* Tombol CTA Utama */}
            <button
              type="button"
              onClick={() => void handleCreateFarmAndProceed()}
              disabled={isSubmitting || isQuotaReached}
              className="group mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#325711] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#27460D] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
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

            {/* Disclaimer Decision Support */}
            <p className="mt-2.5 text-center text-[11px] text-[#6A7463]">
              <strong>Decision Support · Skenario Validasi/Simulasi:</strong> petak.in menyajikan
              sintesis data spasial &amp; pasar tanpa prediksi Rupiah, profit, hasil panen, jadwal
              tanam, maupun BEP.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
