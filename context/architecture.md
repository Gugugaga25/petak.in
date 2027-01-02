# Architecture Context

Versi 3.2 · 2 Januari 2027 · Disinkronkan dengan implementasi aktual `frontend/` (termasuk pull `feat/beranda`)

## Stack

| Layer | Technology | Role | Status |
| --- | --- | --- | --- |
| Framework | Next.js 16.5 (App Router) + React 19 + TypeScript (`.tsx`) | Landing page (`/`), auth split layout (`/sign-in`, `/sign-up`), Stage 1 setup lahan (`/dashboard`), Galeri Lahan Tersimpan (`/dashboard/lahan`), Stage 2 workspace 3D (`/dashboard/[farmId]`), & klien SSE `fetch` | `[EXIST]` |
| Auth | Clerk *(target produksi)* / Cookie sesi lokal sementara (`petakin_session`) | Target: autentikasi riil (`login`/`logout`), `frontend/middleware.ts`, & verifikasi JWT (`sub` claim) di FastAPI (tanpa *guest bypass*). Saat ini `@clerk/nextjs` & `middleware.ts` belum terpasang di FE | `[PLANNED]` (Clerk) / `[EXIST]` (UI Auth) |
| 2D Mapping | Leaflet native (`leaflet` 1.9, `L.map()`, `ssr: false`) | Geocoding alamat (`Nominatim` → `Photon` → referensi lokal), basemap Satelit/OSM, & poligon 4 titik cembung sinkron 2 arah dengan 4 input koordinat (migrasi dari `react-leaflet` demi kompatibilitas React 19 StrictMode & Next.js 16) | `[EXIST]` |
| UI & Styling | Tailwind CSS v4 (`@tailwindcss/turbopack`), Lucide React, `lenis` | Desain *Light Mode* hijau-krem organik (`globals.css`), *smooth scroll* (`Lenis`), komponen kustom responsif (`shadcn/ui` belum diinisialisasi) | `[EXIST]` |
| Client State | Zustand 5 (`useFarmStore`) | State atomik daftar `farms`, `activeFarmId`, `selectedZoneId`, `baseSceneByFarm`, `activeSceneByFarm`, `snapshotsByFarm`, `whatIfHistoryByFarm`, cache L0 *What-If*, `swapZoneAlternative()`, & `resetStore()` | `[EXIST]` |
| 3D Rendering | Three.js 0.188 + `@react-three/fiber` v9 + `@react-three/drei` v10 | Diorama 3D *low-poly* bervolume (*flat-shaded triangular mesh*, 4 pita dinding tanah bertekstur *grain*, tutup bawah, *Depth Control*, *Soil Layer Toggle*), `InstancedMesh` tanaman prosedural (4 file `.glb` sudah `[EXIST]` di `public/models/`, belum dimuat), 4 layer spasial, preset kamera, kompas, & *snapshot* WebGL `1200×480` | `[EXIST]` |
| PDF & Report Export | `@react-pdf/renderer` v4 | Ekspor **Decision Brief** PDF A4 Portrait 2 halaman *light mode* dengan logo vektor (`PetakPdfLogoMark`) & *snapshot* WebGL *on-demand* interaktif (tanpa blok tanda tangan; ekspor `.md` dihapus dari UI) | `[EXIST]` |
| Backend API | FastAPI (Python — *Zero-GDAL* runtime) | Endpoint REST terproteksi, verifikasi JWT Clerk, proxy Open-Meteo Elevation (`httpx`), & SSE streaming (`StreamingResponse`, `text/event-stream`) | `[PLANNED]` |
| Agentic AI | LangGraph / LangChain + Google Gemini API | Dua graf terikat (`analyze_graph.py` & `what_if_graph.py`), parallel data fetching, 3-layer input guardrail, & structured JSON output | `[PLANNED]` |
| Validation | Pydantic (Backend) + TypeScript Interfaces (`frontend/types/scene.ts`) | Kontrak tunggal untuk `FarmRecord`, `SceneResponse`, `ScenePatch`, `ZoneState`, `CropOption`, dan `WarningPin` | `[EXIST]` (FE) / `[PLANNED]` (BE) |
| Database | Supabase (PostgreSQL + PostGIS Vector) | `geometry(Polygon, 4326)` batas lahan, `soil_reference_grid` *nearest-neighbor* GiST, tabel master *read-only* (`agronomy_rules`, `market_trends`), `what_if_cache` (L1/L2), & opsional `saved_scenarios` | `[PLANNED]` |
| Deployment | Vercel (Frontend) + Railway / Render / HF Spaces via Docker (Backend) | Production hosting untuk web app (`frontend/`) dan container FastAPI *Zero-GDAL* (`backend/`) | `[PLANNED]` |

