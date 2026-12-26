'use client';

import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Droplets,
  Layers,
  Minus,
  Mountain,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  CROP_COLORS,
  type CropType,
  type FarmRecord,
  type PlantedCrop,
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

const ZONE_ORDER: ZoneId[] = ['Z-A', 'Z-B', 'Z-C', 'Z-D'];

function getRiskMeta(score: number | null) {
  if (score === null) {
    return {
      label: 'Belum Dianalisis',
      ringColor: '#C5D5B8',
      badgeClass: 'border-[#DCE2D7] bg-[#F4F6EF] text-[#5F6859]',
    };
  }
  if (score >= 70) {
    return {
      label: 'Risiko ' + score + ' · High',
      ringColor: '#EF4444',
      badgeClass: 'border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C]',
    };
  }
  if (score >= 45) {
    return {
      label: 'Risiko ' + score + ' · Medium',
      ringColor: '#F59E0B',
      badgeClass: 'border-[#FCD34D] bg-[#FFFBEB] text-[#B45309]',
    };
  }
  return {
    label: 'Risiko ' + score + ' · Low',
    ringColor: '#22C55E',
    badgeClass: 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]',
  };
}

  function MiniGauge({
    value,
    label,
    percent,
    color,
  }: {
    value: string;
    label: string;
    percent: number;
    color: string;
  }) {
    const radius = 25;
    const circumference = 2 * Math.PI * radius;
    const clamped = Math.min(100, Math.max(0, percent));
    const offset = circumference - (clamped / 100) * circumference;
    const isWordValue = value.length > 3;
    const valueClass = isWordValue
      ? 'absolute px-1 text-center text-[10.5px] font-bold tracking-tight text-[#1F241D]'
      : 'absolute font-mono text-xs font-bold text-[#1F241D] tabular-nums';

    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-[#EAEFE4] bg-white px-2 py-2.5">
        <div className="relative flex h-16 w-16 items-center justify-center">
          <svg className="h-16 w-16 -rotate-90" viewBox="0 0 60 60">
            <circle
              cx="30"
              cy="30"
              r={radius}
              fill="none"
              stroke="#EAEFE4"
              strokeWidth="4.5"
            />
            <circle
              cx="30"
              cy="30"
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-all duration-500"
            />
          </svg>
          <span className={valueClass}>{value}</span>
        </div>
        <span className="mt-1.5 text-center text-[11px] font-medium leading-tight text-[#5F6859]">
          {label}
        </span>
      </div>
    );
  }

  function renderTrendChip(trend: Trend | null) {
    if (trend === 'naik') {
      return (
        <span className="inline-flex items-center gap-1 text-[#15803D]">
          <TrendingUp className="h-3.5 w-3.5" />
          Naik
        </span>
      );
    }
    if (trend === 'turun') {
      return (
        <span className="inline-flex items-center gap-1 text-[#B91C1C]">
          <TrendingDown className="h-3.5 w-3.5" />
          Turun
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[#2E3629]">
        <Minus className="h-3.5 w-3.5" />
        Stabil
      </span>
    );
  }

  interface ZoneInspectorPanelProps {
    farm: FarmRecord;
    activeZone: ZonePhysicalProfile;
    zoneAI?: ZoneState;
    onSelectZone: (zoneId: ZoneId) => void;
    onSwapAlternative: (zoneId: ZoneId, crop: PlantedCrop) => void;
  }

  export default function ZoneInspectorPanel({
    farm,
    activeZone,
    zoneAI,
    onSelectZone,
    onSwapAlternative,
  }: ZoneInspectorPanelProps) {
    const orderedZones = useMemo(
      () =>
        [...farm.zones].sort(
          (a, b) =>
            ZONE_ORDER.indexOf(a.zone_code) - ZONE_ORDER.indexOf(b.zone_code)
        ),
      [farm.zones]
    );

    const moistureText =
      activeZone.moisture_level === 'tinggi'
        ? 'Tinggi'
        : activeZone.moisture_level === 'sedang'
          ? 'Sedang'
          : 'Rendah';

    const demandText =
      zoneAI?.demand_level === 'tinggi'
        ? 'Tinggi'
        : zoneAI?.demand_level === 'sedang'
          ? 'Sedang'
          : zoneAI?.demand_level === 'rendah'
            ? 'Rendah'
            : '—';

    const demandPercent =
      zoneAI?.demand_level === 'tinggi'
        ? 88
        : zoneAI?.demand_level === 'sedang'
          ? 56
          : zoneAI?.demand_level === 'rendah'
            ? 28
            : 0;

    const riskMeta = getRiskMeta(zoneAI?.risk_score ?? null);

    return (
      <div className="rounded-3xl border border-[#C8D6BC] bg-[#FAFBF5] p-4 shadow-sm">
        {/* Header + Zone Tabs (Urut A, B, C, D) */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#1F241D]">
            Kenapa Zona Ini?
          </h2>

          <div className="flex items-center gap-1.5">
            {orderedZones.map((z) => {
              const isSelected = z.zone_code === activeZone.zone_code;
              const shortLetter = z.zone_code.replace('Z-', '');
              return (
                <button
                  key={z.zone_code}
                  type="button"
                  onClick={() => onSelectZone(z.zone_code)}
                  className={cx(
                    'flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-[#325711] text-white shadow-xs'
                      : 'border border-[#DCE2D7] bg-white text-[#4E5B46] hover:bg-[#EAEFE4]'
                  )}
                >
                  {shortLetter}
                </button>
              );
            })}
          </div>
        </div>

        {/* Strip Identitas Zona + Badge Risiko */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EAEFE4] bg-[#F4F6EF] px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#325711] px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
              {activeZone.zone_code}
            </span>
            <span className="font-mono text-xs font-semibold text-[#1F241D] tabular-nums">
              {activeZone.area_hectares.toFixed(2)} Ha · {activeZone.elevation_avg} mdpl ·{' '}
              {activeZone.slope_deg.toFixed(1)}°
            </span>
          </div>
          <span
            className={cx(
              'rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums',
              riskMeta.badgeClass
            )}
          >
            {riskMeta.label}
          </span>
        </div>

        {/* Hasil Analisis AI Zona */}
        {zoneAI ? (
          <div className="space-y-2.5 animate-auth-fade-slide">
            {/* 3 Mini Gauge Ringkas (Kesesuaian, Permintaan, Risiko) */}
            <div className="grid grid-cols-3 gap-2">
              <MiniGauge
                value={
                  zoneAI.suitability_score !== null
                    ? String(zoneAI.suitability_score)
                    : '—'
                }
                label="Kesesuaian"
                percent={zoneAI.suitability_score ?? 0}
                color="#65A30D"
              />
              <MiniGauge
                value={demandText}
                label="Permintaan"
                percent={demandPercent}
                color="#325711"
              />
              <MiniGauge
                value={
                  zoneAI.risk_score !== null ? String(zoneAI.risk_score) : '—'
                }
                label="Skor Risiko"
                percent={zoneAI.risk_score ?? 0}
                color={riskMeta.ringColor}
              />
            </div>

            {/* Kartu Komoditas Utama + Tren Pasar + Narasi */}
            <div className="rounded-2xl border border-[#C8D6BC] bg-[#F3F7EC] px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: CROP_COLORS[zoneAI.crop] }}
                  />
                  <span className="text-xs font-bold text-[#1F241D]">
                    {CROP_LABELS[zoneAI.crop]}
                  </span>
                </div>
                <span className="text-[11px] font-bold">
                  Tren: {renderTrendChip(zoneAI.market_trend)}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#3B4A33]">
                {zoneAI.reasoning}
              </p>
            </div>

            {/* Warning Pin Alert */}
            {zoneAI.warning_pin && zoneAI.warning_pin.severity !== 'low' && (
              <div
                className={cx(
                  'flex items-start gap-2 rounded-2xl border px-3 py-2.5 text-xs',
                  zoneAI.warning_pin.severity === 'high'
                    ? 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
                    : 'border-[#FCD34D] bg-[#FFFBEB] text-[#92400E]'
                )}
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="leading-snug">
                  <strong>{zoneAI.warning_pin.title}:</strong>{' '}
                  {zoneAI.warning_pin.message}
                </div>
              </div>
            )}

            {/* Opsi Alternatif Komoditas (Tukar Instan FE) */}
            {zoneAI.alternatives.length > 0 && (
              <div className="rounded-2xl border border-[#DCE2D7] bg-white px-3 py-2.5">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#55644C]">
                  Alternatif Komoditas (Tukar Instan)
                </p>
                <div className="flex flex-wrap gap-2">
                  {zoneAI.alternatives.map((alt) => (
                    <button
                      key={alt.crop}
                      type="button"
                      onClick={() =>
                        onSwapAlternative(activeZone.zone_code, alt.crop)
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#C8D6BC] bg-[#FAFBF5] px-3 py-1.5 text-xs font-semibold text-[#1F241D] transition-colors hover:border-[#325711] hover:bg-[#325711] hover:text-white cursor-pointer"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: CROP_COLORS[alt.crop] }}
                      />
                      <span>{CROP_LABELS[alt.crop]}</span>
                      <span className="font-mono text-[11px] opacity-80">
                        {alt.suitability_score}/{alt.risk_score}
                      </span>
                      <ArrowLeftRight className="h-3 w-3" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="mb-3 rounded-2xl border border-dashed border-[#C5D5B8] bg-[#F8FAF4] px-3.5 py-2.5 text-xs leading-relaxed text-[#5F6859]">
            Tekan <strong>Analyze &amp; Plan</strong> di atas peta 3D untuk menampilkan skor
            kesesuaian, risiko, tren pasar, dan opsi alternatif komoditas.
          </div>
        )}

        {/* Profil Fisik & Tanah Ringkas */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-[#EAEFE4] bg-white px-3 py-2">
            <p className="flex items-center gap-1 text-[11px] text-[#5F6859]">
              <Layers className="h-3.5 w-3.5 shrink-0 text-[#325711]" />
              Tekstur Tanah
            </p>
            <p
              title={activeZone.soil_texture}
              className="mt-0.5 truncate text-xs font-bold text-[#1F241D]"
            >
              {activeZone.soil_texture}
            </p>
          </div>

          <div className="rounded-2xl border border-[#EAEFE4] bg-white px-3 py-2">
            <p className="flex items-center gap-1 text-[11px] text-[#5F6859]">
              <Mountain className="h-3.5 w-3.5 shrink-0 text-[#325711]" />
              pH &amp; Organik
            </p>
            <p className="mt-0.5 font-mono text-xs font-bold text-[#1F241D] tabular-nums">
              pH {activeZone.ph_level.toFixed(1)} · {activeZone.organic_matter_pct.toFixed(1)}%
            </p>
          </div>

          <div className="rounded-2xl border border-[#EAEFE4] bg-white px-3 py-2">
            <p className="flex items-center gap-1 text-[11px] text-[#5F6859]">
              <Droplets className="h-3.5 w-3.5 shrink-0 text-[#325711]" />
              Kelembapan
            </p>
            <p className="mt-0.5 text-xs font-bold text-[#1F241D]">
              {moistureText}
            </p>
          </div>

          <div className="rounded-2xl border border-[#EAEFE4] bg-white px-3 py-2">
            <p className="text-[11px] text-[#5F6859]">Drainase</p>
            <p className="mt-0.5 font-mono text-xs font-bold text-[#1F241D] tabular-nums">
              {activeZone.drainage_score}/100
            </p>
          </div>
        </div>
      </div>
    );
  }
