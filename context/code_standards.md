# Code Standards

## General

- Keep modules, components, LangGraph nodes, and Python tools small, focused, and single-purpose.
- Fix root causes at the source; do not layer temporary workarounds (e.g., do not patch malformed LLM JSON inside a 3D component or bypass Pydantic validation).
- Do not mix unrelated concerns in one file (keep R3F 3D rendering, Bento Grid UI panels, `@react-pdf/renderer` templates, Zustand state, Clerk auth helpers, and FastAPI/LangGraph orchestration strictly separated).
- Follow **Conventional Commits** (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`) for clear tracking across milestones M1–M5.
- Never introduce financial predictions (Rupiah costs, profits, yields, planting schedules, or BEP) in prompts, schemas, tools, UI copy, or PDF templates.

## TypeScript

- Strict mode (`"strict": true`) is required throughout `frontend/`.
- Use `.tsx` for all React components and `.ts` for utilities, stores, SSE clients, and type definitions (no plain `.jsx`).
- Avoid `any` — use explicit interfaces or narrowly scoped union types (e.g., `CropType`, `ZoneId`, `WarningSeverity`, `MarketTrend`, `DemandLevel`).
- Mirror backend Pydantic models (`backend/schemas/scene.py`) inside `frontend/types/scene.ts` (`SceneResponse`, `ScenePatch`, `ZoneState`, `WarningPin`) and define PDF export types in `frontend/types/brief.ts`.
- Validate unknown external API/SSE payloads at the boundary before committing them to Zustand.

## Next.js, Auth (Clerk) & React Three Fiber

- Default to Server Components inside `frontend/app/`. Add `'use client'` only where browser interactivity, Zustand state, WebGL rendering, or PDF generation requires it.
- Protect all workspace routes via `frontend/middleware.ts` (Clerk). Do not build guest/bypass login logic or public sign-up/forgot-password flows.
- Attach `Authorization: Bearer <clerk_jwt>` to every backend `fetch()` POST SSE request. Never use the browser's built-in `EventSource` (it does not support POST bodies or custom auth headers).
- Load the R3F `<Canvas>` and `@react-pdf/renderer` components dynamically (`next/dynamic` with `ssr: false`) to prevent server-side WebGL/PDF hydration errors.
- Subscribe to Zustand using atomic selectors (`useSceneStore((s) => s.selectedZoneId)`) so 3D state updates do not trigger unnecessary re-renders across UI panels.
- Call `resetStore()` automatically on Clerk logout or when `user.id` changes so L0 client *What-If* cache never leaks across accounts in the same browser.
- Use `THREE.InstancedMesh` for repeated low-poly crop assets, keep terrain polygon counts reasonable (`10 × 10` plane divided into `Z-A`–`Z-D`), minimize heavy shadows, and animate zone color changes via `useFrame` material lerping.
- **Do not** set `preserveDrawingBuffer: true` permanently on `<Canvas>`. Capture WebGL snapshots for **Decision Brief** PDFs on demand (`gl.render(scene, camera)` + `toDataURL('image/png')` / `toBlob`).
- Provide **Reset Kamera** and **Tampilan Atas (2D-like)** camera preset buttons in the 3D viewport HUD.

## Styling & PDF Export

- Use **Tailwind CSS** utility classes exclusively; avoid custom vanilla CSS files except global theme tokens and lightweight scrollbar utilities.
- Use CSS custom property tokens defined in `ui-context.md` — no hardcoded hex values in UI components (only exceptions: dynamic `color_hex` values from validated `SceneState` / `ScenePatch` payloads for 3D materials/zone legends, and the light-mode print tokens inside the `@react-pdf/renderer` PDF template).
- Keep `backdrop-blur` overlays light and limited to avoid FPS drops on standard laptops with integrated GPUs.
- Follow the **Bento Grid** layout proportions, spacing, and border radius scale defined in `ui-context.md`.
- Always display skeleton loaders during initial scene/data loading, step loaders during SSE agent streaming, the `"Skenario Validasi/Simulasi"` transparency badge, and the *Decision Support* disclaimer.
- Keep **Decision Brief** PDF exports (`frontend/components/brief/`) **A4 Portrait, 2 pages, light mode (`#FFFFFF` background, dark text)** for print/field readability.

## API Routes, SSE & LangGraph

- Use Python type hints and strict **Pydantic** models for every FastAPI request body and response payload; never return raw, unvalidated LLM strings to the client (NFR-03).
- Keep FastAPI route handlers (`POST /api/v1/analyze`, `POST /api/v1/what-if`, `GET /health`) thin — delegate orchestration to `backend/agent/` and computations to `backend/tools/`.
- Extract `clerk_user_id` strictly from the verified Clerk JWT `sub` claim (using cached JWKS). Never trust a `clerk_user_id` supplied in the request JSON body.
- Format all SSE responses consistently with `event: step`, `event: patch`, `event: final`, `event: rejected`, or `event: error`, and set headers `Cache-Control: no-cache`, `Connection: keep-alive`, and `X-Accel-Buffering: no`.
- Keep the two LangGraph workflows in separate files: `backend/agent/analyze_graph.py` and `backend/agent/what_if_graph.py`. Enforce a 12-second stream timeout (`asyncio.timeout(12.0)` in Python 3.11+) and max 1× retry on Pydantic validation failure.
- Compute `suitability_score` (0–100), `risk_score` (0–100), and `warning_pin` severity thresholds (`medium` `#F59E0B` at `45–69`, `high` `#EF4444` at `70–100`, plus hard overrides) deterministically in `backend/tools/scoring.py` — always overwrite numeric fields with Python results before emitting SSE `patch`/`final`.
- In `what_if_graph.py`, always check **L1 cache** before calling `input_guardrail` or any LLM node. Never cache `event: error`, timeout, or `event: rejected` responses.

## Data, Storage & Environment Variables

- Store seeded master data (`farms`, `zones`, `market_trends`, `agronomy_rules`) and isolated cache/scenario tables (`what_if_cache`, `saved_scenarios`) in **Supabase (PostgreSQL)**. Runtime agent workflows are strictly **read-only** against master tables.
- Every Supabase repository query on user-scoped tables must include an explicit `WHERE clerk_user_id = :auth_user_id` filter (even with RLS enabled, because `SUPABASE_SERVICE_ROLE_KEY` bypasses RLS).
- Store static low-poly 3D crop assets in `frontend/public/` and 2–3 locked demo **fallback JSON** snapshots in `frontend/lib/`. Never store binary PDF/3D blobs in PostgreSQL.
- Load all secrets strictly from environment variables — never commit keys or hardcode localhost URLs:
  - **Frontend:** `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_API_BASE_URL`
  - **Backend:** `GEMINI_API_KEY`, `CLERK_JWKS_URL` / `CLERK_ISSUER`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (or `DATABASE_URL`)

## File Organization

- `frontend/middleware.ts` — Clerk route protection middleware
- `frontend/app/(auth)/` — Clerk `<SignIn />` page (dark-themed, no guest button)
- `frontend/app/` — Next.js App Router pages, root layout, global tokens, and Bento Grid workspace shell
- `frontend/components/scene/` — R3F 3D viewport, `10 × 10` terrain mesh (`Z-A`–`Z-D`), spatial overlay layers, `InstancedMesh` crops, camera presets, on-demand snapshot helper, and `<Html>` warning pins
- `frontend/components/panels/` — Right-side control & context panels (*Analyze & Plan*, SSE reasoning log, *Kenapa Zona Ini?* inspector, *What-If* chat with *Quick Prompts*)
- `frontend/components/brief/` — `@react-pdf/renderer` **Decision Brief** A4 Portrait 2-page PDF template and preview modal
- `frontend/components/ui/` — Protected generated UI primitives (`shadcn/ui`)
- `frontend/types/` — Shared TypeScript interfaces (`scene.ts`, `brief.ts`)
- `frontend/store/` — Zustand stores (active `SceneState`, L0 user-scoped cache, `resetStore()`)
- `frontend/lib/` — SSE `fetch()` POST reader, Clerk token helper, and locked **fallback JSON** demo snapshots
- `backend/api/` — FastAPI routers, Clerk JWT verification dependency, and SSE stream formatter
- `backend/agent/` — Separate bounded LangGraph workflows (`analyze_graph.py`, `what_if_graph.py`)
- `backend/tools/` — Supabase read-only fetchers, deterministic `scoring.py`, 3-layer `guardrail.py`, and `what_if_cache.py`
- `backend/schemas/` — Single-source-of-truth Pydantic models (`scene.py`)
- `supabase/` — Schema migrations, RLS policies, `seed.sql`, and `reset_seed.sql`