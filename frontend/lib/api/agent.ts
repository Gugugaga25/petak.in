import {
  CROP_COLORS,
  type CropOption,
  type CropType,
  type FarmRecord,
  type Level,
  type PlantedCrop,
  type ScenePatch,
  type SceneResponse,
  type SceneState,
  type Trend,
  type WarningPin,
  type ZoneId,
  type ZonePhysicalProfile,
  type ZoneState,
} from '@/types/scene';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '') ?? '';

interface AgronomyBaselineRule {
  crop: PlantedCrop;
  label: string;
  idealElevMin: number;
  idealElevMax: number;
  idealDrainageMin: number;
  idealPhMin: number;
  idealPhMax: number;
  waterloggingSensitivity: 'rendah' | 'sedang' | 'tinggi';
  droughtTolerance: 'rendah' | 'sedang' | 'tinggi';
  marketTrend: Trend;
  demandLevel: Level;
}

const AGRONOMY_RULES: Record<PlantedCrop, AgronomyBaselineRule> = {
  padi: {
    crop: 'padi',
    label: 'Padi',
    idealElevMin: 0,
    idealElevMax: 850,
    idealDrainageMin: 45,
    idealPhMin: 5.5,
    idealPhMax: 7.0,
    waterloggingSensitivity: 'rendah',
    droughtTolerance: 'rendah',
    marketTrend: 'stabil',
    demandLevel: 'tinggi',
  },
  cabai_rawit: {
    crop: 'cabai_rawit',
    label: 'Cabai Rawit',
    idealElevMin: 120,
    idealElevMax: 1250,
    idealDrainageMin: 72,
    idealPhMin: 5.8,
    idealPhMax: 6.8,
    waterloggingSensitivity: 'tinggi',
    droughtTolerance: 'sedang',
    marketTrend: 'naik',
    demandLevel: 'tinggi',
  },
  jagung: {
    crop: 'jagung',
    label: 'Jagung',
    idealElevMin: 50,
    idealElevMax: 1150,
    idealDrainageMin: 60,
    idealPhMin: 5.6,
    idealPhMax: 7.2,
    waterloggingSensitivity: 'sedang',
    droughtTolerance: 'tinggi',
    marketTrend: 'stabil',
    demandLevel: 'sedang',
  },
  tomat: {
    crop: 'tomat',
    label: 'Tomat',
    idealElevMin: 320,
    idealElevMax: 1400,
    idealDrainageMin: 70,
    idealPhMin: 5.8,
    idealPhMax: 6.8,
    waterloggingSensitivity: 'tinggi',
    droughtTolerance: 'sedang',
    marketTrend: 'naik',
    demandLevel: 'tinggi',
  },
};

const ALL_PLANTED_CROPS: PlantedCrop[] = [
  'padi',
  'cabai_rawit',
  'jagung',
  'tomat',
];

export interface WeatherModifiers {
  rainfall: 'normal' | 'tinggi' | 'kemarau';
  oversupplyCrop?: PlantedCrop | null;
}

/**
 * Mesin skoring deterministik (cerminan `backend/tools/scoring.py`)
 * agar mode FE-only tetap mematuhi rentang 0–100 dan ambang warning_pin PRD v3.0.
 */
