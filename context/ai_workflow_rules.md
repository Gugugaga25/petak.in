# AI Workflow Rules

## Approach

Build **petak.in** incrementally using a spec-driven, contract-first workflow. The context files (`project-overview.md`, `architecture.md`, `code-standards.md`, `ui-context.md`, and `progress-tracker.md`) define what to build, how to build it, and the current state of progress. Always implement strictly against these specs and the Pydantic ↔ TypeScript `SceneResponse` / `ScenePatch` contract — do not infer, hallucinate, or invent behavior from scratch. Maintain the ***Decision Support*** philosophy throughout: never introduce Rupiah cost, profit, yield, planting schedule, or BEP predictions.

## Scoping Rules

- Work on one feature unit at a time, aligned with the active milestone (**M1–M5** toward the **January 6, 2027** deadline).
- Prefer small, verifiable increments over large speculative changes (e.g., verify Clerk `/sign-in` + Supabase seed first, then render the `10 × 10` terrain mesh with `Z-A`–`Z-D` zones before attaching `InstancedMesh` crops, SSE streaming, or PDF export).
- Do not combine unrelated system boundaries in a single implementation step (keep Next.js/R3F rendering, Clerk auth/middleware, Supabase migrations/seeds, `@react-pdf/renderer` templates, and FastAPI/LangGraph workflows cleanly separated).

## When to Split Work

Split an implementation step if it combines:

- **Auth (Clerk) & Database (Supabase) Changes with Feature UI/3D:** Do not mix `frontend/middleware.ts`, Clerk JWT verification, or `supabase/` schema migrations with R3F 3D scene components or LangGraph prompt edits in the same step.
- **Frontend 3D/UI & Backend Agent Changes:** First lock the JSON contract (`backend/schemas/scene.py` and `frontend/types/scene.ts`), then implement and verify each side independently.
- **Two Separate LangGraph Workflows or Unrelated Features:** Do not implement `analyze_graph.py` (`Analyze & Plan`), `what_if_graph.py` (`What-If` with L0/L1 cache & 3-layer guardrail), and **Decision Brief** PDF export (`@react-pdf/renderer`) in a single change.
- **Behavior Not Defined in Context Files:** Any unspec'd behavior (e.g., new crop types beyond the 5 MVP enums, extra spatial layers, guest login bypasses, or live external API integrations) must be clarified and recorded in the context files before coding.

If a change cannot be verified end to end quickly, the scope is too broad — split it.

## Handling Missing Requirements

- Do not invent product behavior not defined in the context files.
- If a requirement is ambiguous (e.g., exact L2 cache rollout timing, `seed.sql` reference period strings, or demo account count), resolve it in the relevant context file before implementing.
- If a requirement is missing, add it as an open question in `progress-tracker.md` before continuing.

## Protected Files

Do not modify the following unless explicitly instructed:

- `frontend/components/ui/*` — generated UI library components (`shadcn/ui`).
- `frontend/middleware.ts` — Clerk route protection middleware.
- `backend/schemas/scene.py` & `frontend/types/scene.ts` — the single-source-of-truth Pydantic/TypeScript contracts (modify only when updating both sides together with explicit approval).
- `supabase/migrations/*`, `supabase/seed.sql`, and `supabase/reset_seed.sql` — locked database schema and baseline demo data scripts.
- `frontend/lib/fallback/*` — locked 2–3 validated demo fallback JSON snapshots.
- Third-party library internals (`node_modules/`, Python site-packages, `@react-three/drei`, `three`, `langgraph`, `@react-pdf/renderer`).

## Keeping Docs in Sync

Update the relevant context file whenever implementation changes:

- **System architecture, auth, or boundaries** (e.g., Clerk JWT handling, SSE envelope, `analyze_graph.py` / `what_if_graph.py` nodes, `what_if_cache` L0/L1/L2 rules, or deterministic `scoring.py`) → update `architecture.md`
- **Storage model decisions** (e.g., Supabase table changes, RLS policies, or `dataset_version` bumps) → update `architecture.md`
- **Code conventions or standards** (e.g., Zustand `resetStore()` rules, on-demand WebGL snapshot capture, `guardrail.py` regex/entity checks, or env vars) → update `code-standards.md`
- **Visual tokens or layout adjustments** (e.g., resolving `<!-- ADJUST: ... -->` notes in the UI) → update `ui-context.md`
- **Feature scope or milestones** (e.g., FR-01–FR-08 / NFR-01–NFR-06 adjustments) → update `project-overview.md` and `progress-tracker.md`

## Before Moving to the Next Unit

1. The current unit works end to end within its defined scope (e.g., Clerk login protects routes with no guest bypass, 3D viewport renders smoothly at 30–60 FPS, or SSE stream returns valid Pydantic JSON within target latency).
2. No invariant defined in `architecture.md` was violated:
   - Strict `WHERE clerk_user_id` isolation is enforced on all Supabase queries and L0/L1/L2 *What-If* caches (no cross-user leakage, no mutation of master tables).
   - No financial prediction (Rupiah, modal, profit, yield, planting schedule, or BEP) leaks into prompts, schemas, UI, or **Decision Brief** PDF exports.
   - `suitability_score`, `risk_score`, and `warning_pin` severity thresholds are locked deterministically by `backend/tools/scoring.py`.
3. `progress-tracker.md` reflects the completed work, any new architecture decisions, and updated next steps.
4. `npm run build` passes on `frontend/` (and `backend/` passes Python import, type, and Pydantic schema checks without errors).