## System Boundaries

### Frontend (`frontend/`) — Mayoritas `[EXIST]`

- `frontend/app/page.tsx` `[EXIST]` — Landing page produk (hero, cara kerja, keunggulan, `InteractiveLandPreview`, pengguna, kontak) dengan `SmoothScrollProvider` (`lenis`)
- `frontend/app/(auth)/sign-in/page.tsx` & `sign-up/page.tsx` `[EXIST]` — Halaman masuk & daftar menggunakan `frontend/components/auth/AuthSplitLayout.tsx` (saat ini menulis cookie lokal `petakin_session=active`; siap diganti komponen Clerk di `/sign-in`)
- `frontend/middleware.ts` `[PLANNED]` — Middleware proteksi rute Clerk untuk `/dashboard`, `/dashboard/lahan`, & `/dashboard/[farmId]` (membiarkan `/` dan `/sign-up` tetap publik)
- `frontend/app/dashboard/page.tsx` `[EXIST]` — Stage 1 (`FarmSetupStage1`): form tambah lahan baru, geocoding alamat, 4 input koordinat sinkron 2 arah, 9 variasi `GridLayout`, pemilihan komoditas, profil tanah otomatis, & dropdown ringkas lahan tersimpan (maks. 5 lahan/akun, diawali `farm_demo_01` *seeded*)
- `frontend/app/dashboard/lahan/page.tsx` `[EXIST]` — Galeri Lahan Tersimpan (`SavedFarmsPage` + `FarmMiniDioramaPreview`): 5 slot kartu lahan dengan pratinjau diorama 3D (cuplikan WebGL asli atau fallback SVG isometrik 4 strata), indikator kuota `X/5`, metrik ringkas, & hapus lahan non-seeded
- `frontend/app/dashboard/[farmId]/page.tsx` `[EXIST]` — Stage 2 (`FarmWorkspaceStage2`): ruang kerja 3D bervolume, 4 layer spasial, kontrol kamera glassmorphic, *Analyze & Plan*, mode *Ambil Ulang Foto 3D*, panel *Analisis Zona*, panel slide **PANDU**, & modal *Decision Brief*
- `frontend/components/map/FarmPolygonMap.tsx` `[EXIST]` — Peta 2D **Leaflet native (`L.map()`, `ssr: false`)** dengan toggle Satelit/OSM, 4 *vertex marker* geser, validasi `isConvexQuad`, & badge zona
- `frontend/components/scene/TerrainDiorama3D.tsx` & `CropInstances.tsx` `[EXIST]` — Generator 3D *low-poly* bervolume R3F, 4 strata dinding tanah, tutup bawah, `InstancedMesh` tanaman prosedural (4 file `.glb` sudah `[EXIST]` di `frontend/public/models/`, belum dimuat ke renderer), proyeksi label/pin, kompas, & *snapshot* WebGL off-screen `1200×480` berlatar gradien
- `frontend/components/panels/ZoneInspectorPanel.tsx` & `WhatIfSimulatorPanel.tsx` `[EXIST]` — Panel *Analisis Zona* (gauge kesesuaian/risiko, profil tanah, tukar alternatif lokal) dan panel chat **PANDU** (*Quick Prompts* dinamis, badge cache L0/L1, tombol *Ulangi* & *Reset*, kartu penolakan guardrail, & `alternative_recommendations`)
- `frontend/components/brief/DecisionBriefModal.tsx`, `DecisionBriefDocument.tsx`, & `PetakPdfLogoMark.tsx` `[EXIST]` — Modal pratinjau + generator PDF A4 Portrait 2 halaman (`@react-pdf/renderer`) dengan logo vektor resmi Petak.in (khusus PDF; ekspor `.md` dihapus dari UI)
- `frontend/public/models/` `[EXIST]` — 4 aset `.glb` (`padi.glb` 125 KB, `jagung.glb` 273 KB, `tomat.glb` 765 KB, `cabai_rawit.glb` 1,51 MB — perlu optimasi `< 1 MB` & integrasi loader)
- `frontend/components/ui/` `[PLANNED]` — Direktori primitif `shadcn/ui` jika kelak diinisialisasi (*Protected*)
- `frontend/types/scene.ts` & `brief.ts` `[EXIST]` — Kontrak TypeScript klien (sumber sinkronisasi dengan `backend/schemas/scene.py`)
- `frontend/store/useFarmStore.ts` `[EXIST]` — Zustand store (`useFarmStore`) mengelola `farms`, `activeSceneByFarm`, `baseSceneByFarm`, `snapshotsByFarm`, `whatIfHistoryByFarm`, cache L0 `whatIfCacheL0`, `swapZoneAlternative()`, & `resetStore()`
- `frontend/lib/api/farms.ts` & `agent.ts` `[EXIST]` — Klien REST (`POST/DELETE /api/v1/farms`), klien SSE `fetch()` POST (`ReadableStream`), plus mode simulasi deterministik lokal (skoring, guardrail klien, `LOCAL_SOIL_REFERENCE_GRID`, Open-Meteo Elevation, Nominatim/Photon) saat `NEXT_PUBLIC_API_BASE_URL` belum dikonfigurasi
- `frontend/lib/geo/polygon.ts` & `terrain3d.ts` `[EXIST]` — Utilitas geometri quad, subdivisi 9 layout, transformasi `geoQuadToWorldQuad` (`Y-up`), & builder geometri 3D
- `frontend/lib/fallback/demoFallbacks.ts` `[EXIST]` — 3 snapshot *fallback* JSON tervalidasi (`FALLBACK_ANALYZE_SCENE`, `FALLBACK_WHATIF_SWAP_JAGUNG`, `FALLBACK_WHATIF_KEMARAU`) (*Protected*)

