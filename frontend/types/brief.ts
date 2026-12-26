import type {
  CropType,
  FarmRecord,
  SceneState,
  ZoneId,
  ZonePhysicalProfile,
  ZoneState,
} from '@/types/scene';
import type { WhatIfChatEntry } from '@/store/useFarmStore';

export interface DecisionBriefOptions {
  documentTitle: string;
  customNotes: string;
  include3DSnapshot: boolean;
  includeWhatIfLog: boolean;
}

export interface DecisionBriefZoneRow {
  zoneId: ZoneId;
  physical: ZonePhysicalProfile;
  ai?: ZoneState;
}

export interface DecisionBriefMetrics {
  totalAreaHa: number;
  avgSuitability: number | null;
  avgRisk: number | null;
  attentionZoneCount: number;
  activeCropCount: number;
  riskTierLabel: 'Belum Dianalisis' | 'Rendah' | 'Sedang' | 'Tinggi';
}

export interface DecisionBriefPayload {
  farm: FarmRecord;
  scene: SceneState | null;
  whatIfHistory: WhatIfChatEntry[];
  snapshotDataUrl: string | null;
  activeLayerLabel: string;
  generatedAtIso: string;
  options: DecisionBriefOptions;
}

export const BRIEF_CROP_LABELS: Record<CropType, string> = {
  padi: 'Padi',
  cabai_rawit: 'Cabai Rawit',
  jagung: 'Jagung',
  tomat: 'Tomat',
  kosong: 'Kosong (Bero)',
};

const ZONE_ORDER: ZoneId[] = ['Z-A', 'Z-B', 'Z-C', 'Z-D'];

export function buildOrderedZoneRows(
  farm: FarmRecord,
  scene: SceneState | null
): DecisionBriefZoneRow[] {
  const sorted = [...farm.zones].sort(
    (a, b) => ZONE_ORDER.indexOf(a.zone_code) - ZONE_ORDER.indexOf(b.zone_code)
  );
  return sorted.map((physical) => ({
    zoneId: physical.zone_code,
    physical,
    ai: scene?.zones.find((z) => z.zone_id === physical.zone_code),
  }));
}

export function computeBriefMetrics(
  farm: FarmRecord,
  scene: SceneState | null
): DecisionBriefMetrics {
  if (!scene || scene.zones.length === 0) {
    return {
      totalAreaHa: farm.area_hectares,
      avgSuitability: null,
      avgRisk: null,
      attentionZoneCount: 0,
      activeCropCount: 0,
      riskTierLabel: 'Belum Dianalisis',
    };
  }

  const suitabilityVals = scene.zones
    .map((z) => z.suitability_score)
    .filter((v): v is number => typeof v === 'number');
  const riskVals = scene.zones
    .map((z) => z.risk_score)
    .filter((v): v is number => typeof v === 'number');

  const avgSuitability =
    suitabilityVals.length > 0
      ? Math.round(
          suitabilityVals.reduce((acc, v) => acc + v, 0) /
            suitabilityVals.length
        )
      : null;

  const avgRisk =
    riskVals.length > 0
      ? Math.round(riskVals.reduce((acc, v) => acc + v, 0) / riskVals.length)
      : null;

  const attentionZoneCount = scene.zones.filter(
    (z) =>
      (z.risk_score ?? 0) >= 45 ||
      Boolean(z.warning_pin && z.warning_pin.severity !== 'low')
  ).length;

  const activeCropCount = new Set(
    scene.zones.map((z) => z.crop).filter((c) => c !== 'kosong')
  ).size;

  const riskTierLabel: DecisionBriefMetrics['riskTierLabel'] =
    avgRisk === null
      ? 'Belum Dianalisis'
      : avgRisk >= 70
        ? 'Tinggi'
        : avgRisk >= 45
          ? 'Sedang'
          : 'Rendah';

  return {
    totalAreaHa: farm.area_hectares,
    avgSuitability,
    avgRisk,
    attentionZoneCount,
    activeCropCount,
    riskTierLabel,
  };
}

export function formatIndonesianDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date);
}

