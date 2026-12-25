'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Box, Layers, MapPin, Mountain, Sparkles } from 'lucide-react';
import PetakLogo from '@/components/PetakLogo';
import { useFarmStore } from '@/store/useFarmStore';

function FarmWorkspaceContent() {
  const params = useParams<{ farmId: string }>();
  const farms = useFarmStore((s) => s.farms);
  const farm = farms.find((f) => f.id === params.farmId) ?? farms[0];

  return (
    <div className="rounded-3xl border border-[#C8D6BC] bg-white p-6 shadow-sm sm:p-8">
      <div className="inline-flex items-center gap-2 rounded-full bg-[#E7F0DF] px-3.5 py-1 text-xs font-semibold text-[#325711]">
        <Box className="h-3.5 w-3.5" />
        <span>Stage 2 · Workspace 3D Volumetric Diorama &amp; Agentic AI</span>
      </div>

      <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#1F241D]">
        {farm?.name ?? 'Lahan Tersimpan'}
      </h1>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-[#5F6859]">
        <MapPin className="h-4 w-4 text-[#325711]" />
        <span>{farm?.address_query ?? 'Lokasi tersimpan'}</span>
      </p>

      {farm && (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#DCE2D7] bg-[#FAFBF5] p-3.5">
            <p className="text-[11px] text-[#5F6859]">Total Luas</p>
            <p className="mt-1 font-mono text-base font-bold text-[#1F241D] tabular-nums">
              {farm.area_hectares.toFixed(2)} Ha
            </p>
          </div>
          <div className="rounded-2xl border border-[#DCE2D7] bg-[#FAFBF5] p-3.5">
            <p className="text-[11px] text-[#5F6859]">Preset Zona</p>
            <p className="mt-1 font-mono text-base font-bold text-[#1F241D]">
              {farm.zone_count} ({farm.grid_layout})
            </p>
          </div>
          <div className="rounded-2xl border border-[#DCE2D7] bg-[#FAFBF5] p-3.5">
            <p className="flex items-center gap-1 text-[11px] text-[#5F6859]">
              <Mountain className="h-3.5 w-3.5 text-[#325711]" />
              Elevasi
            </p>
            <p className="mt-1 font-mono text-base font-bold text-[#1F241D] tabular-nums">
              {farm.elevation_grid.min_m}–{farm.elevation_grid.max_m} mdpl
            </p>
          </div>
          <div className="rounded-2xl border border-[#DCE2D7] bg-[#FAFBF5] p-3.5">
            <p className="flex items-center gap-1 text-[11px] text-[#5F6859]">
              <Layers className="h-3.5 w-3.5 text-[#325711]" />
              Tanah &amp; pH
            </p>
            <p className="mt-1 text-xs font-bold text-[#1F241D]">
              {farm.soil_profile.soil_texture} (pH {farm.soil_profile.ph_level})
            </p>
          </div>
        </div>
      )}

      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#C8D6BC] bg-[#EEF4E5] p-4 text-xs text-[#2C3A24]">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#325711]" />
        <div>
          <p className="font-bold">Data Stage 1 sudah tersimpan rapi di store!</p>
          <p className="mt-1 leading-relaxed text-[#4E5B46]">
            Halaman ini adalah rute handoff menuju <strong>Stage 2</strong> (Kanvas 3D Volumetric
            Low-Poly Diorama R3F, 4 pita lapisan tanah, Analyze &amp; Plan SSE, Zone Inspector,
            What-If Chat, dan Export Decision Brief PDF). Semua koordinat poligon 4 titik, grid
            elevasi, profil tanah, dan komoditas terpilih sudah siap dikonsumsi Stage 2.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function FarmWorkspaceStage2Placeholder() {
  return (
    <div className="min-h-screen bg-[#F8F8F4] text-[#1F241D]">
      <header className="border-b border-[#DCE2D7] bg-[#FAFBF5]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3.5">
          <Link href="/" className="inline-flex items-center">
            <PetakLogo iconClassName="h-6 w-auto" textClassName="text-[18px]" />
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE2D7] bg-[#EAEFE4] px-3.5 py-1.5 text-xs font-semibold text-[#2E3629] transition-colors hover:bg-[#DFE7D6]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#325711]" />
            <span>Kembali ke Setup Lahan</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        <Suspense
          fallback={
            <div className="h-64 animate-pulse rounded-3xl border border-[#C8D6BC] bg-white/80" />
          }
        >
          <FarmWorkspaceContent />
        </Suspense>
      </main>
    </div>
  );
}