### Backend, Database & Offline Scripts — `[PLANNED]`

- `backend/api/` `[PLANNED]` — Router FastAPI tipis, verifikasi JWT Clerk JWKS, proxy Open-Meteo Elevation, & SSE formatter
- `backend/agent/analyze_graph.py` `[PLANNED]` — Graf LangGraph untuk *Analyze & Plan* (`manual` 1–4 komoditas atau `auto_suggest`)
- `backend/agent/what_if_graph.py` `[PLANNED]` — Graf LangGraph untuk *What-If* (**PANDU**): L1 cache → 3-layer `input_guardrail` → intent parsing → opsional L2 cache → skoring delta + `alternative_recommendations` → sintesis → validasi Pydantic & upsert cache
- `backend/tools/` `[PLANNED]` — Modul Python terisolasi: fetcher PostGIS (`lookup_soil_characteristics`, `get_market_trends`, `get_agronomy_rules`), `scoring.py` deterministik, `guardrail.py`, & `what_if_cache.py`
- `backend/schemas/scene.py` `[PLANNED]` — Kontrak tunggal Pydantic (`extra="forbid"`) (*Protected*)
- `supabase/` `[PLANNED]` — Migrasi PostGIS, kebijakan RLS, *composite FK*, `seed.sql` (1 lahan demo + `soil_reference_grid`), & `reset_seed.sql` (*Protected*)
- `scripts/preprocess_demnas.py` `[PLANNED]` — Skrip lokal *offline* (`Rasterio`, tidak masuk Docker produksi) untuk memotong sampel GeoTIFF DEMNAS

