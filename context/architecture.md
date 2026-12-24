# Architecture Context

## Stack

| Layer | Technology | Role |
| --- | --- | --- |
| Framework | Next.js (App Router) + TypeScript (`.tsx`) | Web application shell, Clerk route middleware, mockup `/register` page, multi-land dashboard, and SSE `fetch` client |
| Auth | Clerk | Real user authentication (`login`/`logout`), session management, and JWT verification (`sub` claim) for both Next.js and FastAPI (no guest bypass; `/register` is UI-only mockup) |
| 2D Mapping | Leaflet (`react-leaflet` v5, `ssr: false`) | Address geocoding redirect and 4-point polygon (`rectangle`/convex quad) drawing for new farms |
| UI & Styling | Tailwind CSS + `shadcn/ui` + Lucide React | Responsive layout shell (final visual design WIP by UI/UX team), skeleton loaders, step loaders, and stroke-based iconography |
| Client State | Zustand | Atomic client state for active `SceneState`, selected `zone_id`, layer toggles, L0 *What-If* cache, and SSE reasoning logs |
| 3D Rendering | Three.js / React Three Fiber (R3F) + `@react-three/drei` | Procedural low-poly **volumetric** terrain diorama (flat-shaded triangular mesh, 4-strata soil side walls, *Depth Control*, *Soil Layer Toggle*), `InstancedMesh` crops, camera presets (*Reset* / *2D-like*), and `<Html>` warning pins |
| PDF Export | `@react-pdf/renderer` *(fallback: `react-to-print`)* | Client-side generation of A4 Portrait 2-page light-mode **Decision Brief** PDF with on-demand WebGL snapshot (no approval/sign-off block) |
| Backend API | FastAPI (Python — *Zero-GDAL* runtime) | Authenticated REST endpoints, Clerk JWT validation, Open-Meteo Elevation proxy (`httpx`), and SSE streaming (`StreamingResponse`, `text/event-stream`) |
| Agentic AI | LangGraph / LangChain + Google Gemini API | Two bounded workflow graphs (`analyze_graph.py` & `what_if_graph.py`), parallel data fetching, 3-layer input guardrail, and structured JSON output |
| Validation | Pydantic (Backend) + TypeScript Interfaces (Frontend) | Single-source-of-truth contract enforcing `SceneResponse`, `ScenePatch`, `ZoneState`, and `WarningPin` |
| Database | Supabase (PostgreSQL + PostGIS Vector) | PostGIS `geometry(Polygon, 4326)` for farm boundaries, `soil_reference_grid` nearest-neighbor lookup, seeded master tables (`agronomy_rules`, `market_trends`), `what_if_cache` (L1/L2), and optional `saved_scenarios` |
| Deployment | Vercel (Frontend) + Railway / Render / HF Spaces via Docker (Backend) | Production hosting for web app and lightweight containerized FastAPI agent service |

## System Boundaries

