'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  CloudRain,
  Download,
  Droplets,
  Info,
  Leaf,
  Minus,
  Mountain,
  Shield,
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Waves,
  X,
} from 'lucide-react';
import CropBadgeIcon from '@/components/icons/CropBadgeIcon';
import {
  type CropType,
  type FarmRecord,
  type PlantedCrop,
  type SceneState,
  type Trend,
  type ZoneId,
  type ZonePhysicalProfile,
  type ZoneState,
} from '@/types/scene';

function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

const CROP_LABELS: Record<CropType, string> = {
  padi: 'Padi',
  cabai_rawit: 'Cabai Rawit',
  jagung: 'Jagung',
  tomat: 'Tomat',
  kosong: 'Kosong (Bero)',
};

const CROP_SHORT_LABELS: Record<CropType, string> = {
  padi: 'Padi',
  cabai_rawit: 'Cabai',
  jagung: 'Jagung',
  tomat: 'Tomat',
  kosong: 'Kosong',
};

const ZONE_ORDER: ZoneId[] = ['Z-A', 'Z-B', 'Z-C', 'Z-D'];

function getSuitabilityMeta(score: number | null) {
  if (score === null) {
    return {
      label: 'Belum Ada',
      ringColor: '#C5D5B8',
      pillClass: 'bg-[#F1F5EC] text-[#5F6859]',
    };
  }
  if (score >= 82) {
    return {
      label: 'Sangat Sesuai',
      ringColor: '#48A42B',
      pillClass: 'bg-[#E6F5DA] text-[#2B6E14]',
    };
  }
  if (score >= 70) {
    return {
      label: 'Sesuai',
      ringColor: '#78B633',
      pillClass: 'bg-[#EEF6DF] text-[#3F6B13]',
    };
  }
  if (score >= 55) {
    return {
      label: 'Cukup Sesuai',
      ringColor: '#D9A726',
      pillClass: 'bg-[#FEF7DC] text-[#8F6506]',
    };
  }
  if (score >= 40) {
    return {
      label: 'Kurang Sesuai',
      ringColor: '#E07A2F',
      pillClass: 'bg-[#FEF0E4] text-[#9A470E]',
    };
  }
  return {
    label: 'Berisiko Tinggi',
    ringColor: '#DC2626',
    pillClass: 'bg-[#FEECEC] text-[#991B1B]',
  };
}

function getRiskMeta(score: number | null) {
  if (score === null) {
    return {
      shortLabel: 'Menunggu',
      headerLabel: 'Belum Dianalisis',
      dotColor: 'bg-[#C5D5B8]',
      ringColor: '#C5D5B8',
      pillClass: 'bg-[#F1F5EC] text-[#5F6859]',
      headerPillClass: 'border-white/25 bg-white/15 text-white',
    };
  }
  if (score >= 70) {
    return {
      shortLabel: 'Tinggi',
      headerLabel: 'Risiko Tinggi',
      dotColor: 'bg-[#EF4444]',
      ringColor: '#DC2626',
      pillClass: 'bg-[#FEECEC] text-[#B91C1C]',
      headerPillClass: 'border-[#FCA5A5]/50 bg-[#7F1D1D]/70 text-white',
    };
  }
  if (score >= 45) {
    return {
      shortLabel: 'Sedang',
      headerLabel: 'Risiko Sedang',
      dotColor: 'bg-[#FBBF24]',
      ringColor: '#D97706',
      pillClass: 'bg-[#FFFBEB] text-[#B45309]',
      headerPillClass: 'border-[#FCD34D]/50 bg-[#78350F]/60 text-white',
    };
  }
  return {
    shortLabel: 'Rendah',
    headerLabel: 'Risiko Rendah',
    dotColor: 'bg-[#84CC16]',
    ringColor: '#316214',
    pillClass: 'bg-[#E9F5DD] text-[#2F6113]',
    headerPillClass: 'border-white/25 bg-[#3F6B1C]/80 text-white',
  };
}