## Storage Model

- **Supabase (PostgreSQL + PostGIS Vector) — 7 Tabel (`[PLANNED]`):**
  - `farms`: `id`, `clerk_user_id` (maks. 5/akun), `soil_ref_id`, `name`, `address_query`, `boundary_geom` (`Polygon 4326`), `centroid_geom` (`Point 4326`), `area_hectares`, `elevation_grid_json`, `elevation_source` (`demnas_offline` | `open_meteo_glo90` | `fallback`), `soil_profile_json`, `zone_count` (`1..4`), `grid_layout` (`1x1` | `1x2` | `2x1` | `1x3` | `3x1` | `1l2r` | `2x2` | `1x4` | `4x1`), `selection_mode` (`manual` | `auto_suggest`), `selected_crops[]`, `is_seeded`, `dataset_version`, `created_at`, `updated_at`
  - `zones`: `id`, `farm_id`, `zone_code` (`Z-A`–`Z-D`), `area_hectares`, `elevation_avg`, `slope_deg`, `soil_texture`, `ph_level`, `organic_matter_pct`, `moisture_level`, `drainage_score`, `coordinates_json`
  - `soil_reference_grid`: `id`, `region_name`, `source`, `location_geom` (`Point 4326`, GiST index), `soil_texture`, `ph_level`, `organic_matter_pct`, `moisture_baseline`, `drainage_score`, `strata_profile_json`, `dataset_version`
  - `agronomy_rules`: `id`, `commodity` (UK), `display_name`, `ideal_elevation_min/max`, `ideal_moisture`, `ideal_drainage_min`, `ideal_ph_min/max`, `drought_tolerance`, `waterlogging_sensitivity`, `color_hex`, `asset_key`, `dataset_version`
  - `market_trends`: `id`, `commodity` (FK → `agronomy_rules`), `price_trend` (`naik`/`stabil`/`turun`), `demand_level` (`rendah`/`sedang`/`tinggi`), `reference_period`, `notes`, `is_active`, `dataset_version`, `updated_at`
  - `what_if_cache`: `id`, `clerk_user_id`, `farm_id` (composite FK → `farms(id, clerk_user_id)`), `cache_key` (SHA-256), `cache_tier` (`l1_exact`/`l2_intent`), `normalized_prompt`, `quick_prompt_id`, `base_state_hash`, `intent_signature`, `dataset_version`, `scene_patch_json`, `hit_count`, `created_at`, `last_used_at`
  - `saved_scenarios` *(opsional)*: `id`, `clerk_user_id`, `farm_id` (composite FK), `scenario_name`, `scene_state_json`, `created_at`
- **Client Ephemeral State (`useFarmStore` Zustand — `[EXIST]`):** Daftar `farms`, `activeSceneByFarm`, `baseSceneByFarm`, `snapshotsByFarm` (cuplikan 3D WebGL per lahan untuk galeri `/dashboard/lahan`), `whatIfHistoryByFarm`, cache L0 `whatIfCacheL0` (wajib di-reset via `resetStore()` saat logout atau pergantian `clerk_user_id`).
- **Catatan:** `postgis_raster` tidak digunakan pada Supabase managed. `seasonal_context` disimpan sebagai fixture Python *read-only* di MVP.

## Auth and Access Model