- `frontend/middleware.ts` — Clerk authentication middleware protecting workspace routes and redirecting unauthenticated visitors to `/sign-in` (keeps `/register` mockup public)
- `frontend/app/(auth)/` — Clerk `<SignIn />` page (no guest bypass) and UI-only `/register` mockup page (no backend submission)
- `frontend/app/` — Next.js App Router workspace shell, multi-farm dashboard (max 5 farms/account), and new-farm Leaflet page
- `frontend/components/map/` — Client-only Leaflet 4-point polygon picker and address geocoding search (`Nominatim` on submit / `Photon`)
- `frontend/components/scene/` — R3F procedural low-poly volumetric diorama (`Terrain Mesh`, `Zone Mesh` presets `1/2/3/4`, 4-strata `Side Wall` & `Soil Layer Mesh`, `Depth Control`, `InstancedMesh` crops, camera presets, on-demand WebGL snapshot capture, and `<Html>` warning pins)
- `frontend/components/panels/` — Context & control panels (*Analyze & Plan*, SSE reasoning log, *Kenapa Zona Ini?* inspector, *What-If* chat with dynamic *Quick Prompts* & regenerate control; final UI placement follows UI/UX team)
- `frontend/components/brief/` — `@react-pdf/renderer` **Decision Brief** A4 Portrait 2-page PDF document and preview modal
- `frontend/components/ui/` — Protected generated UI primitives (`shadcn/ui`)
- `frontend/types/` — Shared TypeScript interfaces mirroring backend Pydantic models (`scene.ts`, `brief.ts`)
- `frontend/store/` — Zustand store managing active `SceneState`, `selectedZoneId`, `activeLayer`, `whatIfHistory`, L0 client cache (keyed by `clerk_user_id` + `farm_id`), and `resetStore()` on logout/user switch
- `frontend/lib/` — SSE `fetch()` POST stream reader, Clerk token helper, and 2–3 locked **fallback JSON** simulation snapshots for demo resilience
- `backend/api/` — Thin FastAPI routers, Clerk JWKS/JWT verification dependency, Open-Meteo Elevation helper, and SSE event formatter
- `backend/agent/analyze_graph.py` — Bounded LangGraph workflow for initial *Analyze & Plan* synthesis (`manual` 1–4 crops or `auto_suggest`)
- `backend/agent/what_if_graph.py` — Bounded LangGraph workflow for *What-If* simulation (L1 cache lookup → 3-layer `input_guardrail` → intent parsing → optional L2 cache lookup → deterministic delta scoring + alternative crop suggestions → synthesis → Pydantic validation & cache upsert)
- `backend/tools/` — Isolated Python modules: Supabase PostGIS fetchers (`lookup_soil_characteristics`, `get_market_trends`, `get_agronomy_rules`), deterministic `scoring.py`, `guardrail.py`, and `what_if_cache.py`
- `backend/schemas/` — Single-source-of-truth Pydantic schemas (`scene.py`)
- `supabase/` — PostGIS migrations, RLS policies, composite FK constraints, `seed.sql` (1 seeded demo farm + `soil_reference_grid`), and `reset_seed.sql`
- `scripts/preprocess_demnas.py` — Offline developer script using `Rasterio` locally (never in production Docker) to pre-cut DEMNAS GeoTIFF samples for seeded demo farms

## Storage Model

- **Supabase (PostgreSQL + PostGIS Vector) — 7 Tables:**
  - `farms`: `id`, `clerk_user_id` (max 5/account), `soil_ref_id`, `name`, `address_query`, `boundary_geom` (`Polygon 4326`), `centroid_geom` (`Point 4326`), `area_hectares`, `elevation_grid_json`, `elevation_source` (`demnas_offline` | `open_meteo_glo90` | `fallback`), `soil_profile_json`, `zone_count` (`1..4`), `grid_layout` (`1x1` | `1x2` | `1x3` | `2x2`), `selection_mode` (`manual` | `auto_suggest`), `selected_crops[]`, `is_seeded`, `dataset_version`, `created_at`, `updated_at`
  - `zones`: `id`, `farm_id`, `zone_code` (`Z-A`–`Z-D`), `area_hectares`, `elevation_avg`, `slope_deg`, `soil_texture`, `ph_level`, `organic_matter_pct`, `moisture_level`, `drainage_score`, `coordinates_json`
  - `soil_reference_grid`: `id`, `region_name`, `source`, `location_geom` (`Point 4326`, GiST index), `soil_texture`, `ph_level`, `organic_matter_pct`, `moisture_baseline`, `drainage_score`, `strata_profile_json`, `dataset_version`
  - `agronomy_rules`: `id`, `commodity` (UK), `display_name`, `ideal_elevation_min/max`, `ideal_moisture`, `ideal_drainage_min`, `ideal_ph_min/max`, `drought_tolerance`, `waterlogging_sensitivity`, `color_hex`, `asset_key`, `dataset_version`
  - `market_trends`: `id`, `commodity` (FK → `agronomy_rules`), `price_trend` (`naik`/`stabil`/`turun`), `demand_level` (`rendah`/`sedang`/`tinggi`), `reference_period`, `notes`, `is_active`, `dataset_version`, `updated_at`
  - `what_if_cache`: `id`, `clerk_user_id`, `farm_id` (composite FK → `farms(id, clerk_user_id)`), `cache_key` (SHA-256), `cache_tier` (`l1_exact`/`l2_intent`), `normalized_prompt`, `quick_prompt_id`, `base_state_hash`, `intent_signature`, `dataset_version`, `scene_patch_json`, `hit_count`, `created_at`, `last_used_at`
  - `saved_scenarios` *(optional)*: `id`, `clerk_user_id`, `farm_id` (composite FK), `scenario_name`, `scene_state_json`, `created_at`