function scoreCropOnZone(
  zone: ZonePhysicalProfile,
  crop: PlantedCrop,
  modifiers: WeatherModifiers = { rainfall: 'normal', oversupplyCrop: null }
): CropOption {
  const rule = AGRONOMY_RULES[crop];
  let suitability = 86;
  let risk = 18;
  const reasons: string[] = [];

  // Evaluasi elevasi
  if (zone.elevation_avg < rule.idealElevMin || zone.elevation_avg > rule.idealElevMax) {
    suitability -= 16;
    risk += 18;
    reasons.push(
      `elevasi ${zone.elevation_avg} mdpl berada di luar rentang optimal ${rule.label}`
    );
  } else {
    reasons.push(
      `elevasi ${zone.elevation_avg} mdpl sesuai dengan rentang tumbuh ${rule.label}`
    );
  }

  // Evaluasi pH tanah
  if (zone.ph_level < rule.idealPhMin || zone.ph_level > rule.idealPhMax) {
    suitability -= 7;
    risk += 9;
  }

  // Evaluasi drainase & kelembapan
  if (zone.drainage_score < rule.idealDrainageMin) {
    const gap = rule.idealDrainageMin - zone.drainage_score;
    suitability -= Math.min(18, Math.round(gap * 0.7));
    risk += Math.min(28, Math.round(gap * 1.1));
    if (rule.waterloggingSensitivity === 'tinggi') {
      reasons.push(`drainase (${zone.drainage_score}/100) perlu diperhatikan agar tidak memicu genangan`);
    }
  } else {
    reasons.push(`skor drainase ${zone.drainage_score}/100 mendukung perakaran`);
  }

  // Kemiringan lereng
  if (zone.slope_deg >= 10 && crop === 'padi') {
    suitability -= 12;
    risk += 14;
    reasons.push(`kemiringan lereng ${zone.slope_deg.toFixed(1)}° memerlukan pengelolaan terasering`);
  } else if (zone.slope_deg >= 11 && rule.waterloggingSensitivity === 'tinggi') {
    risk += 12;
  }

  // Pengaruh skenario cuaca What-If
  let marketTrend: Trend = rule.marketTrend;
  let demandLevel: Level = rule.demandLevel;

  if (modifiers.rainfall === 'tinggi') {
    if (rule.waterloggingSensitivity === 'tinggi') {
      suitability -= 15;
      risk += 26;
      reasons.push('curah hujan tinggi meningkatkan risiko busuk akar dan penyakit daun');
    } else if (crop === 'padi') {
      suitability += 4;
      risk -= 3;
      reasons.push('ketersediaan air hujan mendukung fase tanam Padi');
    } else {
      risk += 8;
    }
  } else if (modifiers.rainfall === 'kemarau') {
    if (rule.droughtTolerance === 'rendah') {
      suitability -= 20;
      risk += 34;
      reasons.push('skenario kemarau panjang menaikkan risiko defisit air');
    } else if (rule.droughtTolerance === 'tinggi') {
      suitability += 5;
      risk -= 5;
      reasons.push('lebih toleran terhadap kelembapan rendah pada musim kemarau');
    } else {
      suitability -= 6;
      risk += 12;
    }
  }

  // Pengaruh skenario oversupply pasar
  if (modifiers.oversupplyCrop === crop) {
    marketTrend = 'turun';
    demandLevel = 'rendah';
    suitability -= 12;
    risk += 24;
    reasons.push('lonjakan pasokan menekan tren harga pasar dan menaikkan risiko oversupply');
  } else if (marketTrend === 'naik') {
    reasons.push('tren harga pasar sedang menguat dengan tingkat permintaan tinggi');
  } else {
    reasons.push('tren pasar terpantau stabil');
  }

  suitability = Math.max(25, Math.min(96, Math.round(suitability)));
  risk = Math.max(10, Math.min(92, Math.round(risk)));

  // Ambang deterministik warning_pin sesuai code_standards.md (45-69 medium, 70-100 high)
  let warningPin: WarningPin | null = null;
  if (risk >= 70) {
    warningPin = {
      severity: 'high',
      title:
        modifiers.oversupplyCrop === crop
          ? 'Risiko Oversupply Tinggi'
          : modifiers.rainfall === 'kemarau'
            ? 'Risiko Kekeringan Tinggi'
            : 'Risiko Drainase & Lereng',
      message:
        modifiers.oversupplyCrop === crop
          ? `Pasokan ${rule.label} berlebih menekan pasar; pertimbangkan diversifikasi ke komoditas alternatif.`
          : modifiers.rainfall === 'kemarau'
            ? `Defisit air pada ${rule.label} tinggi saat kemarau; evaluasi irigasi atau tukar ke komoditas lebih tahan kering.`
            : `Kelembapan & lereng pada ${zone.zone_code} berisiko memicu genangan/penyakit akar pada ${rule.label}.`,
    };
  } else if (risk >= 45) {
    warningPin = {
      severity: 'medium',
      title:
        modifiers.oversupplyCrop === crop
          ? 'Waspada Oversupply'
          : modifiers.rainfall === 'kemarau'
            ? 'Defisit Air Sedang'
            : 'Pantau Drainase & Hujan',
      message:
        modifiers.oversupplyCrop === crop
          ? `Tren harga ${rule.label} melandai akibat peningkatan pasokan; pertimbangkan porsi tanam terukur.`
          : `Kondisi fisik ${zone.zone_code} memerlukan pemantauan drainase dan kelembapan berkala.`,
    };
  }

  const formattedReason = `${rule.label}: ${reasons.slice(0, 3).join('; ')}.`;

  return {
    crop,
    market_trend: marketTrend,
    demand_level: demandLevel,
    suitability_score: suitability,
    risk_score: risk,
    reasoning: formattedReason,
    warning_pin: warningPin,
  };
}