- **Target Produksi (Clerk + Mockup `/sign-up`):** Setiap pengguna ruang kerja melakukan *login* riil via Clerk (`/sign-in`) tanpa tombol *guest*. Rute `/sign-up` bersifat *UI-only* tanpa submit backend. Frontend mengirim `Authorization: Bearer <clerk_jwt>` pada setiap permintaan API, dan FastAPI memverifikasi tanda tangan JWT melalui Clerk JWKS serta mengambil `clerk_user_id` secara eksklusif dari claim `sub`.
- **Status Aktual Frontend (Sementara):** `@clerk/nextjs` dan `frontend/middleware.ts` belum dipasang; `AuthSplitLayout.tsx` saat ini menyimpan cookie lokal `petakin_session=active` untuk navigasi demo menuju `/dashboard`. Klien API (`lib/api/farms.ts`, `lib/api/agent.ts`) sudah menyediakan parameter `authToken` untuk mengirim header `Authorization: Bearer <token>` begitu Clerk terhubung.
- **Isolasi Multi-User & Multi-Lahan:**
  - Composite FK `(farm_id, clerk_user_id)` di PostgreSQL.
  - RLS aktif di Supabase + filter eksplisit `WHERE clerk_user_id = :auth_user_id` pada setiap query repository backend (wajib karena `SUPABASE_SERVICE_ROLE_KEY` mem-*bypass* RLS).
  - Eksekusi LangGraph *stateless* antar-user & antar-lahan.

## Invariants

1. **Strict Schema Contract (NFR-03):** Setiap `SceneResponse` dan `ScenePatch` yang dikirim ke frontend wajib lulus validasi Pydantic ketat (`extra="forbid"`) yang selaras dengan `frontend/types/scene.ts`.
2. **No Financial Prediction (Deterministic Scoring Only):** Sistem tidak pernah menghitung biaya Rupiah, modal, profit, volume panen kuantitatif, jadwal tanam harian (HST), atau BEP. `suitability_score` (0–100), `risk_score` (0–100), dan ambang `warning_pin` (`45–69` medium, `70–100` high) dihitung deterministik di `backend/tools/scoring.py`.
3. **Strict Per-User & Per-Farm Cache Isolation (NFR-06):** Entri cache *What-If* (`L0`/`L1`/`L2`) tidak pernah bocor antar `clerk_user_id`, antar `farm_id`, atau antar `base_state_hash`. Tabel master (`soil_reference_grid`, `agronomy_rules`, `market_trends`) bersifat *read-only* saat runtime.
4. **Zero-GDAL Production Backend:** Pustaka GIS native berat (`GDAL`/`Rasterio`/`GeoPandas`) dilarang masuk container Docker produksi. DEMNAS diproses *offline*; lahan baru menggunakan Open-Meteo Elevation GLO-90 JSON + fallback relief mikro.
5. **Unidirectional 3D Data Flow:** Diorama 3D R3F adalah proyeksi visual murni dari state tervalidasi di `useFarmStore` dan profil poligon/elevasi `FarmRecord`.
6. **Three-Layer Input Guardrail:** *Prompt* *What-If* yang tidak *cache hit* melewati cek panjang/injeksi/regex finansial (Lapis 1), validasi entitas MVP (Lapis 2), dan klasifikasi topik cepat saat ambigu (Lapis 3).

---

# petak.in REST API Contracts

Base URL: `/api/v1`

Versi 1.2 · 1 Januari 2027 · Disinkronkan dengan `frontend/types/scene.ts`, `frontend/lib/api/farms.ts`, & `frontend/lib/api/agent.ts`

## Konvensi

- Format request dan response: `application/json`, field `snake_case`. Endpoint agen membalas `text/event-stream`.
- Endpoint terproteksi mewajibkan `Authorization: Bearer <Clerk session token>`.
- Response sukses berisi objeknya langsung, tanpa bungkus `data`.
- Kegagalan validasi: HTTP 422; batas kuota 5 lahan tercapai: HTTP 409 (`FARM_LIMIT_REACHED`); token tidak valid: HTTP 401; farm tidak ditemukan/milik user lain: HTTP 404.
- Semua kegagalan memakai objek `error` (lihat bagian Error).
- Waktu memakai ISO 8601 UTC.
- Tidak ada angka finansial di response mana pun, termasuk teks agen.
- CORS hanya untuk origin frontend.

## Sistem

| Method | Endpoint | Auth | Tujuan |
| --- | --- | --- | --- |
| GET | `/health` | Public | Cek status layanan |

```json
{ "status": "ok" }
```

## Lahan dan Zona