- **Client Ephemeral State (Zustand):** Active `SceneState`, L0 in-memory *What-If* cache (strictly wiped on logout or `clerk_user_id` change), layer toggles, `whatIfHistory`, and SSE logs
- **Note:** `postgis_raster` is not used on Supabase managed instances. `seasonal_context` is kept as a read-only Python fixture in MVP.

## Auth and Access Model

- **Real Login (Clerk) + UI-Only Register Mockup:** Every authenticated workspace user signs in via Clerk (`/sign-in`). There is no guest bypass button. The `/register` page is a complete UI-only mockup without backend submission.
- **API Authorization:** Frontend attaches `Authorization: Bearer <clerk_jwt>` on every protected request. FastAPI verifies the JWT signature via cached Clerk JWKS and extracts `clerk_user_id` strictly from the verified `sub` claim.
- **Strict Multi-User & Multi-Farm Isolation:**
  - Composite FK `(farm_id, clerk_user_id)` enforces isolation physically in PostgreSQL.
  - RLS is enabled on user-scoped Supabase tables, and every backend repository query enforces an explicit `WHERE clerk_user_id = :auth_user_id` filter (mandatory because `SUPABASE_SERVICE_ROLE_KEY` bypasses RLS).
  - LangGraph executions are stateless across users and farms.

## Invariants

1. **Strict Schema Contract (NFR-03):** Every `SceneResponse` and `ScenePatch` emitted to the frontend must pass strict Pydantic validation matching `frontend/types/scene.ts`.
2. **No Financial Prediction (Deterministic Scoring Only):** The system never computes Rupiah costs, profits, yields, planting schedules, or BEP. `suitability_score` (0–100), `risk_score` (0–100), and `warning_pin` severity thresholds are computed deterministically in `backend/tools/scoring.py`.
3. **Strict Per-User & Per-Farm Cache Isolation (NFR-06):** *What-If* cache entries (`L0`/`L1`/`L2`) never leak across different `clerk_user_id` values, `farm_id` values, or `base_state_hash` states. Master tables (`soil_reference_grid`, `agronomy_rules`, `market_trends`) are strictly read-only at runtime.
4. **Zero-GDAL Production Backend:** Heavy native GIS libraries (`GDAL`/`Rasterio`/`GeoPandas`) are excluded from production Docker containers. Seeded DEMNAS rasters are pre-processed offline; new farms use Open-Meteo Elevation GLO-90 JSON + fallback micro-relief.
5. **Unidirectional 3D Data Flow:** The R3F volumetric diorama is a pure visual projection of Zustand's validated `SceneState` and farm polygon/elevation data.
6. **Three-Layer Input Guardrail:** Uncached *What-If* prompts pass deterministic length/injection/financial regex checks (Layer 1), MVP entity validation (Layer 2), and quick topic classification when ambiguous (Layer 3).

---

# petak.in REST API Contracts

Base URL: `/api/v1`

Versi 1.1 · 22 Desember 2026 · Acuan: `context/project_overview.md` · Susunan dokumen mengikuti API Contracts BogorSehat

Dokumen ini mengatur backend FastAPI dan format data yang dipakai frontend. Login dan logout ditangani Clerk.

## Konvensi

- Format request dan response: `application/json`, field `snake_case`. Endpoint agen membalas `text/event-stream`.
- Endpoint terproteksi mewajibkan `Authorization: Bearer <Clerk session token>`.
- Response sukses berisi objeknya langsung, tanpa bungkus `data`.
- Kegagalan validasi: HTTP 422.
- Token tidak ada atau tidak valid: HTTP 401.
- Farm tidak ada atau milik user lain: HTTP 404.
- Semua kegagalan memakai objek `error` (lihat bagian Error).
- Waktu memakai ISO 8601 UTC.
- Tidak ada angka finansial di response mana pun, termasuk teks agen.
- CORS hanya untuk origin frontend.

## Keputusan dan asumsi

- Diputuskan: 1 komoditas utama + alternatif per zona; state What-If di frontend; Decision Brief dibuat di frontend; auth memakai Clerk.
- Asumsi: streaming memakai SSE; frontend tidak membaca Supabase langsung; cuaca berasal dari data seeded; Quick Prompts ditulis di frontend.

