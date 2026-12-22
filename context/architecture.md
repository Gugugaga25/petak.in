# Architecture Context

## Stack

| Layer | Technology | Role |
| --- | --- | --- |
| Framework | Next.js (App Router) + TypeScript (`.tsx`) | Web application shell, Clerk route middleware, Bento Grid layout, and SSE `fetch` client |
| Auth | Clerk | Real user authentication (`login`/`logout`), session management, and JWT verification (`sub` claim) for both Next.js and FastAPI |
| UI & Styling | Tailwind CSS + `shadcn/ui` + Lucide React | Dark-only Bento Grid interface, skeleton loaders, step loaders, and stroke-based iconography |
| Client State | Zustand | Atomic client state for active `SceneState`, selected `zone_id`, spatial layer toggles, L0 *What-If* cache, and SSE reasoning logs |
| 3D Rendering | Three.js / React Three Fiber (R3F) + `@react-three/drei` | Client-side WebGL terrain mesh (`Z-A`–`Z-D`), spatial overlay layers, `InstancedMesh` crops, camera presets (*Reset* / *2D-like*), and `<Html>` warning pins |
| PDF Export | `@react-pdf/renderer` *(fallback: `react-to-print`)* | Client-side generation of A4 Portrait 2-page light-mode **Decision Brief** PDF with on-demand WebGL snapshot |
| Backend API | FastAPI (Python) | Authenticated REST endpoints, Clerk JWT validation, and SSE streaming (`StreamingResponse`, `text/event-stream`) |
| Agentic AI | LangGraph / LangChain + Google Gemini API | Two bounded workflow graphs (`analyze_graph.py` & `what_if_graph.py`), parallel data fetching, 3-layer input guardrail, and structured JSON output |
| Validation | Pydantic (Backend) + TypeScript Interfaces (Frontend) | Single-source-of-truth contract enforcing `SceneResponse`, `ScenePatch`, `ZoneState`, and `WarningPin` |
| Database | Supabase (PostgreSQL) | Seeded master data (`farms`, `zones`, `market_trends`, `agronomy_rules`), optional `saved_scenarios`, and isolated `what_if_cache` (L1/L2) |
| Deployment | Vercel (Frontend) + Railway / Render / HF Spaces via Docker (Backend) | Production hosting for web app and containerized FastAPI agent service |

## System Boundaries

- `frontend/middleware.ts` — Clerk authentication middleware protecting workspace routes and redirecting unauthenticated visitors to `/sign-in`
- `frontend/app/(auth)/` — Clerk `<SignIn />` page styled to the dark theme (no public sign-up, no guest bypass button)
- `frontend/app/` — Next.js App Router workspace shell, top bar, and Bento Grid layout
- `frontend/components/scene/` — R3F 3D viewport (`10 × 10` terrain divided into `Z-A`–`Z-D`), spatial layer shaders/colors, `InstancedMesh` crops, camera preset controls (*Reset Kamera* / *Top-Down 2D-like*), on-demand WebGL snapshot capture, and `<Html>` warning pins
- `frontend/components/panels/` — Right-side context & control panels (*Analyze & Plan*, SSE reasoning log, *Kenapa Zona Ini?* inspector, *What-If* chat with *Quick Prompts* & regenerate control)
- `frontend/components/brief/` — `@react-pdf/renderer` **Decision Brief** A4 Portrait 2-page PDF document and preview modal
- `frontend/components/ui/` — Protected generated UI primitives (`shadcn/ui`)
- `frontend/types/` — Shared TypeScript interfaces mirroring backend Pydantic models (`scene.ts`, `brief.ts`)
- `frontend/store/` — Zustand store managing active `SceneState`, `selectedZoneId`, `activeLayer`, `whatIfHistory`, L0 client cache (keyed by `clerk_user_id`), and `resetStore()` on logout/user switch
- `frontend/lib/` — SSE `fetch()` POST stream reader, Clerk token helper, and 2–3 locked **fallback JSON** simulation snapshots for demo resilience
- `backend/api/` — Thin FastAPI routers (`POST /api/v1/analyze`, `POST /api/v1/what-if`, `GET /health`), Clerk JWKS/JWT verification dependency, and SSE event formatter (`step`, `patch`, `final`, `rejected`, `error`)
- `backend/agent/analyze_graph.py` — Bounded LangGraph workflow for initial *Analyze & Plan* synthesis
- `backend/agent/what_if_graph.py` — Bounded LangGraph workflow for *What-If* simulation (L1 cache lookup → 3-layer `input_guardrail` → intent parsing → L2 optional cache lookup → deterministic delta scoring → synthesis → Pydantic validation & cache upsert)
- `backend/tools/` — Isolated Python modules: Supabase read-only data fetchers (`get_market_trends`, `get_agronomy_rules`), deterministic `scoring.py` (`suitability_score`, `risk_score`, `warning_pin` severity rules), `guardrail.py`, and `what_if_cache.py` (SHA-256 key builder)
- `backend/schemas/` — Single-source-of-truth Pydantic schemas (`scene.py`) for `SceneResponse`, `ScenePatch`, `ZoneState`, and `WarningPin`
- `supabase/` — PostgreSQL schema migrations, Row-Level Security (RLS) policies, realistic baseline `seed.sql`, and quick `reset_seed.sql` script for demo restoration