| Method | Endpoint | Auth | Tujuan |
| --- | --- | --- | --- |
| GET | `/farms` | Token | Daftar lahan milik user (maks. 5, termasuk 1 *seeded*) |
| GET | `/farms/{farm_id}` | Token | Detail lengkap `FarmRecord` (poligon, `elevation_grid`, `soil_profile`, `zones`) |
| POST | `/farms` | Token | Buat lahan baru (`CreateFarmRequest`) → simpan PostGIS, lookup tanah & elevasi (`409` jika sudah 5 lahan) |
| DELETE | `/farms/{farm_id}` | Token | Hapus lahan milik user (`ON DELETE CASCADE` ke zona & cache) |

### Body `POST /farms` (`CreateFarmRequest`)

```json
{
  "name": "Blok Selatan Cipanas",
  "address_query": "Kec. Cipanas, Kab. Cianjur, Jawa Barat",
  "boundary_polygon": [[-6.723, 107.0235], [-6.723, 107.0255], [-6.7246, 107.0255], [-6.7246, 107.0235]],
  "zone_count": 4,
  "grid_layout": "2x2",
  "selection_mode": "manual",
  "selected_crops": ["padi", "cabai_rawit", "jagung", "tomat"]
}
```

> Catatan: Frontend juga dapat menyertakan field opsional `elevation_grid`, `soil_profile`, dan `zones` hasil pratinjau Stage 1; backend tetap memvalidasi dan mengotorisasi data fisik/tanah secara server-side dari PostGIS & Open-Meteo GLO-90.

### Response `GET /farms/{farm_id}` & `POST /farms` (`FarmRecord`)

Mengembalikan objek `FarmRecord` sesuai `frontend/types/scene.ts`: `id`, `name`, `address_query`, `boundary_polygon` (4 titik `[lat, lon]`), `centroid`, `area_hectares`, `elevation_source`, `elevation_source_label`, `elevation_grid` (grid 5×5 + `min_m`/`max_m`/`avg_m`/`slope_deg`), `soil_profile` (`strata_profile` 4 lapis), `zone_count` (`1..4`), `grid_layout` (9 opsi), `selection_mode`, `selected_crops`, `zones` (`ZonePhysicalProfile[]`), `is_seeded`, `dataset_version`, `created_at`, `updated_at`.

## Agen AI

| Method | Endpoint | Auth | Tujuan |
| --- | --- | --- | --- |
| POST | `/farms/{farm_id}/analyze` | Token | Analyze & Plan (SSE stream) |
| POST | `/farms/{farm_id}/what-if` | Token | Simulasi What-If via PANDU (SSE stream) |

### Format Stream SSE

Frontend memakai `fetch` + `ReadableStream` (`frontend/lib/api/agent.ts`) karena `EventSource` tidak mendukung `POST` maupun header `Authorization`.

| Event | Isi `data` | Jumlah |
| --- | --- | --- |
| `step` | `{ "index": 1, "message": "..." }` | 0 atau lebih |
| `result` / `patch` / `final` | `SceneResponse` (analyze) atau `ScenePatch` (what-if) | 1 bila sukses |
| `rejected` | `{ "code": "OFF_TOPIC" \| "FINANCIAL_PROHIBITED", "message": "..." }` | 1 bila ditolak guardrail |
| `error` | `{ "error": { "code": "...", "message": "...", "retryable": true, "request_id": "..." } }` | 1 bila gagal |

### Body `POST /farms/{farm_id}/analyze` (`AnalyzeRequest`)

```json
{
  "zone_count": 4,
  "grid_layout": "2x2",
  "selection_mode": "manual",
  "selected_crops": ["padi", "cabai_rawit", "jagung", "tomat"]
}
```

### Body `POST /farms/{farm_id}/what-if` (`WhatIfRequest`)

```json
{
  "message": "Ubah Zona B menjadi Cabai Rawit",
  "selected_zone_id": "Z-B",
  "scene": { "...": "SceneState aktif" },
  "force_regenerate": false
}
```