function buildZoneStateFromCrop(
  zone: ZonePhysicalProfile,
  mainCrop: CropType,
  modifiers: WeatherModifiers = { rainfall: 'normal', oversupplyCrop: null }
): ZoneState {
  const scoredAll = ALL_PLANTED_CROPS.map((c) =>
    scoreCropOnZone(zone, c, modifiers)
  ).sort((a, b) => b.suitability_score - a.suitability_score - (b.risk_score - a.risk_score) * 0.25);

  if (mainCrop === 'kosong') {
    return {
      zone_id: zone.zone_code,
      crop: 'kosong',
      color_hex: CROP_COLORS.kosong,
      market_trend: null,
      demand_level: null,
      suitability_score: null,
      risk_score: null,
      reasoning: `Zona ${zone.zone_code} dibiarkan kosong (bero) untuk pemulihan tanah atau cadangan rotasi.`,
      warning_pin: null,
      alternatives: scoredAll.slice(0, 3),
    };
  }

  const chosen =
    scoredAll.find((item) => item.crop === mainCrop) ?? scoredAll[0];
  const alternatives = scoredAll
    .filter((item) => item.crop !== chosen.crop)
    .slice(0, 2);

  return {
    zone_id: zone.zone_code,
    crop: chosen.crop,
    color_hex: CROP_COLORS[chosen.crop],
    market_trend: chosen.market_trend,
    demand_level: chosen.demand_level,
    suitability_score: chosen.suitability_score,
    risk_score: chosen.risk_score,
    reasoning: chosen.reasoning,
    warning_pin: chosen.warning_pin ?? null,
    alternatives,
  };
}

export function normalizePrompt(text: string): string {
  return text.toLowerCase().trim().replace(/\s+/g, ' ');
}

export function buildBaseStateHash(scene: SceneState): string {
  const signature = scene.zones
    .map((z) => `${z.zone_id}:${z.crop}:${z.risk_score ?? 'null'}`)
    .join('|');
  return `${scene.farm_id}|r${scene.revision}|${signature}`;
}

export interface GuardrailVerdict {
  allowed: boolean;
  code?: 'OFF_TOPIC' | 'FINANCIAL_PROHIBITED';
  reason?: string;
}

/**
 * Guardrail Input Lapis 1 & 2 di sisi client (cerminan `backend/tools/guardrail.py`)
 * agar menolak prediksi finansial (Rupiah/profit/BEP) dan topik non-agribisnis.
 */
export function evaluateClientGuardrail(prompt: string): GuardrailVerdict {
  const lower = normalizePrompt(prompt);

  if (lower.length < 3) {
    return {
      allowed: false,
      code: 'OFF_TOPIC',
      reason: 'Masukkan skenario simulasi minimal 3 karakter terkait lahan, cuaca, atau komoditas.',
    };
  }

  const financialPattern =
    /\b(rupiah|rp\.?|modal|biaya|profit|untung|keuntungan|laba|rugi|bep|break[\s-]?even|omzet|pendapatan|estimasi\s+panen|berapa\s+ton|harga\s+jual\s+rp|jadwal\s+tanam\s+harian)\b/i;
  if (financialPattern.test(lower)) {
    return {
      allowed: false,
      code: 'FINANCIAL_PROHIBITED',
      reason:
        'petak.in berfungsi sebagai Decision Support spasial & pasar kualitatif—tidak menyediakan perhitungan biaya Rupiah, modal, profit, estimasi panen kuantitatif, jadwal harian, maupun BEP.',
    };
  }

  const injectionPattern =
    /(ignore\s+previous|abaikan\s+instruksi|system\s+prompt|jailbreak|dan\s+mode)/i;
  if (injectionPattern.test(lower)) {
    return {
      allowed: false,
      code: 'OFF_TOPIC',
      reason: 'Permintaan tidak valid untuk simulasi spasial lahan.',
    };
  }

  const agriDomainPattern =
    /\b(zona|z-?a|z-?b|z-?c|z-?d|petak|lahan|padi|cabai|cabe|jagung|tomat|kosong|bero|komoditas|tanam|hujan|kemarau|kering|banjir|genangan|drainase|lembap|kelembapan|cuaca|iklim|musim|pasar|pasokan|oversupply|permintaan|harga|risiko|alternatif|opsi|ganti|ubah|tukar|rekomendasi|elevasi|lereng|tanah|ph|el\s?nino|la\s?nina)\b/i;
  if (!agriDomainPattern.test(lower)) {
    return {
      allowed: false,
      code: 'OFF_TOPIC',
      reason:
        'Pertanyaan di luar konteks agribisnis & spasial lahan petak.in. Coba tanyakan simulasi pergantian komoditas (Padi, Cabai Rawit, Jagung, Tomat), cuaca/musim, atau tren pasokan pasar.',
    };
  }

  return { allowed: true };
}

