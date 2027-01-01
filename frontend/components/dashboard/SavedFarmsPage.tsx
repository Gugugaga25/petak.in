'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Box,
  CheckCircle2,
  Layers,
  LayoutGrid,
  LogOut,
  MapPin,
  Mountain,
  Plus,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import PetakLogo from '@/components/PetakLogo';
import CropBadgeIcon from '@/components/icons/CropBadgeIcon';
import FarmMiniDioramaPreview from '@/components/dashboard/FarmMiniDioramaPreview';
import {
  MAX_FARMS_PER_ACCOUNT,
  ZONE_LAYOUT_OPTIONS,
  type CropType,
  type FarmRecord,
  type SceneState,
} from '@/types/scene';
import { deleteFarmApi } from '@/lib/api/farms';
import { useFarmStore } from '@/store/useFarmStore';

const CROP_LABELS: Record<CropType, string> = {
  padi: 'Padi',
  cabai_rawit: 'Cabai Rawit',
  jagung: 'Jagung',
  tomat: 'Tomat',
  kosong: 'Kosong',
};

function getLayoutShortLabel(farm: FarmRecord): string {
  const options = ZONE_LAYOUT_OPTIONS[farm.zone_count] ?? [];
  return (
    options.find((o) => o.layout === farm.grid_layout)?.shortLabel ??
    farm.grid_layout
  );
}

function getSceneSummaryMetrics(scene?: SceneState | null) {
  if (!scene || scene.zones.length === 0) return null;
  const suitVals = scene.zones
    .map((z) => z.suitability_score)
    .filter((v): v is number => typeof v === 'number');
  const riskVals = scene.zones
    .map((z) => z.risk_score)
    .filter((v): v is number => typeof v === 'number');

  const avgSuit =
    suitVals.length > 0
      ? Math.round(suitVals.reduce((a, b) => a + b, 0) / suitVals.length)
      : null;
  const avgRisk =
    riskVals.length > 0
      ? Math.round(riskVals.reduce((a, b) => a + b, 0) / riskVals.length)
      : null;

  const riskBadgeClass =
    avgRisk === null
      ? 'bg-[#EEF3E6] text-[#58654E]'
      : avgRisk >= 70
        ? 'bg-[#FEF2F2] text-[#B91C1C]'
        : avgRisk >= 45
          ? 'bg-[#FFFBEB] text-[#B45309]'
          : 'bg-[#E9F5DD] text-[#2D5512]';

  return { avgSuit, avgRisk, riskBadgeClass };
}