- `message`: wajib, 3–500 karakter.
- `selected_zone_id`: opsional (`Z-A`–`Z-D`).
- `scene`: wajib (`SceneState` aktif).
- `force_regenerate`: opsional, default `false` (bila `true`, melewati cache L0/L1).

### Aturan State di Frontend (`useFarmStore`)

1. **Menerapkan patch (`applyScenePatch`):** bila `base_revision === revision` aktif, ganti zona berdasarkan `zone_id`, perbarui `summary` dan `assumptions`, lalu naikkan `revision + 1`. Bila tidak sama, buang patch.
2. **Memilih alternatif (`swapZoneAlternative`):** dilakukan langsung di frontend tanpa API. Tukar opsi terpilih dengan komoditas utama, sesuaikan `color_hex`, lalu naikkan `revision + 1`. Zona `kosong` wajib punya 3 alternatif agar setelah dipilih masih tersisa 2.
3. **Reset (`resetWhatIfToBase`):** kembali ke hasil `analyze` terakhir (`baseSceneByFarm`) dan bersihkan riwayat *What-If*.
4. **Reset akun (`resetStore`):** mengosongkan seluruh cache L0 (`whatIfCacheL0`) dan state saat logout/ganti akun.

## Skema Data (Pydantic ↔ `frontend/types/scene.ts`)

Pydantic di backend (`backend/schemas/scene.py`) dan TypeScript di `frontend/types/scene.ts` wajib dijaga sinkron. `color_hex` diisi dari `CROP_COLORS`.

```python
from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, model_validator

CropType = Literal["cabai_rawit", "padi", "jagung", "tomat", "kosong"]
PlantedCrop = Literal["cabai_rawit", "padi", "jagung", "tomat"]
ZoneId = Literal["Z-A", "Z-B", "Z-C", "Z-D"]
ZoneCount = Literal[1, 2, 3, 4]
GridLayout = Literal["1x1", "1x2", "2x1", "1x3", "3x1", "1l2r", "2x2", "1x4", "4x1"]
SelectionMode = Literal["manual", "auto_suggest"]
Trend = Literal["naik", "stabil", "turun"]
Level = Literal["rendah", "sedang", "tinggi"]

CROP_COLORS = {
    "cabai_rawit": "#DC2626",
    "padi": "#65A30D",
    "jagung": "#EAB308",
    "tomat": "#F97316",
    "kosong": "#6B7280",
}


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class WarningPin(Strict):
    severity: Literal["low", "medium", "high"]
    title: str = Field(..., max_length=60)
    message: str = Field(..., max_length=240)


class CropOption(Strict):
    crop: PlantedCrop
    market_trend: Trend
    demand_level: Level
    suitability_score: int = Field(..., ge=0, le=100)
    risk_score: int = Field(..., ge=0, le=100)
    reasoning: str
    warning_pin: Optional[WarningPin] = None


class ZoneState(Strict):
    zone_id: ZoneId
    crop: CropType
    color_hex: str = Field(..., pattern=r"^#[0-9A-Fa-f]{6}$")
    market_trend: Optional[Trend] = None
    demand_level: Optional[Level] = None
    suitability_score: Optional[int] = Field(None, ge=0, le=100)
    risk_score: Optional[int] = Field(None, ge=0, le=100)
    reasoning: str
    warning_pin: Optional[WarningPin] = None
    alternatives: List[CropOption] = Field(..., min_length=2, max_length=3)

    @model_validator(mode="after")
    def check_consistency(self):
        metrics = [self.market_trend, self.demand_level,
                   self.suitability_score, self.risk_score]
        if self.crop == "kosong":
            if len(self.alternatives) != 3:
                raise ValueError("zona kosong: wajib 3 alternatif")
            if any(m is not None for m in metrics):
                raise ValueError("zona kosong: metrik harus null")
        elif any(m is None for m in metrics):
            raise ValueError("zona terisi: metrik wajib ada")
        crops = [a.crop for a in self.alternatives]
        if len(set(crops)) != len(crops) or self.crop in crops:
            raise ValueError("alternatif harus unik dan beda dari utama")
        if self.color_hex.upper() != CROP_COLORS[self.crop]:
            raise ValueError("warna tidak sesuai komoditas")
        return self


class SceneState(Strict):
    farm_id: str
    revision: int = Field(..., ge=1)
    data_label: Literal["Skenario Validasi/Simulasi"]
    generated_at: datetime
    summary: str
    assumptions: List[str]
    zones: List[ZoneState] = Field(..., min_length=1, max_length=4)

    @model_validator(mode="after")
    def unique_zones(self):
        if len({z.zone_id for z in self.zones}) != len(self.zones):
            raise ValueError("zone_id duplikat")
        return self


class SceneResponse(Strict):
    reasoning_steps: List[str]
    scene: SceneState


class ScenePatch(Strict):
    base_revision: int = Field(..., ge=1)
    reasoning_steps: List[str]
    summary: str
    assumptions: List[str]
    zones: List[ZoneState]
    alternative_recommendations: Optional[List[CropOption]] = None

    @model_validator(mode="after")
    def unique_zones(self):
        if len({z.zone_id for z in self.zones}) != len(self.zones):
            raise ValueError("zone_id duplikat")
        return self


class AnalyzeRequest(Strict):
    zone_count: Optional[ZoneCount] = None
    grid_layout: Optional[GridLayout] = None
    selection_mode: Optional[SelectionMode] = None
    selected_crops: Optional[List[PlantedCrop]] = None


class WhatIfRequest(Strict):
    message: str = Field(..., min_length=3, max_length=500)
    selected_zone_id: Optional[ZoneId] = None
    scene: SceneState
    force_regenerate: bool = False
```

