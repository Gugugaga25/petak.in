import {
  CROP_COLORS,
  type ScenePatch,
  type SceneResponse,
} from '@/types/scene';

/**
 * 3 Snapshot Fallback JSON tervalidasi kontrak Pydantic <-> TypeScript
 * untuk ketahanan demo bila backend/LLM timeout atau gagal (NFR-03 & code_standards.md).
 */
export const FALLBACK_ANALYZE_SCENE: SceneResponse = {
  reasoning_steps: [
    'Membaca profil topografi & tanah otomatis dari PostGIS',
    'Mengevaluasi kesesuaian 4 komoditas resmi terhadap elevasi & drainase',
    'Menyintesis sinyal tren harga & permintaan pasar baseline',
    'Mengunci skor kesesuaian, risiko, dan warning pin secara deterministik',
  ],
  scene: {
    farm_id: 'farm_demo_01',
    revision: 1,
    data_label: 'Skenario Validasi/Simulasi',
    generated_at: '2026-12-26T00:00:00.000Z',
    summary:
      'Diversifikasi 4 komoditas direkomendasikan sesuai kontur lahan: Padi pada zona elevasi lebih rendah, Cabai Rawit dan Tomat pada drainase lancar dengan catatan mitigasi hujan, serta Jagung pada lereng sedang.',
    assumptions: [
      'Konteks musim: Awal Musim Hujan (kelembapan sedang–tinggi)',
      'Sinyal pasar menggunakan data baseline seeded (tanpa proyeksi Rupiah)',
    ],
    zones: [
      {
        zone_id: 'Z-A',
        crop: 'padi',
        color_hex: CROP_COLORS.padi,
        market_trend: 'stabil',
        demand_level: 'tinggi',
        suitability_score: 86,
        risk_score: 21,
        reasoning:
          'Kelembapan lahan yang baik mendukung fase vegetatif Padi dengan tingkat permintaan pasar yang stabil dan risiko genangan rendah.',
        warning_pin: null,
        alternatives: [
          {
            crop: 'jagung',
            market_trend: 'stabil',
            demand_level: 'sedang',
            suitability_score: 79,
            risk_score: 26,
            reasoning: 'Adaptif terhadap tekstur tanah lokal dengan risiko rendah.',
            warning_pin: null,
          },
          {
            crop: 'tomat',
            market_trend: 'naik',
            demand_level: 'tinggi',
            suitability_score: 71,
            risk_score: 48,
            reasoning: 'Tren harga menguat namun memerlukan pengelolaan drainase ekstra.',
            warning_pin: {
              severity: 'medium',
              title: 'Drainase Hujan',
              message: 'Pantau aliran air agar tidak menggenang pada akar tomat.',
            },
          },
        ],
      },
      {
        zone_id: 'Z-B',
        crop: 'cabai_rawit',
        color_hex: CROP_COLORS.cabai_rawit,
        market_trend: 'naik',
        demand_level: 'tinggi',
        suitability_score: 74,
        risk_score: 72,
        reasoning:
          'Permintaan Cabai Rawit tinggi dengan tren harga menguat, tetapi kelembapan tinggi dan kemiringan lereng meningkatkan risiko penyakit akar saat hujan lebat.',
        warning_pin: {
          severity: 'high',
          title: 'Risiko Genangan & Lereng',
          message:
            'Curah hujan tinggi berpotensi memicu busuk akar pada Cabai Rawit; perkuat saluran drainase dan bedengan.',
        },
        alternatives: [
          {
            crop: 'jagung',
            market_trend: 'stabil',
            demand_level: 'sedang',
            suitability_score: 84,
            risk_score: 24,
            reasoning: 'Lebih tahan terhadap limpasan lereng dibanding Cabai Rawit.',
            warning_pin: null,
          },
          {
            crop: 'tomat',
            market_trend: 'naik',
            demand_level: 'tinggi',
            suitability_score: 72,
            risk_score: 54,
            reasoning: 'Kesesuaian elevasi baik dengan risiko kelembapan sedang.',
            warning_pin: {
              severity: 'medium',
              title: 'Kelembapan Sedang',
              message: 'Perlu sirkulasi udara dan parit pembuangan air lereng.',
            },
          },
        ],
      },
      {
        zone_id: 'Z-C',
        crop: 'jagung',
        color_hex: CROP_COLORS.jagung,
        market_trend: 'stabil',
        demand_level: 'sedang',
        suitability_score: 84,
        risk_score: 28,
        reasoning:
          'Jagung cocok pada drainase lancar dengan stabilitas pasar yang baik sebagai penyeimbang risiko oversupply.',
        warning_pin: null,
        alternatives: [
          {
            crop: 'tomat',
            market_trend: 'naik',
            demand_level: 'tinggi',
            suitability_score: 78,
            risk_score: 46,
            reasoning: 'Cocok dengan elevasi menengah namun sensitif kelembapan berlebih.',
            warning_pin: {
              severity: 'medium',
              title: 'Kelembapan',
              message: 'Pastikan drainase permukaan tetap terbuka saat hujan.',
            },
          },
          {
            crop: 'padi',
            market_trend: 'stabil',
            demand_level: 'tinggi',
            suitability_score: 75,
            risk_score: 34,
            reasoning: 'Cukup sesuai namun memerlukan retensi air lebih tinggi.',
            warning_pin: null,
          },
        ],
      },
      {
        zone_id: 'Z-D',
        crop: 'tomat',
        color_hex: CROP_COLORS.tomat,
        market_trend: 'naik',
        demand_level: 'tinggi',
        suitability_score: 81,
        risk_score: 49,
        reasoning:
          'Elevasi dan pH tanah mendukung pertumbuhan Tomat dengan tren permintaan tinggi, disertai risiko kelembapan kategori sedang.',
        warning_pin: {
          severity: 'medium',
          title: 'Kelembapan Daun',
          message:
            'Kelembapan tinggi di musim hujan perlu diantisipasi untuk menjaga kesehatan daun.',
        },
        alternatives: [
          {
            crop: 'jagung',
            market_trend: 'stabil',
            demand_level: 'sedang',
            suitability_score: 82,
            risk_score: 22,
            reasoning: 'Opsi risiko lebih rendah untuk diversifikasi zona.',
            warning_pin: null,
          },
          {
            crop: 'cabai_rawit',
            market_trend: 'naik',
            demand_level: 'tinggi',
            suitability_score: 76,
            risk_score: 56,
            reasoning: 'Peluang pasar tinggi dengan kebutuhan kontrol drainase ketat.',
            warning_pin: {
              severity: 'medium',
              title: 'Drainase',
              message: 'Hindari genangan di sekitar perakaran.',
            },
          },
        ],
      },
    ],
  },
};