## Storage Model

- **Supabase (PostgreSQL) — Master Tables (Read-Only at Runtime):**
  - `farms`: `id`, `clerk_user_id`, `name`, `location`, `heightmap_url`, `created_at`
  - `zones`: `id`, `farm_id`, `zone_code` (`Z-A`–`Z-D`), `elevation_avg`, `moisture_level`, `drainage_score`, `coordinates_json`
  - `market_trends`: `id`, `commodity`, `price_trend` (`naik`/`stabil`/`turun`), `demand_level` (`rendah`/`sedang`/`tinggi`), `reference_period`, `notes`
  - `agronomy_rules`: `id`, `commodity`, `ideal_elevation_min`, `ideal_elevation_max`, `ideal_moisture`, `drought_tolerance`
- **Supabase (PostgreSQL) — Isolated User/Cache Tables:**
  - `what_if_cache`: Stores Pydantic-validated `ScenePatch` payloads keyed by SHA-256 `cache_key` (`clerk_user_id`, `farm_id`, `dataset_version`, `base_state_hash`, normalized prompt or `quick_prompt_id`) for L1 exact hits (0 LLM tokens) and optional L2 intent-signature hits
  - `saved_scenarios` *(optional)*: Stores named snapshots separately from master `farms`/`zones` tables
- **Client Ephemeral State (Zustand):** Active `SceneState`, L0 in-memory *What-If* cache (strictly wiped on logout or `clerk_user_id` change), layer toggles, `whatIfHistory`, and SSE logs
- **Client-Side Assets & Exports:** Low-poly 3D crop assets in `frontend/public/` and on-demand **Decision Brief** PDFs generated in browser memory via `@react-pdf/renderer` (never stored as server blobs)

## Auth and Access Model

- **Real Authentication (Clerk):** Every user signs in via Clerk (`/sign-in`). There is no guest mode or bypass button. Secondary auth flows (public registration, forgot password, social OAuth, complex RBAC) are out of scope for MVP; seeded demo account credentials are provided in submission docs.
- **API Authorization:** Frontend attaches `Authorization: Bearer <clerk_jwt>` on every `fetch()` POST SSE request. FastAPI verifies the JWT signature via cached Clerk JWKS and extracts `clerk_user_id` strictly from the verified `sub` claim—never trusting user IDs from the request body.
- **Strict Tenant & Cache Isolation:**
  - Every farm lookup verifies `farms.clerk_user_id == auth_user_id` (`403`/`404` on mismatch).
  - RLS is enabled on user-scoped Supabase tables, and every backend repository query enforces an explicit `WHERE clerk_user_id = :auth_user_id` filter (mandatory because `SUPABASE_SERVICE_ROLE_KEY` bypasses RLS).
  - LangGraph executions are stateless across users; no global cross-user conversation history exists in server memory.

## Invariants

1. **Strict Schema Contract (NFR-03):** Every `SceneResponse` and `ScenePatch` emitted to the frontend must pass strict Pydantic validation matching `frontend/types/scene.ts` (*zero rendering crash*).
2. **No Financial Prediction (Deterministic Scoring Only):** The system never computes or guesses Rupiah costs, profits, yields, planting schedules, or BEP. `suitability_score` (0–100), `risk_score` (0–100), and `warning_pin` severity thresholds (`medium` `#F59E0B` at `45–69`, `high` `#EF4444` at `70–100`, plus hard overrides) are computed deterministically in `backend/tools/scoring.py` and re-locked after LLM output.
3. **Strict Per-User Cache & Master Data Isolation (NFR-06):** *What-If* cache entries (`L0`/`L1`/`L2`) never leak across different `clerk_user_id` values or different `base_state_hash` states, and runtime agent workflows never mutate master tables (`farms`, `zones`, `market_trends`, `agronomy_rules`).
4. **Unidirectional 3D Data Flow:** The R3F viewport is a pure visual projection of Zustand's validated `SceneState`. UI controls and chat prompts never mutate Three.js meshes directly.
5. **Bounded Agent Latency & SSE Streaming (NFR-02):** Agent orchestration uses fixed LangGraph workflows (`analyze_graph.py` and `what_if_graph.py`) streamed via **SSE (`fetch` POST + `ReadableStream`)** with a 12-second timeout, 1× retry on schema failure, and explicit fallback JSON snapshots on error.
6. **Three-Layer Input Guardrail:** In `what_if_graph.py`, uncached prompts pass deterministic length/injection/financial regex checks (Layer 1), MVP entity validation (Layer 2), and quick topic classification when ambiguous (Layer 3) before calling the synthesis LLM.
7. **Single-Draw-Call Crop Rendering & Data Transparency (NFR-01):** Repeated low-poly crops must use `THREE.InstancedMesh` (30–60 FPS on standard desktops), and UI/PDF surfaces must display the `"Skenario Validasi/Simulasi"` label and *Decision Support* disclaimer.