## Error

```json
{
  "error": {
    "code": "OFF_TOPIC",
    "message": "Pertanyaan di luar topik agribisnis.",
    "retryable": false,
    "request_id": "req_123"
  }
}
```

| HTTP | Code | Kapan | Aksi frontend |
| --- | --- | --- | --- |
| 401 | `UNAUTHENTICATED` | Token tidak ada atau kedaluwarsa | Arahkan ke `/sign-in` |
| 404 | `FARM_NOT_FOUND` | Farm tidak ada atau bukan milik user | Tampilkan pesan |
| 409 | `FARM_LIMIT_REACHED` | User mencoba menambah lahan ke-6 | Tampilkan pesan batas 5 lahan |
| 422 | `VALIDATION_ERROR` | Body tidak sesuai skema, atau `farm_id` beda dengan `scene.farm_id` | Tampilkan pesan |
| 422 | `OFF_TOPIC` / `FINANCIAL_PROHIBITED` | Ditolak guardrail sebelum LLM dipanggil | Tampilkan kartu penolakan di PANDU |
| 429 | `RATE_LIMITED` | Terlalu banyak request | Coba lagi nanti |
| 502 | `AGENT_FAILED` / `INVALID_AGENT_OUTPUT` | LLM/tool gagal atau tidak lolos Pydantic | Retry atau fallback JSON |
| 504 | `AGENT_TIMEOUT` | Lewat batas waktu (10–12 detik) | Retry atau fallback JSON |

## Cakupan Kebutuhan Fungsional

| FR | Cakupan API |
| --- | --- |
| FR-01 | Verifikasi token Clerk di semua endpoint terproteksi |
| FR-02 | `GET /farms`, `POST /farms`, `GET /farms/{farm_id}`, `DELETE /farms/{farm_id}` |
| FR-03 | `boundary_polygon`, `elevation_grid`, `soil_profile`, & `zones` di `FarmRecord` |
| FR-04, FR-05 | `POST /farms/{farm_id}/analyze` |
| FR-06 | Data `SceneState` & `ZoneInspectorPanel` di frontend |
| FR-07 | `POST /farms/{farm_id}/what-if` (PANDU) |
| FR-08 | Dibuat di frontend (`DecisionBriefModal` + `DecisionBriefDocument`) dari `SceneState` |