## Sistem

| Method | Endpoint | Auth | Tujuan |
| --- | --- | --- | --- |
| GET | `/health` | Public | Cek layanan |

```json
{ "status": "ok" }
```

## Lahan dan zona

| Method | Endpoint | Auth | Tujuan |
| --- | --- | --- | --- |
| GET | `/farms` | Token | Daftar lahan milik user |
| GET | `/farms/{farm_id}` | Token | Detail lahan, zona, heightmap |

Tidak ada pagination karena data MVP sedikit.

### Objek daftar lahan

```json
{ "farms": [{ "id": "farm_demo_01", "name": "Lahan Demo", "location": "Bogor" }] }
```

### Objek detail lahan

Contoh hanya memuat satu zona; response asli berisi 3–4.

```json
{
  "id": "farm_demo_01",
  "name": "Lahan Demo",
  "location": "Bogor",
  "heightmap_url": "https://example.com/heightmap.png",
  "zones": [
    {
      "zone_code": "Z-A",
      "elevation_avg": 412.5,
      "moisture_level": "sedang",
      "drainage_score": 72,
      "coordinates": [[0.0, 0.0], [0.5, 0.0], [0.5, 0.5], [0.0, 0.5]]
    }
  ]
}
```

- `heightmap_url`: PNG grayscale.
- `elevation_avg`: meter di atas permukaan laut.
- `moisture_level`: `rendah`, `sedang`, atau `tinggi`.
- `drainage_score`: 0–100, makin tinggi makin baik.
- `coordinates`: poligon `[x, z]`, dinormalisasi 0–1 terhadap heightmap.

## Agen AI

| Method | Endpoint | Auth | Tujuan |
| --- | --- | --- | --- |
| POST | `/farms/{farm_id}/analyze` | Token | Analyze & Plan |
| POST | `/farms/{farm_id}/what-if` | Token | Simulasi What-If |

### Format stream

Frontend memakai `fetch` dengan `ReadableStream`, karena `EventSource` tidak bisa mengirim `POST` atau header `Authorization`.

| Event | Isi `data` | Jumlah |
| --- | --- | --- |
| `step` | `{ "index": 1, "message": "..." }` | 0 atau lebih |
| `result` | `SceneResponse` (analyze) atau `ScenePatch` (what-if) | 1 bila sukses |
| `error` | Objek error | 1 bila gagal |

### Body analyze

```json
{}
```

### Body what-if

`scene` adalah `SceneState` aktif, di sini dipersingkat.

```text
{
  "message": "Ubah Zona B menjadi Cabai Rawit",
  "selected_zone_id": "Z-B",
  "scene": { ... }
}
```

- `message`: wajib, 3–500 karakter.
- `selected_zone_id`: opsional.
- `scene`: wajib.

### Contoh hasil what-if (`ScenePatch`)

```json
{
  "base_revision": 1,
  "reasoning_steps": ["Mengevaluasi cabai rawit di Z-B"],
  "summary": "Z-B diubah menjadi cabai rawit dengan risiko drainase.",
  "assumptions": ["Z-B ditanami cabai rawit"],
  "zones": [
    {
      "zone_id": "Z-B",
      "crop": "cabai_rawit",
      "color_hex": "#DC2626",
      "market_trend": "naik",
      "demand_level": "tinggi",
      "suitability_score": 64,
      "risk_score": 58,
      "reasoning": "Permintaan tinggi, tetapi drainase zona ini terbatas.",
      "warning_pin": {
        "severity": "medium",
        "title": "Drainase",
        "message": "Genangan dapat meningkatkan risiko penyakit akar."
      },
      "alternatives": [
        {
          "crop": "jagung",
          "market_trend": "stabil",
          "demand_level": "sedang",
          "suitability_score": 81,
          "risk_score": 28,
          "reasoning": "Lebih sesuai dengan kondisi fisik zona."
        },
        {
          "crop": "tomat",
          "market_trend": "turun",
          "demand_level": "sedang",
          "suitability_score": 57,
          "risk_score": 63,
          "reasoning": "Tren harga melemah."
        }
      ]
    }
  ]
}
```