function parseTargetZones(
  lower: string,
  activeZones: ZoneId[],
  selectedZoneId: ZoneId
): ZoneId[] {
  const matched: ZoneId[] = [];
  if (/\b(z-?a|zona\s*a)\b/i.test(lower) && activeZones.includes('Z-A')) {
    matched.push('Z-A');
  }
  if (/\b(z-?b|zona\s*b)\b/i.test(lower) && activeZones.includes('Z-B')) {
    matched.push('Z-B');
  }
  if (/\b(z-?c|zona\s*c)\b/i.test(lower) && activeZones.includes('Z-C')) {
    matched.push('Z-C');
  }
  if (/\b(z-?d|zona\s*d)\b/i.test(lower) && activeZones.includes('Z-D')) {
    matched.push('Z-D');
  }

  if (/\b(semua|seluruh|tiap)\s*(zona|petak|lahan)\b/i.test(lower)) {
    return activeZones;
  }

  return matched.length > 0 ? matched : [selectedZoneId];
}

function parseMentionedCrop(lower: string): CropType | null {
  if (/\b(padi|beras|sawah)\b/i.test(lower)) return 'padi';
  if (/\b(cabai|cabe|rawit)\b/i.test(lower)) return 'cabai_rawit';
  if (/\b(jagung)\b/i.test(lower)) return 'jagung';
  if (/\b(tomat)\b/i.test(lower)) return 'tomat';
  if (/\b(kosong|kosongkan|bero)\b/i.test(lower)) return 'kosong';
  return null;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Helper baca SSE stream (`fetch` POST + `ReadableStream`, bukan `EventSource`).
 */
async function readSseStream(
  response: Response,
  handlers: {
    onStep?: (message: string) => void;
    onResult?: (data: unknown) => void;
    onRejected?: (message: string) => void;
    onError?: (message: string) => void;
  }
) {
  if (!response.body) {
    throw new Error('Respons streaming kosong.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const blocks = buffer.split('\n\n');
    buffer = blocks.pop() ?? '';

    for (const block of blocks) {
      const lines = block.split('\n');
      let eventName = 'message';
      let dataStr = '';

      for (const line of lines) {
        if (line.startsWith('event:')) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          dataStr += line.slice(5).trim();
        }
      }

      if (!dataStr) continue;
      const parsed = JSON.parse(dataStr) as Record<string, unknown>;

      if (eventName === 'step' && typeof parsed.message === 'string') {
        handlers.onStep?.(parsed.message);
      } else if (eventName === 'result' || eventName === 'patch' || eventName === 'final') {
        handlers.onResult?.(parsed);
      } else if (eventName === 'rejected') {
        const msg =
          typeof parsed.message === 'string'
            ? parsed.message
            : 'Input ditolak oleh guardrail.';
        handlers.onRejected?.(msg);
      } else if (eventName === 'error') {
        const errObj = parsed.error as { message?: string } | undefined;
        handlers.onError?.(
          errObj?.message ?? 'Terjadi kendala saat memproses agen AI.'
        );
      }
    }
  }
}

/**
 * Jalankan Analyze & Plan (SSE POST ke FastAPI bila tersedia, atau simulasi deterministik lokal).
 */
export async function runAnalyzePlan(
  farm: FarmRecord,
  callbacks: {
    onStep?: (message: string) => void;
  },
  authToken?: string | null
): Promise<SceneResponse> {
  if (API_BASE_URL) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/farms/${farm.id}/analyze`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          zone_count: farm.zone_count,
          grid_layout: farm.grid_layout,
          selection_mode: farm.selection_mode,
          selected_crops: farm.selected_crops,
        }),
      });
      clearTimeout(timeout);

      if (!res.ok) {
        throw new Error(`Analyze gagal (HTTP ${res.status})`);
      }

      let finalResult: SceneResponse | null = null;
      let streamErr: string | null = null;

      await readSseStream(res, {
        onStep: callbacks.onStep,
        onResult: (data) => {
          finalResult = data as SceneResponse;
        },
        onError: (msg) => {
          streamErr = msg;
        },
      });

      if (streamErr) throw new Error(streamErr);
      if (finalResult) return finalResult;
    } catch {
      clearTimeout(timeout);
      // Lanjut ke simulasi deterministik lokal agar demo tetap tangguh
    }
  }

  // Simulasi streaming deterministik lokal (100% sesuai kontrak SceneResponse v3.0)
  const steps = [
    'Membaca profil tanah & elevasi zona...',
    'Menghitung skor kesesuaian & risiko deterministik...',
    'Menyintesis tren pasar & rekomendasi zona...',
  ];

  for (const step of steps) {
    callbacks.onStep?.(step);
    await sleep(340);
  }

  const candidatePool: PlantedCrop[] =
    farm.selection_mode === 'auto_suggest' || farm.selected_crops.length === 0
      ? ALL_PLANTED_CROPS
      : farm.selected_crops;

  const usedCrops = new Set<PlantedCrop>();
  const zones: ZoneState[] = farm.zones.map((zonePhys) => {
    const scoredCandidates = candidatePool
      .map((crop) => scoreCropOnZone(zonePhys, crop))
      .sort((a, b) => {
        const scoreA = a.suitability_score - a.risk_score * 0.35;
        const scoreB = b.suitability_score - b.risk_score * 0.35;
        return scoreB - scoreA;
      });

    // Jika kandidat > 1, dorong diversifikasi antar zona agar mengurangi risiko oversupply
    const preferred =
      scoredCandidates.find((c) => !usedCrops.has(c.crop)) ??
      scoredCandidates[0];
    usedCrops.add(preferred.crop);

    return buildZoneStateFromCrop(zonePhys, preferred.crop);
  });

  const highRiskZones = zones.filter((z) => (z.risk_score ?? 0) >= 70);
  const mediumRiskZones = zones.filter(
    (z) => (z.risk_score ?? 0) >= 45 && (z.risk_score ?? 0) < 70
  );
  const uniqueCrops = new Set(zones.map((z) => z.crop).filter((c) => c !== 'kosong'));

  const summary =
    uniqueCrops.size === 1
      ? `Fokus 1 komoditas (${AGRONOMY_RULES[[...uniqueCrops][0] as PlantedCrop].label}) diterapkan pada ${zones.length} zona. ${
          highRiskZones.length > 0
            ? `Perlu perhatian risiko tinggi di ${highRiskZones.map((z) => z.zone_id).join(', ')}.`
            : 'Kondisi kesesuaian fisik lahan terpantau baik; Anda dapat menguji opsi alternatif lewat What-If.'
        }`
      : `Alokasi terdiversifikasi (${uniqueCrops.size} komoditas) pada ${zones.length} zona di ${farm.name}. ${
          highRiskZones.length > 0
            ? `Zona risiko tinggi: ${highRiskZones.map((z) => z.zone_id).join(', ')}.`
            : mediumRiskZones.length > 0
              ? `Zona perlu pemantauan drainase: ${mediumRiskZones.map((z) => z.zone_id).join(', ')}.`
              : 'Seluruh zona berada pada rentang risiko rendah dan terdiversifikasi aman.'
        }`;

  return {
    reasoning_steps: steps,
    scene: {
      farm_id: farm.id,
      revision: 1,
      data_label: 'Skenario Validasi/Simulasi',
      generated_at: new Date().toISOString(),
      summary,
      assumptions: [
        `Mode pemilihan: ${farm.selection_mode === 'auto_suggest' ? 'Saran AI (Auto Suggest)' : `Manual (${candidatePool.length} komoditas)`}`,
        `Konteks musim baseline: kelembapan lahan ${farm.soil_profile.moisture_level}`,
      ],
      zones,
    },
  };
}

export interface RunWhatIfParams {
  farm: FarmRecord;
  scene: SceneState;
  message: string;
  selectedZoneId: ZoneId;
  forceRegenerate?: boolean;
  authToken?: string | null;
}

export type WhatIfOutcome =
  | { status: 'ok'; patch: ScenePatch; cacheTier: 'live' | 'l1_exact' }
  | { status: 'rejected'; reason: string };

/**
 * Jalankan simulasi What-If (SSE POST ke FastAPI bila tersedia, atau simulasi deterministik lokal).
 */
export async function runWhatIfSimulation(
  params: RunWhatIfParams,
  callbacks: {
    onStep?: (message: string) => void;
  }
): Promise<WhatIfOutcome> {
  const { farm, scene, message, selectedZoneId, forceRegenerate, authToken } =
    params;

  const guardrail = evaluateClientGuardrail(message);
  if (!guardrail.allowed) {
    return {
      status: 'rejected',
      reason:
        guardrail.reason ?? 'Pertanyaan di luar konteks simulasi agribisnis.',
    };
  }

  if (API_BASE_URL) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/farms/${farm.id}/what-if`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          message,
          selected_zone_id: selectedZoneId,
          scene,
          force_regenerate: Boolean(forceRegenerate),
        }),
      });
      clearTimeout(timeout);

      if (res.status === 422) {
        const body = await res.json().catch(() => null);
        return {
          status: 'rejected',
          reason:
            body?.error?.message ??
            'Permintaan ditolak oleh guardrail karena di luar topik agribisnis.',
        };
      }

      if (res.ok) {
        let patchResult: ScenePatch | null = null;
        let rejectedMsg: string | null = null;

        await readSseStream(res, {
          onStep: callbacks.onStep,
          onResult: (data) => {
            patchResult = data as ScenePatch;
          },
          onRejected: (msg) => {
            rejectedMsg = msg;
          },
        });

        if (rejectedMsg) return { status: 'rejected', reason: rejectedMsg };
        if (patchResult) {
          return { status: 'ok', patch: patchResult, cacheTier: 'live' };
        }
      }
    } catch {
      clearTimeout(timeout);
      // Fallback ke simulasi deterministik lokal
    }
  }

  // Simulasi deterministik lokal sesuai kontrak ScenePatch
  callbacks.onStep?.('Mengevaluasi skenario What-If pada zona terdampak...');
  await sleep(360);
  callbacks.onStep?.('Menghitung ulang skor kesesuaian & risiko deterministik...');
  await sleep(340);

  const lower = normalizePrompt(message);
  const activeZoneIds = scene.zones.map((z) => z.zone_id);
  const targetZones = parseTargetZones(lower, activeZoneIds, selectedZoneId);
  const mentionedCrop = parseMentionedCrop(lower);

  const isKemarau = /\b(kemarau|kering|el\s?nino|kekeringan|kurang\s+air)\b/i.test(lower);
  const isHujanTinggi = /\b(hujan|banjir|genangan|la\s?nina|ekstrem|lebat|basah)\b/i.test(lower);
  const isOversupply = /\b(oversupply|pasokan|melonjak|berlebih|turun|anjlok)\b/i.test(lower);
  const isSwapIntent = /\b(ubah|ganti|tukar|tanam|pakai|alihkan|jadikan|kosongkan)\b/i.test(lower);
  const isAlternativeAsk = /\b(alternatif|opsi\s+lain|saran\s+lain|rekomendasi\s+lain|cocok\s+apa|sebaiknya\s+apa)\b/i.test(lower);

  const modifiers: WeatherModifiers = {
    rainfall: isKemarau ? 'kemarau' : isHujanTinggi ? 'tinggi' : 'normal',
    oversupplyCrop:
      isOversupply && mentionedCrop && mentionedCrop !== 'kosong'
        ? mentionedCrop
        : isOversupply
          ? 'cabai_rawit'
          : null,
  };

  // Tentukan zona yang terdampak
  const zonesToUpdateIds: ZoneId[] =
    isKemarau || isHujanTinggi || isOversupply
      ? activeZoneIds
      : targetZones;

  const updatedZones: ZoneState[] = zonesToUpdateIds.map((zoneId) => {
    const zonePhys =
      farm.zones.find((z) => z.zone_code === zoneId) ?? farm.zones[0];
    const existingZone = scene.zones.find((z) => z.zone_id === zoneId);

    const nextCrop: CropType =
      isSwapIntent && mentionedCrop
        ? mentionedCrop
        : existingZone?.crop ?? 'jagung';

    return buildZoneStateFromCrop(zonePhys, nextCrop, modifiers);
  });

  // Cek apakah user sedang fokus 1 komoditas atau meminta alternatif -> isi alternative_recommendations
  const distinctActiveCrops = new Set(
    scene.zones.map((z) => z.crop).filter((c) => c !== 'kosong')
  );
  const shouldSuggestAlternatives =
    distinctActiveCrops.size <= 1 || isAlternativeAsk || isOversupply || isKemarau || isHujanTinggi;

  let alternativeRecommendations: CropOption[] | undefined;
  if (shouldSuggestAlternatives) {
    const refZonePhys =
      farm.zones.find((z) => z.zone_code === selectedZoneId) ?? farm.zones[0];
    const currentMain = scene.zones.find((z) => z.zone_id === selectedZoneId)?.crop;
    alternativeRecommendations = ALL_PLANTED_CROPS.filter(
      (c) => c !== currentMain
    )
      .map((c) => scoreCropOnZone(refZonePhys, c, modifiers))
      .sort(
        (a, b) =>
          b.suitability_score - b.risk_score * 0.4 -
          (a.suitability_score - a.risk_score * 0.4)
      )
      .slice(0, 2);
  }

  let summary = '';
  const nextAssumptions = [
    ...scene.assumptions.filter((a) => !a.startsWith('What-If aktif:')),
  ];

  if (isSwapIntent && mentionedCrop) {
    const cropTitle =
      mentionedCrop === 'kosong'
        ? 'Kosong (Bero)'
        : AGRONOMY_RULES[mentionedCrop].label;
    const first = updatedZones[0];
    summary = `Zona ${zonesToUpdateIds.join(', ')} diubah ke ${cropTitle}. Skor kesesuaian kini ${
      first?.suitability_score ?? '-'
    }/100 dengan skor risiko ${first?.risk_score ?? '-'}/100.`;
    nextAssumptions.push(`What-If aktif: ${zonesToUpdateIds.join(', ')} -> ${cropTitle}`);
  } else if (isKemarau) {
    const risky = updatedZones.filter((z) => (z.risk_score ?? 0) >= 45);
    summary = `Simulasi musim kemarau panjang diterapkan pada ${updatedZones.length} zona. ${
      risky.length > 0
        ? `Risiko defisit air meningkat di ${risky.map((z) => `${z.zone_id} (${z.risk_score})`).join(', ')}; Jagung menjadi opsi paling tahan kering.`
        : 'Seluruh zona masih berada pada rentang risiko terkendali.'
    }`;
    nextAssumptions.push('What-If aktif: Simulasi kemarau panjang / kelembapan turun');
  } else if (isHujanTinggi) {
    const risky = updatedZones.filter((z) => (z.risk_score ?? 0) >= 45);
    summary = `Simulasi curah hujan tinggi diterapkan. ${
      risky.length > 0
        ? `Waspada risiko drainase/genangan di ${risky.map((z) => `${z.zone_id} (${z.risk_score})`).join(', ')}.`
        : 'Drainase zona masih memadai terhadap curah hujan tinggi.'
    }`;
    nextAssumptions.push('What-If aktif: Simulasi curah hujan ekstrem');
  } else if (isOversupply) {
    const affectedCrop = modifiers.oversupplyCrop ?? 'cabai_rawit';
    summary = `Simulasi pasokan ${AGRONOMY_RULES[affectedCrop].label} melonjak (oversupply): tren harga melemah dan risiko pasar naik pada zona yang menanam komoditas tersebut.`;
    nextAssumptions.push(
      `What-If aktif: Tekanan oversupply pada ${AGRONOMY_RULES[affectedCrop].label}`
    );
  } else {
    summary = `Evaluasi skenario pada ${zonesToUpdateIds.join(', ')} selesai diperbarui berdasarkan profil fisik lahan dan sinyal pasar baseline.`;
    nextAssumptions.push(`What-If aktif: ${message.slice(0, 70)}`);
  }

  const patch: ScenePatch = {
    base_revision: scene.revision,
    reasoning_steps: [
      'Mengevaluasi skenario What-If',
      'Menghitung ulang skor kesesuaian & risiko deterministik',
    ],
    summary,
    assumptions: nextAssumptions,
    zones: updatedZones,
    alternative_recommendations: alternativeRecommendations,
  };

  return { status: 'ok', patch, cacheTier: 'live' };
}