export function buildDecisionBriefMarkdown(
  payload: DecisionBriefPayload
): string {
  const { farm, scene, whatIfHistory, options, generatedAtIso } = payload;
  const rows = buildOrderedZoneRows(farm, scene);
  const metrics = computeBriefMetrics(farm, scene);
  const title =
    options.documentTitle.trim() || 'Decision Brief — Rencana Tanam Spasial';

  const lines: string[] = [
    '# ' + title,
    '',
    '- **Lahan:** ' + farm.name,
    '- **Lokasi:** ' + (farm.address_query || farm.soil_profile.region_name),
    '- **Luas & Layout:** ' +
      farm.area_hectares.toFixed(2).replace('.', ',') +
      ' Ha (' +
      farm.zone_count +
      ' Zona · ' +
      farm.grid_layout +
      ')',
    '- **Sumber Elevasi:** ' + farm.elevation_source_label,
    '- **Mode Data:** Skenario Validasi/Simulasi',
    '- **Dibuat pada:** ' + formatIndonesianDateTime(generatedAtIso),
    scene ? '- **Revisi Analisis:** #' + scene.revision : '- **Status Analisis:** Profil Fisik Awal (Belum Analyze & Plan)',
    '',
    '## Ringkasan Eksekutif',
    '',
    scene
      ? scene.summary
      : 'Analisis AI belum dijalankan. Dokumen ini memuat profil fisik topografi dan tanah untuk setiap zona lahan.',
  ];

  if (options.customNotes.trim()) {
    lines.push('', '### Catatan Tambahan', '', options.customNotes.trim());
  }

  lines.push(
    '',
    '## Metrik Ringkas',
    '',
    '- **Total Luas:** ' + farm.area_hectares.toFixed(2).replace('.', ',') + ' Ha (' + farm.zone_count + ' Zona Aktif)',
    '- **Rata-rata Kesesuaian (0–100):** ' +
      (metrics.avgSuitability !== null ? metrics.avgSuitability + '/100' : 'Belum dianalisis'),
    '- **Rata-rata Risiko (0–100):** ' +
      (metrics.avgRisk !== null
        ? metrics.avgRisk + '/100 (' + metrics.riskTierLabel + ')'
        : 'Belum dianalisis'),
    '- **Zona Perlu Perhatian:** ' + metrics.attentionZoneCount + ' zona',
    '',
    '## Matriks Perbandingan Zona',
    '',
    '| Zona | Elevasi & Lereng | Luas | Komoditas | Kesesuaian | Risiko (0–100) | Tren Pasar |',
    '| --- | --- | --- | --- | --- | --- | --- |'
  );

  for (const row of rows) {
    const cropName = row.ai ? BRIEF_CROP_LABELS[row.ai.crop] : 'Belum ditentukan';
    const suit =
      row.ai && row.ai.suitability_score !== null
        ? row.ai.suitability_score + '/100'
        : '—';
    const risk =
      row.ai && row.ai.risk_score !== null ? row.ai.risk_score + '/100' : '—';
    const trend = row.ai?.market_trend
      ? row.ai.market_trend.toUpperCase() +
        (row.ai.demand_level ? ' (' + row.ai.demand_level + ')' : '')
      : '—';

    lines.push(
      '| ' +
        row.zoneId +
        ' | ' +
        row.physical.elevation_avg +
        ' mdpl · ' +
        row.physical.slope_deg.toFixed(1) +
        '° | ' +
        row.physical.area_hectares.toFixed(2) +
        ' Ha | ' +
        cropName +
        ' | ' +
        suit +
        ' | ' +
        risk +
        ' | ' +
        trend +
        ' |'
    );
  }

  lines.push('', '## Rincian "Kenapa Zona Ini?"', '');

  for (const row of rows) {
    lines.push('### ' + row.zoneId + ' — ' + row.physical.soil_texture);
    lines.push(
      '- **Profil Fisik:** ' +
        row.physical.elevation_avg +
        ' mdpl, lereng ' +
        row.physical.slope_deg.toFixed(1) +
        '°, pH ' +
        row.physical.ph_level.toFixed(1) +
        ', BO ' +
        row.physical.organic_matter_pct.toFixed(1) +
        '%, kelembapan ' +
        row.physical.moisture_level +
        ', drainase ' +
        row.physical.drainage_score +
        '/100.'
    );
    if (row.ai) {
      lines.push(
        '- **Rekomendasi & Alasan:** ' +
          BRIEF_CROP_LABELS[row.ai.crop] +
          ' — ' +
          row.ai.reasoning
      );
      if (row.ai.warning_pin && row.ai.warning_pin.severity !== 'low') {
        lines.push(
          '- **Peringatan & Mitigasi (' +
            row.ai.warning_pin.severity.toUpperCase() +
            '):** ' +
            row.ai.warning_pin.title +
            ' — ' +
            row.ai.warning_pin.message
        );
      }
      if (row.ai.alternatives.length > 0) {
        const altStr = row.ai.alternatives
          .map(
            (a) =>
              BRIEF_CROP_LABELS[a.crop] +
              ' (Kesesuaian ' +
              a.suitability_score +
              ', Risiko ' +
              a.risk_score +
              ')'
          )
          .join('; ');
        lines.push('- **Opsi Alternatif:** ' + altStr);
      }
    }
    lines.push('');
  }

  if (options.includeWhatIfLog) {
    const assistantEntries = whatIfHistory.filter(
      (e) => e.role === 'assistant'
    );
    lines.push('## Riwayat Simulasi What-If', '');
    if (assistantEntries.length === 0) {
      lines.push('_Belum ada simulasi What-If yang dijalankan pada sesi ini._');
    } else {
      assistantEntries.forEach((entry, idx) => {
        lines.push(
          idx +
            1 +
            '. **Skenario:** "' +
            entry.prompt +
            '"  \n   **Hasil:** ' +
            entry.message +
            (entry.updatedZoneIds && entry.updatedZoneIds.length > 0
              ? ' _(Zona terdampak: ' + entry.updatedZoneIds.join(', ') + ')_'
              : '')
        );
      });
    }
    lines.push('');
  }

  lines.push(
    '---',
    '**Disclaimer Decision Support:** Dokumen ini disusun sebagai alat bantu keputusan (*Decision Support*) berbasis data elevasi (' +
      farm.elevation_source_label +
      ') dan skenario validasi/simulasi. Keputusan akhir sepenuhnya berada di tangan petani atau pengelola lahan. Dokumen ini tidak memuat prediksi harga Rupiah, estimasi modal/profit, volume panen kuantitatif, jadwal tanam harian (HST), maupun perhitungan BEP.'
  );

  return lines.join('\n');
}
