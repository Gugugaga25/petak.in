# Progress Tracker

Update this file after every meaningful implementation
change.

## Current Phase

- **In Progress — M1: Setup, Auth & Core 3D Scene (Dec 20–22, 2026)**
- Overall Deadline: Before **January 6, 2027** (M5 buffer: Jan 1–5, 2027).

## Current Goal

- Complete the remaining context file updates (`ui-context.md` and `ai-workflow-rules.md`), finish M1 scaffolding (Next.js + Clerk + Supabase + R3F), lock the `SceneResponse` / `ScenePatch` contract, and render the `10 × 10` 3D terrain mesh divided into 4 clickable zones (`Z-A`–`Z-D`).

## Completed

- Analyzed core concept, risks, and mitigation strategies across `tech-league.md`, `tech-league-haitsam.md`, and `PRD_HAITSAM.md` (v2.0).
- Locked product identity as **petak.in** with a ***Decision Support*** philosophy (no Rupiah cost, profit, yield, planting schedule, or BEP predictions).
- Locked final technical architecture decisions:
  - Real authentication via **Clerk** (`login`/`logout`/middleware, no guest bypass) + JWT verification in FastAPI.
  - **Supabase (PostgreSQL)** with seeded master data, RLS, explicit `WHERE clerk_user_id` filtering, and `reset_seed.sql`.
  - **SSE (`fetch` POST + `ReadableStream`)** with **two separate LangGraph workflows** (`analyze_graph.py` & `what_if_graph.py`).
  - **Per-user isolated *What-If* cache** (L0 Zustand + L1 Supabase exact normalized, optional L2 intent signature) to save LLM tokens without cross-user leakage.
  - **3-layer `Guardrail Input`**, **5 `Quick Prompts`**, deterministic Python scoring (`scoring.py`), and `warning_pin` thresholds (`medium` `#F59E0B` at `45–69`, `high` `#EF4444` at `70–100`).
  - **`10 × 10` terrain zone split (`Z-A`–`Z-D`)** with camera presets (*Reset Kamera* / *Top-Down 2D-like*).
  - **Decision Brief PDF export** via **`@react-pdf/renderer`** (A4 Portrait, 2 pages, light mode, on-demand WebGL snapshot, fallback: `react-to-print`).
- Updated `project-overview.md` to v2.0 (**petak.in**).
- Updated `architecture.md` to v2.0 (**petak.in**).
- Updated `code-standards.md` to v2.0 (**petak.in**).

## In Progress

- Updating the remaining context files (`ui-context.md` and `ai-workflow-rules.md`).

## Next Up

1. Update `ui-context.md` (dark-only Bento Grid tokens, `/sign-in` Clerk styling, Top Bar `petak.in` + simulation badge + `<UserButton />`, camera preset buttons, *Quick Prompts*, *Kenapa Zona Ini?* non-financial metrics, and *Decision Brief* PDF modal).
2. Update `ai-workflow-rules.md` (include Clerk/Supabase boundaries, protected `middleware.ts` & seed/fallback files, FR-01–FR-08 & NFR-06 checks).
3. Scaffold monorepo directories (`frontend/`, `backend/`, `supabase/`).
4. Set up **Clerk** (`/sign-in`, `middleware.ts`) and **Supabase** schema migrations, RLS policies, `seed.sql`, and `reset_seed.sql`.
5. Lock the single-source-of-truth contract in `backend/schemas/scene.py` and `frontend/types/scene.ts` (plus `frontend/types/brief.ts`).
6. Build M1 3D viewport: `10 × 10` terrain mesh with 4 clickable zones (`Z-A`–`Z-D`), spatial layers, and camera presets (*Reset Kamera* / *Top-Down 2D-like*).

## Open Questions

- **L2 Intent Cache Priority:** Implement optional L2 intent-signature caching inside M3 if time permits after L0 + L1 exact caching is verified, or defer L2 to post-MVP?
- **Exact Seeded Commodities & Reference Period:** Confirm the exact historical reference period string and market trend notes stored in `supabase/seed.sql` for the demo farm.
- **Demo Account Provisioning:** Confirm whether 1 or 2 seeded Clerk demo accounts will be prepared for testing cross-user cache isolation (`ISO-01`–`ISO-04`).

## Architecture Decisions

- **Real Login (Clerk) Without Guest Button:** Protect private farm data and planning history using real Clerk auth (`login`/`logout`/middleware); judges use seeded demo credentials listed in submission docs.
- **Supabase (PostgreSQL) Seeded + Isolated Master Data:** Replace local-only JSON with Supabase for `farms`, `zones`, `market_trends`, `agronomy_rules`, and isolated `what_if_cache` / `saved_scenarios`. Include `reset_seed.sql` and 2–3 frontend fallback JSON snapshots for demo resilience.
- **Decision Support (No Financial Prediction):** Remove Rupiah modal, profit, yield, planting schedule, and BEP calculations. Focus strictly on `market_trend`, `demand_level`, `suitability_score` (0–100), `risk_score` (0–100), and `warning_pin` severity.
- **SSE Over WebSocket + 2 LangGraph Files:** Use `fetch()` POST + `ReadableStream` SSE (so `Authorization: Bearer <clerk_jwt>` and JSON bodies work cleanly) driving `analyze_graph.py` and `what_if_graph.py` with a 12-second timeout.
- **Strict Per-User *What-If* Caching (L0/L1):** Key cache entries by `clerk_user_id` (from verified JWT `sub`), `farm_id`, `dataset_version`, `base_state_hash`, and normalized prompt / `quick_prompt_id`. Check L1 before `input_guardrail` to guarantee 0 tokens on repeat prompts without cross-user leakage.
- **Client-Side PDF Decision Brief (`@react-pdf/renderer`):** Export A4 Portrait 2-page light-mode PDFs with on-demand WebGL snapshots (`preserveDrawingBuffer: false`) for print and field coordination (`react-to-print` kept as emergency fallback).

## Session Notes

- **Date:** December 22, 2026 (12:15 WIB) — Final day of the M1 window (Dec 20–22, 2026).
- **Progress:** 4 of 6 context files are now updated to **petak.in** v2.0 (`project-overview.md`, `architecture.md`, `code-standards.md`, `progress-tracker.md`).
- **Next Action:** Update `ui-context.md` and `ai-workflow-rules.md`, then move directly into M1 repository setup (Clerk, Supabase, and core 3D terrain mesh).