function RadialIconGauge({
  percent,
  color,
  children,
}: {
  percent: number;
  color: string;
  children: React.ReactNode;
}) {
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
      <svg className="h-14 w-14 -rotate-90" viewBox="0 0 60 60">
        <circle
          cx="30"
          cy="30"
          r={radius}
          fill="none"
          stroke="#ECEFE7"
          strokeWidth="5"
        />
        <circle
          cx="30"
          cy="30"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute flex h-8 w-8 items-center justify-center rounded-full bg-[#F2F6EB]">
        {children}
      </div>
    </div>
  );
}

function renderTrendChip(trend: Trend | null) {
  if (trend === 'naik') {
    return (
      <span className="inline-flex items-center gap-0.5 font-semibold text-[#15803D]">
        <TrendingUp className="h-3 w-3" />
        Naik
      </span>
    );
  }
  if (trend === 'turun') {
    return (
      <span className="inline-flex items-center gap-0.5 font-semibold text-[#B91C1C]">
        <TrendingDown className="h-3 w-3" />
        Turun
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5 font-semibold text-[#2E3629]">
      <Minus className="h-3 w-3" />
      Stabil
    </span>
  );
}

interface ZoneInspectorPanelProps {
  farm: FarmRecord;
  activeScene: SceneState | null;
  activeZone: ZonePhysicalProfile;
  zoneAI?: ZoneState;
  analyzeLatencySec: number | null;
  onSelectZone: (zoneId: ZoneId) => void;
  onSwapAlternative: (zoneId: ZoneId, crop: PlantedCrop) => void;
  onExportBrief?: () => void;
}

export default function ZoneInspectorPanel({
  farm,
  activeScene,
  activeZone,
  zoneAI,
  analyzeLatencySec,
  onSelectZone,
  onSwapAlternative,
  onExportBrief,
}: ZoneInspectorPanelProps) {
  const [isDetailsOpen, setIsDetailsOpen] = useState(true);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const altScrollRef = useRef<HTMLDivElement | null>(null);

  const orderedZones = useMemo(
    () =>
      [...farm.zones].sort(
        (a, b) =>
          ZONE_ORDER.indexOf(a.zone_code) - ZONE_ORDER.indexOf(b.zone_code)
      ),
    [farm.zones]
  );

  const suitabilityMeta = getSuitabilityMeta(zoneAI?.suitability_score ?? null);
  const riskMeta = getRiskMeta(zoneAI?.risk_score ?? null);

  const moistureLabel =
    activeZone.moisture_level === 'tinggi'
      ? 'Tinggi'
      : activeZone.moisture_level === 'sedang'
        ? 'Sedang'
        : 'Rendah';

  const drainageLabel =
    activeZone.drainage_score >= 75
      ? 'Baik'
      : activeZone.drainage_score >= 55
        ? 'Sedang'
        : 'Lambat';

  const demandLabel =
    zoneAI?.demand_level === 'tinggi'
      ? 'Tinggi'
      : zoneAI?.demand_level === 'sedang'
        ? 'Sedang'
        : zoneAI?.demand_level === 'rendah'
          ? 'Rendah'
          : '—';

  const analysisStats = useMemo(() => {
    if (!activeScene) return null;
    const highCount = activeScene.zones.filter(
      (z) => (z.risk_score ?? 0) >= 70
    ).length;
    const medCount = activeScene.zones.filter(
      (z) => (z.risk_score ?? 0) >= 45 && (z.risk_score ?? 0) < 70
    ).length;
    const risingCrops = [
      ...new Set(
        activeScene.zones
          .filter((z) => z.market_trend === 'naik')
          .map((z) => z.crop.replace('_', ' '))
      ),
    ];
    return { highCount, medCount, risingCrops };
  }, [activeScene]);

  const handleScrollAlternatives = () => {
    if (!altScrollRef.current) return;
    altScrollRef.current.scrollBy({ left: 160, behavior: 'smooth' });
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[#E3E9DC] bg-[#FFFFFF] shadow-[0_4px_16px_-4px_rgba(34,58,16,0.07)]">
      {/* ================= HEADER HIJAU TUA ================= */}
      <div className="relative bg-[#2D5512] px-5 py-3.5 text-white">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="text-[17px] font-bold tracking-tight text-white">
                Analisis Zona
              </h2>
              <button
                type="button"
                aria-label="Ringkasan Analisis Cuaca dan Pasar"
                onClick={() => setIsInfoOpen((prev) => !prev)}
                className="inline-flex h-5 w-5 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white cursor-pointer"
              >
                <Info className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-0.5 text-[11.5px] font-medium text-[#DCE9C0] tabular-nums">
              Zona {activeZone.zone_code.replace('Z-', '')} ·{' '}
              {activeZone.area_hectares.toFixed(2).replace('.', ',')} Ha ·
              Elevasi {activeZone.elevation_avg} mdpl
            </p>
          </div>

          <span
            className={cx(
              'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold',
              riskMeta.headerPillClass
            )}
          >
            <span className={cx('h-2 w-2 rounded-full', riskMeta.dotColor)} />
            <span>{riskMeta.headerLabel}</span>
          </span>
        </div>

        {/* Selector Zona Ringkas A / B / C / D */}
        <div className="mt-2.5 flex items-center gap-1.5">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-white/65">
            Pilih Zona
          </span>
          {orderedZones.map((z) => {
            const isSelected = z.zone_code === activeZone.zone_code;
            return (
              <button
                key={z.zone_code}
                type="button"
                onClick={() => onSelectZone(z.zone_code)}
                className={cx(
                  'flex h-6 min-w-[30px] items-center justify-center rounded-full px-2 text-[11px] font-bold transition-all cursor-pointer',
                  isSelected
                    ? 'bg-white text-[#23430B] shadow-xs'
                    : 'bg-white/15 text-white/90 hover:bg-white/25'
                )}
              >
                {z.zone_code.replace('Z-', '')}
              </button>
            );
          })}
        </div>

        {/* Popover Ringkasan Cuaca & Pasar */}
        {isInfoOpen && (
          <div className="absolute left-3 right-3 top-12 z-30 rounded-2xl border border-[#C8D6BC] bg-[#FAFBF5] p-3.5 text-[#1F241D] shadow-lg animate-auth-fade-slide">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <CloudRain className="h-3.5 w-3.5 text-[#325711]" />
                <span className="text-xs font-bold text-[#1F241D]">
                  Ringkasan Cuaca &amp; Pasar
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsInfoOpen(false)}
                className="rounded-full p-0.5 text-[#5F6859] hover:bg-[#EAEFE4] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {activeScene && analysisStats ? (
              <div className="space-y-1.5 text-[11.5px] leading-relaxed text-[#3E4C35]">
                <p>
                  <strong className="text-[#1F241D]">Sintesis:</strong>{' '}
                  {activeScene.summary}
                </p>
                <p>
                  <strong className="text-[#1F241D]">Pasar:</strong>{' '}
                  {analysisStats.risingCrops.length > 0
                    ? `Tren menguat pada ${analysisStats.risingCrops.join(', ')}.`
                    : 'Tren harga komoditas aktif terpantau stabil.'}
                </p>
                <p className="text-[10.5px] font-medium text-[#58654E] tabular-nums">
                  Rev #{activeScene.revision}
                  {analyzeLatencySec ? ` · ${analyzeLatencySec}s` : ''} ·{' '}
                  {analysisStats.highCount > 0
                    ? `${analysisStats.highCount} zona risiko tinggi`
                    : analysisStats.medCount > 0
                      ? `${analysisStats.medCount} zona risiko sedang`
                      : 'Semua zona risiko rendah'}
                </p>
              </div>
            ) : (
              <p className="text-[11.5px] leading-relaxed text-[#4E5B46]">
                Tekan <strong>Analyze &amp; Plan</strong> untuk menyintesis
                kondisi cuaca, tren pasar, kesesuaian komoditas, dan skor risiko
                seluruh zona.
              </p>
            )}
          </div>
        )}
      </div>

      {/* ================= BODY KARTU ================= */}
      <div className="space-y-4 bg-[#FAFBF7] p-4">
        {/* 2 Kartu Gauge Besar: Kesesuaian & Skor Risiko */}
        <div className="grid grid-cols-2 gap-3">
          {/* Kesesuaian */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E5EBE0] bg-white p-3.5 shadow-[0_2px_10px_-2px_rgba(34,58,16,0.05)]">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#2E3629]">
              <Leaf className="h-3.5 w-3.5 text-[#48A42B]" />
              <span>Kesesuaian</span>
            </div>

            <div className="mt-2.5 flex items-end justify-between gap-1">
              <div className="min-w-0">
                <div className="flex items-baseline gap-1 tabular-nums">
                  <span className="text-[30px] font-extrabold leading-none tracking-tight text-[#1D2C11]">
                    {zoneAI?.suitability_score ?? '—'}
                  </span>
                  <span className="text-[12px] font-semibold text-[#7A8472]">
                    /100
                  </span>
                </div>
                <span
                  className={cx(
                    'mt-2 inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10.5px] font-bold',
                    suitabilityMeta.pillClass
                  )}
                >
                  {suitabilityMeta.label}
                </span>
              </div>

              <RadialIconGauge
                percent={zoneAI?.suitability_score ?? 0}
                color={suitabilityMeta.ringColor}
              >
                <Leaf
                  className="h-4 w-4"
                  style={{ color: suitabilityMeta.ringColor }}
                />
              </RadialIconGauge>
            </div>
          </div>

          {/* Skor Risiko */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E5EBE0] bg-white p-3.5 shadow-[0_2px_10px_-2px_rgba(34,58,16,0.05)]">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#2E3629]">
              <ShieldAlert className="h-3.5 w-3.5 text-[#D97706]" />
              <span>Skor Risiko</span>
            </div>

            <div className="mt-2.5 flex items-end justify-between gap-1">
              <div className="min-w-0">
                <div className="flex items-baseline gap-1 tabular-nums">
                  <span className="text-[30px] font-extrabold leading-none tracking-tight text-[#1D2C11]">
                    {zoneAI?.risk_score ?? '—'}
                  </span>
                  <span className="text-[12px] font-semibold text-[#7A8472]">
                    /100
                  </span>
                </div>
                <span
                  className={cx(
                    'mt-2 inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10.5px] font-bold',
                    riskMeta.pillClass
                  )}
                >
                  {riskMeta.shortLabel}
                </span>
              </div>

              <RadialIconGauge
                percent={zoneAI?.risk_score ?? 0}
                color={riskMeta.ringColor}
              >
                <Shield
                  className="h-4 w-4"
                  style={{ color: riskMeta.ringColor }}
                />
              </RadialIconGauge>
            </div>
          </div>
        </div>

        {/* Kartu Rekomendasi Utama */}
        {zoneAI ? (
          <>
            <div className="flex items-center gap-3 rounded-2xl border border-[#E5EBE0] bg-white p-3.5 shadow-[0_2px_10px_-2px_rgba(34,58,16,0.05)]">
              <CropBadgeIcon
                crop={zoneAI.crop}
                className="h-14 w-14 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-medium text-[#58654E]">
                      Rekomendasi Utama
                    </p>
                    <h3 className="text-[17px] font-extrabold leading-tight tracking-tight text-[#1D2C11]">
                      {CROP_LABELS[zoneAI.crop]}
                    </h3>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#E9F5DD] px-2.5 py-0.5 text-[11.5px] font-bold text-[#2D5512] tabular-nums">
                    {zoneAI.suitability_score ?? '—'} /100
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-[11.5px] leading-snug text-[#58654E]">
                  {zoneAI.reasoning}
                </p>
              </div>
            </div>

            {/* Alternatif Komoditas (Horizontal Pills) */}
            {zoneAI.alternatives.length > 0 && (
              <div>
                <p className="mb-1.5 text-[11.5px] font-bold text-[#1F241D]">
                  Alternatif Komoditas
                </p>
                <div className="flex items-center gap-1.5">
                  <div
                    ref={altScrollRef}
                    className="panel-scroll flex flex-1 items-center gap-2 overflow-x-auto pb-0.5"
                  >
                    {zoneAI.alternatives.map((alt) => (
                      <button
                        key={alt.crop}
                        type="button"
                        onClick={() =>
                          onSwapAlternative(activeZone.zone_code, alt.crop)
                        }
                        title={`Tukar ke ${CROP_LABELS[alt.crop]} (Risiko ${alt.risk_score})`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#DDE4D6] bg-white py-1 pl-1.5 pr-3 text-xs font-semibold text-[#1F241D] transition-colors hover:border-[#325711] hover:bg-[#F1F6EB] cursor-pointer"
                      >
                        <CropBadgeIcon
                          crop={alt.crop}
                          className="h-6 w-6 shrink-0"
                        />
                        <span>{CROP_SHORT_LABELS[alt.crop]}</span>
                        <span className="text-[11px] font-medium text-[#58654E] tabular-nums">
                          {alt.suitability_score}/100
                        </span>
                      </button>
                    ))}
                  </div>
                  {zoneAI.alternatives.length > 1 && (
                    <button
                      type="button"
                      aria-label="Lihat alternatif lainnya"
                      onClick={handleScrollAlternatives}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#DDE4D6] bg-white text-[#4E5B46] transition-colors hover:bg-[#EAEFE4] cursor-pointer"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#C5D5B8] bg-[#F5F8F0] px-3.5 py-3 text-xs leading-relaxed text-[#5F6859]">
            Tekan <strong>Mulai Analisis</strong> di pojok kanan atas peta untuk
            menampilkan skor kesesuaian, risiko, dan rekomendasi komoditas.
          </div>
        )}

        {/* Accordion Detail Analisis Zona */}
        <div className="rounded-2xl border border-[#E5ECE0] bg-white">
          <button
            type="button"
            onClick={() => setIsDetailsOpen((prev) => !prev)}
            className="flex w-full items-center justify-between px-3 py-2.5 text-left text-xs font-bold text-[#1F241D] cursor-pointer"
          >
            <span>Detail Analisis Zona</span>
            <ChevronDown
              className={cx(
                'h-4 w-4 text-[#4E5B46] transition-transform duration-200',
                isDetailsOpen && 'rotate-180'
              )}
            />
          </button>

          {isDetailsOpen && (
            <div className="space-y-2.5 border-t border-[#EDF1E8] px-3 pb-3 pt-2.5">
              {/* 4 Tile Fisik Utama seperti mockup */}
              <div className="grid grid-cols-4 gap-1.5">
                <div className="flex flex-col items-center rounded-xl bg-[#F4F7F0] px-1.5 py-2 text-center">
                  <Mountain className="h-3.5 w-3.5 text-[#305612]" />
                  <span className="mt-1 text-[10px] text-[#5F6859]">
                    Elevasi
                  </span>
                  <span className="mt-0.5 text-[11px] font-bold text-[#1D2C11] tabular-nums">
                    {activeZone.elevation_avg}
                  </span>
                </div>

                <div className="flex flex-col items-center rounded-xl bg-[#F4F7F0] px-1.5 py-2 text-center">
                  <TrendingUp className="h-3.5 w-3.5 text-[#2D5512]" />
                  <span className="mt-1 text-[10px] text-[#58654E]">
                    Miring
                  </span>
                  <span className="mt-0.5 text-[11px] font-bold text-[#1D2C11] tabular-nums">
                    {activeZone.slope_deg.toFixed(1)}%
                  </span>
                </div>

                <div className="flex flex-col items-center rounded-xl bg-[#F4F7F0] px-1.5 py-2 text-center">
                  <Droplets className="h-3.5 w-3.5 text-[#2563EB]" />
                  <span className="mt-1 text-[10px] text-[#5F6859]">
                    Lembap
                  </span>
                  <span className="mt-0.5 text-[10.5px] font-bold text-[#1F241D]">
                    {moistureLabel}
                  </span>
                </div>

                <div className="flex flex-col items-center rounded-xl bg-[#F4F7F0] px-1.5 py-2 text-center">
                  <Waves className="h-3.5 w-3.5 text-[#305612]" />
                  <span className="mt-1 text-[10px] text-[#5F6859]">
                    Drainase
                  </span>
                  <span className="mt-0.5 text-[10.5px] font-bold text-[#1F241D]">
                    {drainageLabel}
                  </span>
                </div>
              </div>

              {/* Detail Tambahan: Permintaan, Tren Pasar, Tanah & pH */}
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <div className="flex items-center justify-between rounded-xl border border-[#EDF1E8] px-2.5 py-1.5">
                  <span className="text-[#5F6859]">Permintaan</span>
                  <span className="font-bold text-[#1F241D]">{demandLabel}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#EDF1E8] px-2.5 py-1.5">
                  <span className="text-[#5F6859]">Tren Pasar</span>
                  {renderTrendChip(zoneAI?.market_trend ?? null)}
                </div>
                <div className="flex items-center justify-between gap-1 rounded-xl border border-[#EDF1E8] px-2.5 py-1.5">
                  <span className="shrink-0 text-[#5F6859]">Tanah</span>
                  <span
                    title={activeZone.soil_texture}
                    className="truncate font-bold text-[#1F241D]"
                  >
                    {activeZone.soil_texture}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#EDF1E8] px-2.5 py-1.5">
                  <span className="text-[#58654E]">pH / BO</span>
                  <span className="font-bold text-[#1D2C11] tabular-nums">
                    {activeZone.ph_level.toFixed(1)} ·{' '}
                    {activeZone.organic_matter_pct.toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Warning Pin jika ada risiko sedang/tinggi */}
              {zoneAI?.warning_pin && zoneAI.warning_pin.severity !== 'low' && (
                <div
                  className={cx(
                    'flex items-start gap-2 rounded-xl border px-2.5 py-2 text-[11px]',
                    zoneAI.warning_pin.severity === 'high'
                      ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
                      : 'border-[#FCD34D] bg-[#FFFBEB] text-[#92400E]'
                  )}
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <div className="leading-snug">
                    <strong>{zoneAI.warning_pin.title}:</strong>{' '}
                    {zoneAI.warning_pin.message}
                  </div>
                </div>
              )}

              {/* Subtle data transparency */}
              <div className="flex items-center gap-1.5 pt-0.5 text-[10.5px] text-[#6A7463]">
                <ShieldCheck className="h-3 w-3 shrink-0 text-[#48A42B]" />
                <span>Skor drainase fisik: {activeZone.drainage_score}/100</span>
              </div>
            </div>
          )}
        </div>

        {/* Tombol Export Decision Brief di paling bawah card */}
        {onExportBrief && (
          <button
            type="button"
            onClick={onExportBrief}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2D5512] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_4px_12px_-2px_rgba(34,58,16,0.2)] transition-all hover:bg-[#23430D] active:scale-[0.99] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Decision Brief</span>
          </button>
        )}
      </div>
    </div>
  );
}