export default function SavedFarmsPage() {
  const router = useRouter();
  const farms = useFarmStore((s) => s.farms);
  const activeSceneByFarm = useFarmStore((s) => s.activeSceneByFarm);
  const snapshotsByFarm = useFarmStore((s) => s.snapshotsByFarm);
  const setActiveFarmId = useFarmStore((s) => s.setActiveFarmId);
  const removeFarm = useFarmStore((s) => s.removeFarm);
  const resetStore = useFarmStore((s) => s.resetStore);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isQuotaFull = farms.length >= MAX_FARMS_PER_ACCOUNT;
  const slots = Array.from({ length: MAX_FARMS_PER_ACCOUNT }, (_, idx) => ({
    slotNumber: idx + 1,
    farm: farms[idx] ?? null,
  }));

  const handleOpenFarm = (farmId: string) => {
    setActiveFarmId(farmId);
    router.push(`/dashboard/${farmId}`);
  };

  const handleDeleteFarm = async (farmId: string) => {
    if (deletingId) return;
    setDeletingId(farmId);
    setErrorMsg(null);
    try {
      await deleteFarmApi(farmId);
      removeFarm(farmId);
      setConfirmDeleteId(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menghapus lahan tersimpan.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F2F5ED] text-[#1D2C11]">
      {/* ================= TOP BAR MINIMALIS (SERAGAM STAGE 1 & STAGE 2) ================= */}
      <header className="sticky top-0 z-40 border-b border-[#E3E9DC] bg-[#FAFBF7]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6 sm:py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex shrink-0 items-center transition-transform duration-200 hover:scale-[1.02]"
            >
              <PetakLogo iconClassName="h-6 w-auto" textClassName="text-[20px]" />
            </Link>
            <Link
              href="/dashboard"
              className="hidden items-center gap-1.5 rounded-full border border-[#DDE5D5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#2E3629] transition-colors hover:bg-[#EEF3E6] sm:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#2D5512]" />
              <span>Setup Lahan</span>
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            {!isQuotaFull ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#2D5512] px-4 py-2 text-xs font-semibold text-white shadow-[0_6px_16px_-4px_rgba(45,85,18,0.35)] transition-all hover:bg-[#23430D] active:scale-[0.98]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Lahan Baru</span>
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5D5] bg-[#EEF3E6] px-3.5 py-1.5 text-xs font-semibold text-[#58654E]">
                Kuota Lahan Penuh (5/5)
              </span>
            )}

            {/* Icon User + Hover Menu */}
            <div className="group relative">
              <button
                type="button"
                aria-label="Menu akun"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DDE5D5] bg-white text-[#2D5512] shadow-[0_2px_10px_-2px_rgba(34,58,16,0.08)] transition-all group-hover:border-[#2D5512]/40 group-hover:bg-[#EEF3E6] cursor-pointer"
              >
                <User className="h-4 w-4" />
              </button>

              <div className="invisible pointer-events-none absolute right-0 top-full z-50 w-56 pt-2 opacity-0 transition-all duration-150 group-hover:visible group-hover:pointer-events-auto group-hover:opacity-100">
                <div className="overflow-hidden rounded-2xl border border-[#E3E9DC] bg-white p-1.5 shadow-[0_12px_28px_-6px_rgba(29,44,17,0.16)]">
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
        </div>
      </header>

      {/* ================= KONTEN UTAMA: 5 SLOT CARD LAHAN TERSIMPAN ================= */}
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Header Ringkasan & Indikator Kuota 5 Slot */}
        <section className="flex flex-wrap items-end justify-between gap-4 rounded-3xl border border-[#E3E9DC] bg-white px-6 py-5 shadow-[0_6px_24px_-8px_rgba(29,44,17,0.08)]">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF4E5] px-3 py-1 text-[11px] font-bold text-[#2D5512]">
              <Box className="h-3.5 w-3.5" />
              <span>Galeri Diorama 3D Lahan</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-[#1D2C11] sm:text-2xl">
              Daftar Lahan Tersimpan
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-[#58654E] sm:text-[13px]">
              Kelola hingga {MAX_FARMS_PER_ACCOUNT} lahan tersimpan dalam satu
              akun. Klik kartu lahan untuk membuka kembali diorama 3D, analisis
              AI, simulasi <strong>PANDU</strong>, dan ekspor{' '}
              <strong>Decision Brief PDF</strong>.
            </p>
          </div>

          {/* Indikator Visual 5 Slot */}
          <div className="flex flex-col items-start gap-2 rounded-2xl border border-[#E5EBE0] bg-[#FAFBF7] px-4 py-3 sm:items-end">
            <div className="flex items-center gap-2 text-xs font-bold text-[#1D2C11]">
              <span>Slot Terpakai</span>
              <span className="rounded-full bg-[#2D5512] px-2.5 py-0.5 font-mono text-[11px] text-white tabular-nums">
                {farms.length}/{MAX_FARMS_PER_ACCOUNT}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {slots.map(({ slotNumber, farm }) => (
                <span
                  key={slotNumber}
                  title={farm ? `Slot ${slotNumber}: ${farm.name}` : `Slot ${slotNumber}: Kosong`}
                  className={
                    farm
                      ? 'h-2 w-8 rounded-full bg-[#2D5512] transition-all'
                      : 'h-2 w-8 rounded-full bg-[#DCE5D5] transition-all'
                  }
                />
              ))}
            </div>
          </div>
        </section>

        {errorMsg && (
          <div className="rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#991B1B]">
            {errorMsg}
          </div>
        )}

        {/* Grid 5 Card (Lahan Terisi + Slot Kosong hingga 5) */}
        <section
          aria-label="5 Slot Lahan Tersimpan"
          className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
        >
          {slots.map(({ slotNumber, farm }) => {
            if (!farm) {
              return (
                <div
                  key={`empty-slot-${slotNumber}`}
                  className="group flex min-h-[400px] flex-col items-center justify-between rounded-3xl border-2 border-dashed border-[#CFDDC2] bg-[#FAFBF7]/80 p-6 text-center transition-all duration-200 hover:border-[#2D5512]/50 hover:bg-white"
                >
                  <div className="flex w-full items-center justify-between text-[11px] font-semibold text-[#6A7860]">
                    <span className="rounded-full bg-[#EEF3E6] px-2.5 py-1">
                      Slot #{slotNumber}
                    </span>
                    <span>Tersedia</span>
                  </div>

                  <div className="my-6 flex flex-col items-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#DCE5D5] bg-[#EEF4E5] text-[#2D5512] transition-transform duration-200 group-hover:scale-105">
                      <Layers className="h-7 w-7" />
                    </div>
                    <h2 className="mt-4 text-sm font-bold text-[#1D2C11]">
                      Slot Lahan #{slotNumber} Masih Kosong
                    </h2>
                    <p className="mt-1.5 max-w-[260px] text-xs leading-relaxed text-[#58654E]">
                      Petakan 4 titik batas lahan pada peta satelit untuk
                      membangkitkan diorama 3D &amp; rekomendasi komoditas.
                    </p>
                  </div>

                  <Link
                    href="/dashboard"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#C8D6BC] bg-white px-4 py-2.5 text-xs font-semibold text-[#2D5512] shadow-[0_2px_8px_-2px_rgba(34,58,16,0.06)] transition-all group-hover:border-[#2D5512] group-hover:bg-[#2D5512] group-hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Tambah Lahan Baru</span>
                  </Link>
                </div>
              );
            }

            const scene = activeSceneByFarm[farm.id] ?? null;
            const snapshot = snapshotsByFarm[farm.id] ?? null;
            const sceneMetrics = getSceneSummaryMetrics(scene);
            const layoutLabel = getLayoutShortLabel(farm);

            const displayCrops: CropType[] = scene
              ? Array.from(
                  new Set(
                    scene.zones
                      .map((z) => z.crop)
                      .filter((c) => c !== 'kosong')
                  )
                )
              : farm.selected_crops;

            return (
              <article
                key={farm.id}
                className="group flex flex-col overflow-hidden rounded-3xl border border-[#E3E9DC] bg-white shadow-[0_8px_28px_-10px_rgba(29,44,17,0.1)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C5D5B8] hover:shadow-[0_14px_34px_-10px_rgba(29,44,17,0.16)]"
              >
                {/* Bagian Atas: Cuplikan 3D Lahan */}
                <div
                  onClick={() => handleOpenFarm(farm.id)}
                  className="relative h-48 w-full cursor-pointer overflow-hidden border-b border-[#E5EBE0]"
                >
                  <FarmMiniDioramaPreview
                    farm={farm}
                    scene={scene}
                    snapshotUrl={snapshot}
                  />

                  {/* Badge Overlay Atas */}
                  <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-[#1D2C11]/80 px-2.5 py-1 text-[10.5px] font-bold text-white backdrop-blur-md">
                        Lahan #{slotNumber}
                      </span>
                      {farm.is_seeded && (
                        <span className="rounded-full bg-[#E9F5DD]/95 px-2.5 py-1 text-[10.5px] font-bold text-[#2D5512] backdrop-blur-md">
                          Demo
                        </span>
                      )}
                    </div>

                    {scene ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#2D5512]/90 px-2.5 py-1 text-[10.5px] font-semibold text-white backdrop-blur-md">
                        <CheckCircle2 className="h-3 w-3 text-[#C8F169]" />
                        <span>Rev #{scene.revision}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 text-[10.5px] font-semibold text-[#3C4B32] backdrop-blur-md">
                        <Sparkles className="h-3 w-3 text-[#2D5512]" />
                        <span>Siap Dianalisis</span>
                      </span>
                    )}
                  </div>

                  {/* Badge Overlay Bawah */}
                  <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-white/85 px-2.5 py-1 text-[10.5px] font-semibold text-[#1D2C11] shadow-xs backdrop-blur-md">
                      {farm.zone_count} Zona · {layoutLabel}
                    </span>
                    <span className="rounded-full bg-white/85 px-2.5 py-1 text-[10.5px] font-semibold text-[#2D5512] shadow-xs backdrop-blur-md">
                      {snapshot ? 'Cuplikan 3D WebGL' : 'Pratinjau 3D'}
                    </span>
                  </div>
                </div>

                {/* Bagian Tengah: Informasi Singkat Lahan */}
                <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <div className="space-y-3">
                    <div>
                      <h2 className="line-clamp-1 text-base font-bold text-[#1D2C11] transition-colors group-hover:text-[#2D5512]">
                        {farm.name}
                      </h2>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#58654E]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#2D5512]" />
                        <span className="line-clamp-1">
                          {farm.address_query}
                        </span>
                      </p>
                    </div>

                    {/* 3 Metrik Ringkas */}
                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-2xl border border-[#EDF1E8] bg-[#FAFBF7] px-2.5 py-2">
                        <p className="text-[10px] font-semibold text-[#6A7860]">
                          Luas Lahan
                        </p>
                        <p className="mt-0.5 font-mono text-xs font-bold text-[#1D2C11] tabular-nums">
                          {farm.area_hectares.toFixed(2).replace('.', ',')} Ha
                        </p>
                      </div>

                      <div className="rounded-2xl border border-[#EDF1E8] bg-[#FAFBF7] px-2.5 py-2">
                        <p className="text-[10px] font-semibold text-[#6A7860]">
                          Elevasi
                        </p>
                        <p className="mt-0.5 font-mono text-xs font-bold text-[#1D2C11] tabular-nums">
                          {farm.elevation_grid.min_m}–{farm.elevation_grid.max_m}m
                        </p>
                      </div>

                      <div className="rounded-2xl border border-[#EDF1E8] bg-[#FAFBF7] px-2.5 py-2">
                        <p className="text-[10px] font-semibold text-[#6A7860]">
                          {sceneMetrics ? 'Kesesuaian' : 'Lereng'}
                        </p>
                        <p className="mt-0.5 font-mono text-xs font-bold text-[#1D2C11] tabular-nums">
                          {sceneMetrics && sceneMetrics.avgSuit !== null
                            ? `${sceneMetrics.avgSuit}/100`
                            : `${farm.elevation_grid.slope_deg.toFixed(1)}°`}
                        </p>
                      </div>
                    </div>

                    {/* Komoditas (Memakai CropBadgeIcon dari komponen tim) + Risiko jika sudah dianalisis */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {displayCrops.slice(0, 4).map((crop) => (
                          <span
                            key={crop}
                            className="inline-flex items-center gap-1 rounded-full border border-[#E5EBE0] bg-[#FAFBF7] py-0.5 pl-1 pr-2 text-[11px] font-semibold text-[#243419]"
                          >
                            <CropBadgeIcon crop={crop} className="h-4 w-4" />
                            <span>{CROP_LABELS[crop]}</span>
                          </span>
                        ))}
                      </div>

                      {sceneMetrics && sceneMetrics.avgRisk !== null && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-bold tabular-nums ${sceneMetrics.riskBadgeClass}`}
                        >
                          Risiko {sceneMetrics.avgRisk}
                        </span>
                      )}
                    </div>

                    <p className="flex items-center gap-1.5 text-[11px] text-[#6A7860]">
                      <Mountain className="h-3 w-3 shrink-0 text-[#2D5512]" />
                      <span className="truncate">
                        {farm.soil_profile.soil_texture} ·{' '}
                        {farm.elevation_source_label}
                      </span>
                    </p>
                  </div>

                  {/* Footer Aksi Kartu */}
                  <div className="flex items-center gap-2 border-t border-[#EDF1E8] pt-3.5">
                    <button
                      type="button"
                      onClick={() => handleOpenFarm(farm.id)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#2D5512] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_6px_16px_-4px_rgba(45,85,18,0.3)] transition-all hover:bg-[#23430D] active:scale-[0.98] cursor-pointer"
                    >
                      <span>Buka Ruang Kerja 3D</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>

                    {!farm.is_seeded &&
                      (confirmDeleteId === farm.id ? (
                        <button
                          type="button"
                          disabled={deletingId === farm.id}
                          onClick={() => void handleDeleteFarm(farm.id)}
                          className="rounded-full bg-[#DC2626] px-3 py-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-60 cursor-pointer"
                        >
                          {deletingId === farm.id ? 'Menghapus...' : 'Yakin Hapus?'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(farm.id)}
                          aria-label={`Hapus ${farm.name}`}
                          title="Hapus lahan tersimpan"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E5EBE0] bg-white text-[#7A8772] transition-colors hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#DC2626] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ))}
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {/* Catatan Transparansi Ringkas */}
        <p className="pb-2 text-center text-[11.5px] text-[#6A7860]">
          <strong>Decision Support:</strong> Kuota maksimal{' '}
          {MAX_FARMS_PER_ACCOUNT} lahan per akun. Cuplikan 3D pada kartu
          diperbarui otomatis saat Anda membuka atau menganalisis lahan di ruang
          kerja 3D.
        </p>
      </main>
    </div>
  );
}