### Aturan state di frontend

1. **Menerapkan patch:** bila `base_revision` sama dengan `revision` aktif, ganti zona berdasarkan `zone_id`, ganti `summary` dan `assumptions`, lalu naikkan `revision` 1. Bila tidak sama, buang patch.
2. **Memilih alternatif:** dilakukan di frontend tanpa API. Tukar opsi terpilih dengan komoditas utama, sesuaikan `color_hex`, lalu naikkan `revision`. Zona `kosong` wajib punya 3 alternatif, sehingga setelah satu dipilih masih tersisa 2.
3. **Reset:** kembali ke hasil `analyze` terakhir yang disimpan di memori.
4. **Data master:** tidak ada endpoint yang menulis ke Supabase.

Backend memvalidasi `scene` dari client, tetapi data fisik zona dan skor selalu dibaca atau dihitung ulang di server.

## Skema data

Pydantic di backend menjadi acuan; tipe TypeScript mengikutinya. `color_hex` diisi backend dari `CROP_COLORS`.

```python
from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, model_validator

CropType = Literal["cabai_rawit", "padi", "jagung", "tomat", "kosong"]
PlantedCrop = Literal["cabai_rawit", "padi", "jagung", "tomat"]
ZoneId = Literal["Z-A", "Z-B", "Z-C", "Z-D"]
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
    assumptions: List[str]  # kondisi What-If yang sedang aktif
    zones: List[ZoneState] = Field(..., min_length=3, max_length=4)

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
    assumptions: List[str]  # daftar lengkap, menggantikan yang lama
    zones: List[ZoneState]  # hanya zona yang berubah, objek utuh

    @model_validator(mode="after")
    def unique_zones(self):
        if len({z.zone_id for z in self.zones}) != len(self.zones):
            raise ValueError("zone_id duplikat")
        return self


class AnalyzeRequest(Strict):
    pass


class WhatIfRequest(Strict):
    message: str = Field(..., min_length=3, max_length=500)
    selected_zone_id: Optional[ZoneId] = None
    scene: SceneState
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
| 401 | `UNAUTHENTICATED` | Token tidak ada atau kedaluwarsa | Arahkan ke login |
| 404 | `FARM_NOT_FOUND` | Farm tidak ada atau bukan milik user | Tampilkan pesan |
| 422 | `VALIDATION_ERROR` | Body tidak sesuai skema, atau `farm_id` beda dengan `scene.farm_id` | Tampilkan pesan |
| 422 | `OFF_TOPIC` | Ditolak guardrail sebelum LLM dipanggil | Tampilkan di chat |
| 429 | `RATE_LIMITED` | Terlalu banyak request | Coba lagi nanti |
| 502 | `AGENT_FAILED` | LLM atau tool gagal | Retry atau fallback |
| 502 | `INVALID_AGENT_OUTPUT` | Output tidak lolos validasi | Retry atau fallback |
| 504 | `AGENT_TIMEOUT` | Lewat 10 detik | Retry atau fallback |

Jika stream sudah terbuka, kegagalan dikirim sebagai event `error` dengan objek yang sama. Target normal tetap 5–8 detik (NFR-02); batas 10 detik adalah usulan.

## Cakupan kebutuhan fungsional

| FR | Cakupan API |
| --- | --- |
| FR-01 | Verifikasi token Clerk di semua endpoint terproteksi |
| FR-02 | `GET /farms`, `GET /farms/{farm_id}` |
| FR-03 | Field elevasi, kelembapan, drainase di detail lahan |
| FR-04, FR-05 | `POST /farms/{farm_id}/analyze` |
| FR-06 | Data `SceneState` di frontend |
| FR-07 | `POST /farms/{farm_id}/what-if` |
| FR-08 | Dibuat di frontend dari `SceneState` |

## Catatan implementasi

- Fallback demo di frontend berbentuk `SceneResponse` dan `ScenePatch`; sesuaikan `base_revision` saat diterapkan.
- Skor kesesuaian dan risiko dihitung kode Python; LLM hanya menulis narasi. Rumus belum ditentukan.
- Skema spesifikasi saat ini belum memiliki tabel cuaca. Usulan: `weather_scenarios` (`id`, `farm_id`, `period`, `rainfall_level`, `notes`).