export const FALLBACK_WHATIF_SWAP_JAGUNG: ScenePatch = {
  base_revision: 1,
  reasoning_steps: [
    'Mengevaluasi pergantian komoditas Zona Z-B menjadi Jagung',
    'Menghitung ulang skor kesesuaian dan risiko drainase lereng',
  ],
  summary:
    'Zona Z-B diubah menjadi Jagung: risiko genangan turun signifikan dari Tinggi (72) ke Rendah (24) dengan kesesuaian lahan meningkat ke 84.',
  assumptions: [
    'Skenario What-If: Zona Z-B dialihkan ke Jagung',
    'Konteks musim: Awal Musim Hujan',
  ],
  zones: [
    {
      zone_id: 'Z-B',
      crop: 'jagung',
      color_hex: CROP_COLORS.jagung,
      market_trend: 'stabil',
      demand_level: 'sedang',
      suitability_score: 84,
      risk_score: 24,
      reasoning:
        'Jagung jauh lebih adaptif pada kemiringan lereng Z-B sehingga menurunkan risiko genangan secara signifikan dengan tren pasar stabil.',
      warning_pin: null,
      alternatives: [
        {
          crop: 'cabai_rawit',
          market_trend: 'naik',
          demand_level: 'tinggi',
          suitability_score: 74,
          risk_score: 72,
          reasoning: 'Permintaan tinggi namun sensitif genangan pada lereng Z-B.',
          warning_pin: {
            severity: 'high',
            title: 'Risiko Genangan & Lereng',
            message: 'Rentan busuk akar saat curah hujan tinggi.',
          },
        },
        {
          crop: 'tomat',
          market_trend: 'naik',
          demand_level: 'tinggi',
          suitability_score: 72,
          risk_score: 54,
          reasoning: 'Kesesuaian baik dengan risiko kelembapan kategori sedang.',
          warning_pin: {
            severity: 'medium',
            title: 'Kelembapan Sedang',
            message: 'Perlu parit pembuangan air di sisi lereng.',
          },
        },
      ],
    },
  ],
};

export const FALLBACK_WHATIF_KEMARAU: ScenePatch = {
  base_revision: 1,
  reasoning_steps: [
    'Menerapkan skenario musim kemarau panjang pada seluruh zona aktif',
    'Menghitung ulang sensitivitas kebutuhan air tiap komoditas',
  ],
  summary:
    'Pada skenario kemarau panjang, risiko defisit air meningkat pada Padi di Z-A (risiko sedang 58), sementara Jagung tetap paling adaptif.',
  assumptions: [
    'Skenario What-If: Musim kemarau maju / curah hujan rendah',
    'Kelembapan tanah turun satu tingkat dari baseline',
  ],
  zones: [
    {
      zone_id: 'Z-A',
      crop: 'padi',
      color_hex: CROP_COLORS.padi,
      market_trend: 'stabil',
      demand_level: 'tinggi',
      suitability_score: 64,
      risk_score: 58,
      reasoning:
        'Padi membutuhkan ketersediaan air tinggi; pada skenario kemarau, pasokan air permukaan perlu diperhatikan atau dipertimbangkan pengalihan ke Jagung.',
      warning_pin: {
        severity: 'medium',
        title: 'Defisit Air Kemarau',
        message:
          'Kebutuhan air Padi tinggi saat kemarau; evaluasi ketersediaan sumber air atau opsi Jagung.',
      },
      alternatives: [
        {
          crop: 'jagung',
          market_trend: 'stabil',
          demand_level: 'sedang',
          suitability_score: 85,
          risk_score: 26,
          reasoning: 'Lebih toleran terhadap kelembapan rendah pada musim kemarau.',
          warning_pin: null,
        },
        {
          crop: 'cabai_rawit',
          market_trend: 'naik',
          demand_level: 'tinggi',
          suitability_score: 77,
          risk_score: 38,
          reasoning: 'Risiko jamur menurun saat kemarau bila penyiraman terjaga.',
          warning_pin: null,
        },
      ],
    },
  ],
  alternative_recommendations: [
    {
      crop: 'jagung',
      market_trend: 'stabil',
      demand_level: 'sedang',
      suitability_score: 85,
      risk_score: 26,
      reasoning:
        'Toleransi kekeringan lebih baik untuk memitigasi risiko defisit air saat kemarau.',
      warning_pin: null,
    },
    {
      crop: 'cabai_rawit',
      market_trend: 'naik',
      demand_level: 'tinggi',
      suitability_score: 77,
      risk_score: 38,
      reasoning:
        'Menurunkan risiko busuk akar saat curah hujan rendah dengan permintaan pasar tinggi.',
      warning_pin: null,
    },
  ],
};
