# SWIFT.md — Peta Struktur Repositori `petak.in`

> **Proyek:** petak.in (*Spatial Decision Intelligence* — 3D Volumetric Low-Poly Terrain Diorama & Agentic AI Orchestrator / **PANDU**)  
> **Tanggal Pembaruan:** 1 Januari 2027  
> **Status Terkini:** Implementasi **Frontend (`frontend/`)** sudah sangat matang mencakup Landing Page (`/`), Auth UI (`/sign-in`, `/sign-up`), Stage 1 Setup & Multi-Lahan (`/dashboard` — Leaflet 4 titik sinkron koordinat + 9 layout zona), Stage 2 Ruang Kerja 3D Bervolume (`/dashboard/[farmId]` — R3F + Analisis Zona + Chat Slide **PANDU**), serta Ekspor *Decision Brief* PDF & Markdown. Folder `backend/`, `supabase/`, `scripts/`, integrasi Clerk (`middleware.ts`), dan aset 3D `.glb` (`frontend/public/models/`) masih `[PLANNED]`.

---

## 1. Visual Tree Struktur Aktual

Label status:
- `[EXIST]` — sudah ada di disk saat ini.
- `[PLANNED]` — tercantum di spesifikasi `context/*.md`, belum dibuat di disk.

```text
petak.in/                                    [EXIST] Root repositori monorepo
├── .gitignore                               [EXIST] Aturan ignore terpusat (frontend, backend, Python, .env*)
├── README.md                                [EXIST] Dokumentasi ringkas repositori
├── SWIFT.md                                 [EXIST] Dokumentasi peta struktur repositori (file ini)
│
├── context/                                 [EXIST] 6 file spesifikasi & acuan tunggal (single source of truth)
│   ├── project_overview.md                  [EXIST] Ringkasan produk, persona, tujuan, alur pengguna, & ruang lingkup MVP (v3.1)
│   ├── architecture.md                      [EXIST] Stack, batas sistem, model PostGIS, auth, invarian, & kontrak REST/SSE v1.2
│   ├── code_standards.md                    [EXIST] Konvensi TypeScript, Next.js, R3F, FastAPI Zero-GDAL, LangGraph, Git, & env vars
│   ├── ai_workflow_rules.md                 [EXIST] Alur kerja spec-driven, GitHub Flow, aturan commit agent, & daftar Protected Files
│   ├── ui_context.md                        [EXIST] Token tema Light Mode aktual, tipografi Plus Jakarta Sans + Geist Mono, & tata letak
│   └── progress_tracker.md                  [EXIST] Status fase, roadmap Fase 1–4, decision log, & open questions (1 Jan 2027)
│
├── frontend/                                [EXIST] Aplikasi web Next.js 16.5 + React 19 + TypeScript + Tailwind v4
│   ├── app/                                 [EXIST] Next.js App Router
│   │   ├── globals.css                      [EXIST] Token CSS tema Light Mode hijau-krem, animasi, & .panel-scroll
│   │   ├── icon.svg                         [EXIST] Ikon aplikasi
│   │   ├── layout.tsx                       [EXIST] Root layout (Plus Jakarta Sans, Geist Mono, SmoothScrollProvider)
│   │   ├── page.tsx                         [EXIST] Landing page produk (Lenis smooth scroll, hero, fitur, preview lahan)
│   │   ├── (auth)/                          [EXIST] Rute autentikasi
│   │   │   ├── sign-in/page.tsx             [EXIST] Halaman masuk (AuthSplitLayout mode login; target integrasi Clerk)
│   │   │   └── sign-up/page.tsx             [EXIST] Halaman daftar UI-only mockup (AuthSplitLayout mode register)
│   │   └── dashboard/                       [EXIST] Ruang kerja multi-lahan & 3D
│   │       ├── page.tsx                     [EXIST] Stage 1: daftar multi-lahan (maks. 5) + setup peta Leaflet & poligon 4 titik
│   │       └── [farmId]/page.tsx            [EXIST] Stage 2: ruang kerja 3D bervolume, Analisis Zona, PANDU, & Decision Brief
│   ├── components/                          [EXIST] Komponen UI & visualisasi terpisah berdasarkan tanggung jawab
│   │   ├── InteractiveLandPreview.tsx       [EXIST] Pratinjau lahan interaktif pada landing page (catatan: Z-D masih Kedelai)
│   │   ├── PetakLogo.tsx                    [EXIST] Komponen logo petak.in
│   │   ├── SmoothScrollProvider.tsx         [EXIST] Provider smooth scroll (Lenis)
│   │   ├── auth/                            [EXIST] Komponen autentikasi
│   │   │   └── AuthSplitLayout.tsx          [EXIST] Split layout login/register (saat ini cookie lokal petakin_session)
│   │   ├── brief/                           [EXIST] Ekspor Decision Brief PDF & Markdown
│   │   │   ├── DecisionBriefDocument.tsx    [EXIST] Template PDF A4 Portrait 2 halaman light mode (@react-pdf/renderer)
│   │   │   └── DecisionBriefModal.tsx       [EXIST] Modal pratinjau metrik, snapshot 3D, & unduh PDF / Markdown (.md)
│   │   ├── dashboard/                       [EXIST] Orkestrator halaman Stage 1 & Stage 2
│   │   │   ├── FarmSetupStage1.tsx          [EXIST] Setup lahan: kuota 5 lahan, geocoding, 4 input koordinat 2 arah, 9 layout zona
│   │   │   └── FarmWorkspaceStage2.tsx      [EXIST] Ruang kerja 3D: 4 layer spasial, kontrol glassmorphic, Analyze, & slide PANDU
│   │   ├── icons/                           [EXIST] Ilustrasi ikon kustom
│   │   │   └── CropBadgeIcon.tsx            [EXIST] Ikon SVG 4 komoditas resmi (Padi, Cabai Rawit, Jagung, Tomat) + Kosong
│   │   ├── map/                             [EXIST] Peta 2D Leaflet (client-only, ssr: false)
│   │   │   └── FarmPolygonMap.tsx           [EXIST] Basemap Satelit/OSM, 4 vertex geser, validasi isConvexQuad, & badge zona
│   │   ├── panels/                          [EXIST] Panel inspeksi zona & simulasi What-If
│   │   │   ├── ZoneInspectorPanel.tsx       [EXIST] Panel "Analisis Zona": gauge kesesuaian/risiko, profil tanah, tukar alternatif
│   │   │   └── WhatIfSimulatorPanel.tsx     [EXIST] Panel chat PANDU: Quick Prompts dinamis, badge cache L0/L1, guardrail, alternatif
│   │   ├── scene/                           [EXIST] Visualisasi 3D React Three Fiber (R3F)
│   │   │   ├── TerrainDiorama3D.tsx         [EXIST] Mesh terrain low-poly bervolume, 4 strata tanah, kamera preset, snapshot WebGL
│   │   │   └── CropInstances.tsx            [EXIST] InstancedMesh tanaman prosedural low-poly + CROP_GLB_SLOTS untuk /models/*.glb
│   │   └── ui/                              [PLANNED] Komponen primitif shadcn/ui jika diinisialisasi (Protected)
│   ├── types/                               [EXIST] Kontrak tipe TypeScript sisi klien
│   │   ├── scene.ts                         [EXIST] Kontrak SceneState, ScenePatch, FarmRecord, 9 GridLayout, CROP_COLORS (Protected)
│   │   └── brief.ts                         [EXIST] Tipe payload, kalkulasi metrik, & generator Markdown Decision Brief
│   ├── store/                               [EXIST] Manajemen state klien (Zustand 5)
│   │   └── useFarmStore.ts                  [EXIST] Store farms, activeSceneByFarm, cache L0 whatIfCacheL0, swap, & resetStore()
│   ├── lib/                                 [EXIST] Klien API, utilitas geometri, & fallback demo
│   │   ├── api/                             [EXIST] Klien HTTP/SSE + simulasi deterministik lokal
│   │   │   ├── farms.ts                     [EXIST] CRUD farms API, geocoding Nominatim/Photon, Open-Meteo, & profil tanah lokal
│   │   │   └── agent.ts                     [EXIST] Klien SSE fetch() POST (analyze & what-if), guardrail klien, & skoring lokal
│   │   ├── geo/                             [EXIST] Utilitas geometri spasial 2D & 3D
│   │   │   ├── polygon.ts                   [EXIST] Kalkulasi luas Ha, isConvexQuad, & subdivisi 9 GridLayout
│   │   │   └── terrain3d.ts                 [EXIST] Transformasi geoQuadToWorldQuad (Y-up), builder 4 strata dinding & bottom cap
│   │   └── fallback/                        [EXIST] Snapshot fallback JSON tervalidasi (Protected)
│   │       └── demoFallbacks.ts             [EXIST] 3 snapshot fallback (FALLBACK_ANALYZE_SCENE, SWAP_JAGUNG, KEMARAU)
│   ├── public/                              [EXIST] Aset statis gambar & SVG (1.png, 2.png, padi.jpg, terrain-isometric.png, logo)
│   │   └── models/                          [PLANNED] Aset .glb low-poly (padi.glb, cabai_rawit.glb, jagung.glb, tomat.glb)
│   ├── middleware.ts                        [PLANNED] Clerk auth middleware (Protected; / dan /sign-up tetap publik)
│   ├── components.json                      [PLANNED] Konfigurasi shadcn/ui (opsional, belum diinisialisasi)
│   ├── AGENTS.md                            [EXIST] Aturan agent auto-generated Next.js 16
│   ├── README.md                            [EXIST] README frontend
│   ├── eslint.config.mjs                    [EXIST] Konfigurasi ESLint 10 + eslint-config-next
│   ├── next.config.ts                       [EXIST] Konfigurasi Next.js 16 (Turbopack, cacheComponents, partialPrefetching)
│   ├── package.json                         [EXIST] Manifest dependensi & skrip npm frontend
│   ├── package-lock.json                    [EXIST] Lockfile npm frontend
│   └── tsconfig.json                        [EXIST] Konfigurasi TypeScript strict dengan alias @/* -> ./*
│
├── backend/                                 [EXIST] Layanan API FastAPI + LangGraph (saat ini masih kosong)
│   ├── api/                                 [PLANNED] Router FastAPI tipis, verifikasi JWT Clerk JWKS, proxy Open-Meteo, & SSE formatter
│   ├── agent/                               [PLANNED] Graf LangGraph: analyze_graph.py & what_if_graph.py
│   ├── tools/                               [PLANNED] Query Supabase PostGIS, scoring.py, guardrail.py, & what_if_cache.py
│   ├── schemas/                             [PLANNED] Kontrak tunggal Pydantic: scene.py (Protected)
│   ├── Dockerfile                           [PLANNED] Container produksi Python Zero-GDAL
│   └── requirements.txt                     [PLANNED] Dependensi Python produksi (tanpa GDAL/Rasterio/GeoPandas)
│
├── supabase/                                [PLANNED] Skema database PostgreSQL + PostGIS vektor
│   ├── migrations/                          [PLANNED] Migrasi SQL PostGIS, RLS, composite FK, & indeks GiST (Protected)
│   ├── seed.sql                             [PLANNED] 1 lahan demo seeded + soil_reference_grid + master tables (Protected)
│   └── reset_seed.sql                       [PLANNED] Skrip reset data demo sebelum presentasi (Protected)
│
└── scripts/                                 [PLANNED] Utilitas offline developer (tidak masuk Docker produksi)
    └── preprocess_demnas.py                 [PLANNED] Skrip lokal Rasterio untuk memotong sampel GeoTIFF DEMNAS
```

> Catatan: Direktori artefak/build seperti `.git/`, `frontend/node_modules/`, `frontend/.next/`, `frontend/next-env.d.ts`, `frontend/tsconfig.tsbuildinfo`, `backend/.venv/`, dan `backend/__pycache__/` diabaikan oleh `.gitignore` di root.

---

## 2. Tabel Peta Peran & Batas Sistem

| Path | Layer / Peran | Teknologi Utama | Status & Catatan Kepemilikan |
| --- | --- | --- | --- |
| `frontend/app/` & `frontend/middleware.ts` | Shell aplikasi, landing, auth UI, Stage 1/2 routing, & proteksi sesi | Next.js 16.5 (App Router), React 19, TypeScript, Lenis, *(Clerk `[PLANNED]`)* | `app/` `[EXIST]`; `middleware.ts` `[PLANNED]` (*Protected*) |
| `frontend/components/dashboard/` & `auth/` | Orkestrator Stage 1 (`FarmSetupStage1`), Stage 2 (`FarmWorkspaceStage2`), & `AuthSplitLayout` | React 19, Tailwind CSS v4, Lucide React | `[EXIST]` — Tim Frontend |
| `frontend/components/map/` | Peta 2D Leaflet poligon 4 titik & basemap Satelit/OSM | `leaflet` 1.9, `react-leaflet` v5 (`ssr: false`) | `[EXIST]` — Tim Frontend (client-only) |
| `frontend/components/scene/` & `lib/geo/` | 3D *Low-Poly Volumetric Diorama*, 4 strata tanah, & `InstancedMesh` | Three.js 0.188, R3F v9, `@react-three/drei` v10 | `[EXIST]` — Tim Frontend; aset `.glb` (`public/models/`) `[PLANNED]` dari Tim 3D Designer |
| `frontend/components/panels/` & `icons/` | Panel *Analisis Zona*, chat slide **PANDU**, & ilustrasi komoditas SVG | Tailwind CSS v4, Lucide React, SVG kustom | `[EXIST]` — Tim Frontend |
| `frontend/components/brief/` | Ekspor *Decision Brief* PDF (A4 Portrait, 2 halaman) & Markdown (`.md`) | `@react-pdf/renderer` v4 | `[EXIST]` — Tim Frontend; palet *light mode* terkunci, tanpa blok tanda tangan |
| `frontend/store/` & `frontend/lib/` | State klien (`useFarmStore`), cache L0, klien REST/SSE `fetch()`, & fallback demo | Zustand 5, Fetch `ReadableStream`, fallback TS/JSON | `[EXIST]` — Tim Frontend; `lib/fallback/*` termasuk *Protected File* |
| `frontend/types/` | Kontrak tipe data sisi klien (`scene.ts`, `brief.ts`) | TypeScript (`strict: true`) | `[EXIST]` — Sinkron ketat dengan `backend/schemas/scene.py` (*Protected*) |
| `backend/api/` | Endpoint REST terproteksi, verifikasi JWT Clerk, proxy Open-Meteo, & SSE stream | FastAPI, `httpx`, Clerk JWKS | `[PLANNED]` — Tim Backend |
| `backend/agent/` | Orkestrasi AI (`analyze_graph.py`, `what_if_graph.py`) | LangGraph, LangChain, Google Gemini API | `[PLANNED]` — Tim AI / Backend (*stateless* antar-user & antar-lahan) |
| `backend/tools/` | Skoring deterministik, guardrail 3 lapis, cache L1/L2, & query PostGIS | Python, Supabase/PostGIS client | `[PLANNED]` — Tim Backend (`scoring.py` sumber tunggal skor numerik) |
| `backend/schemas/` | Kontrak tunggal payload API & SSE (`scene.py`) | Pydantic (`extra="forbid"`) | `[PLANNED]` — Tim Backend (*Protected File*) |
| `supabase/` | Skema tabel PostGIS vektor, RLS, composite FK, & seed | PostgreSQL + PostGIS (Supabase) | `[PLANNED]` — Tim Backend / Data (*Protected Files*) |
| `scripts/` | Pra-pemrosesan raster DEMNAS secara *offline* | Python, Rasterio (lokal saja) | `[PLANNED]` — Developer lokal (**dilarang** masuk Docker produksi) |
| `context/` | Spesifikasi produk, arsitektur, standar kode, Git workflow, UI, & progres | Markdown (6 file acuan) | `[EXIST]` — Seluruh tim; wajib disinkronkan saat spesifikasi berubah |

---

## 3. Daftar Protected Files

Sesuai [context/ai_workflow_rules.md](context/ai_workflow_rules.md), file/direktori berikut **tidak boleh diubah tanpa instruksi eksplisit**:

1. `frontend/types/scene.ts` `[EXIST]` & `backend/schemas/scene.py` `[PLANNED]` — kontrak tunggal TypeScript ↔ Pydantic (hanya boleh diubah bersamaan atas persetujuan eksplisit).
2. `frontend/lib/fallback/demoFallbacks.ts` (`frontend/lib/fallback/*`) `[EXIST]` — 3 snapshot fallback JSON tervalidasi untuk ketahanan demo.
3. `frontend/middleware.ts` `[PLANNED]` — middleware proteksi rute Clerk (rute `/` & `/sign-up` tetap publik).
4. `frontend/components/ui/*` `[PLANNED]` — komponen primitif hasil generate `shadcn/ui` (jika diinisialisasi).
5. `supabase/migrations/*`, `supabase/seed.sql`, & `supabase/reset_seed.sql` `[PLANNED]` — skema PostGIS, composite FK, indeks GiST, dan data dasar demo.
6. Artefak internal dependensi pihak ketiga (`frontend/node_modules/`, Python `site-packages`, dll.).

---

## 4. Panduan Working Directory, Env, Git, & Deployment

### Working Directory Perintah Lokal
- **Frontend (`frontend/`):** Jalankan seluruh perintah Node/Next.js dari dalam folder `frontend/`:
  ```powershell
  cd frontend
  npm run dev     # server development
  npm run build   # production build & typecheck
  npm run lint    # ESLint
  ```
- **Backend (`backend/`):** Jalankan seluruh perintah Python/FastAPI dari dalam folder `backend/` setelah kode backend tersedia:
  ```powershell
  cd backend
  python -m venv .venv
  .\.venv\Scripts\Activate.ps1
  pip install -r requirements.txt
  uvicorn api.main:app --reload
  ```

### Pemisahan File Environment (`.env*` tidak di-commit ke Git)
- **Frontend — `frontend/.env.local`:**
  - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` *(saat integrasi Clerk aktif)*
  - `CLERK_SECRET_KEY` *(saat integrasi Clerk aktif)*
  - `NEXT_PUBLIC_API_BASE_URL` *(opsional di mode FE-only; wajib saat terhubung ke FastAPI)*
- **Backend — `backend/.env`:**
  - `GEMINI_API_KEY`
  - `CLERK_JWKS_URL` / `CLERK_ISSUER`
  - `SUPABASE_URL`
  - `SUPABASE_SERVICE_ROLE_KEY` (atau `DATABASE_URL`)

### Git Workflow (GitHub Flow)
- Branch `main` diproteksi; kerjakan setiap tugas pada branch berbasis domain (`feat/fe-*`, `feat/be-*`, `fix/fe-*`, `fix/be-*`, `docs/*`, `assets/3d-*`, `chore/*`) dengan format **Conventional Commits**.
- **AI Agent** hanya boleh melakukan commit lokal (`git add` + `git commit`). Proses `git push`, PR, review, dan merge ke `main` sepenuhnya dilakukan oleh human (lihat [context/ai_workflow_rules.md](context/ai_workflow_rules.md)).

### Catatan Root Directory untuk Deployment
- **Vercel (Frontend):** Atur **Root Directory** ke `frontend` agar build membaca `frontend/package.json` dan `frontend/next.config.ts`.
- **Railway / Render / Hugging Face Spaces (Backend):** Atur **Root Directory** (atau Docker build context) ke `backend` menggunakan `backend/Dockerfile` (*Zero-GDAL* Python image).

---

## 5. Catatan Audit Terbaru (1 Januari 2027)

- **Frontend sudah lengkap secara fungsional (mode FE-only deterministik):** Landing page, Auth UI, Stage 1 (`/dashboard`), Stage 2 (`/dashboard/[farmId]`), panel *Analisis Zona*, asisten **PANDU**, dan ekspor *Decision Brief* PDF + Markdown sudah `[EXIST]`.
- **Backend & Database masih `[PLANNED]`:** Seluruh isi `backend/`, `supabase/`, dan `scripts/` belum dibuat; kontrak Pydantic & REST/SSE di [context/architecture.md](context/architecture.md) v1.2 telah disinkronkan dengan payload aktual `frontend/` agar siap langsung diimplementasikan tanpa error `422`.
- **Autentikasi Clerk belum terpasang di Frontend:** `@clerk/nextjs` belum ada di `frontend/package.json` dan `frontend/middleware.ts` belum dibuat; saat ini `AuthSplitLayout.tsx` menggunakan cookie lokal sementara `petakin_session=active`.
- **Aset 3D `.glb` belum ada:** `frontend/public/models/` masih `[PLANNED]`; `CropInstances.tsx` sementara merender geometri *low-poly* prosedural via `THREE.InstancedMesh` dengan `CROP_GLB_SLOTS` siap pakai.
- **Temuan Guardrail Minor di Landing Page (Action Item Tim FE):** `frontend/components/InteractiveLandPreview.tsx` (baris 51–53) dan `frontend/app/globals.css` (baris 23 `--crop-kedelai`) masih mencantumkan `Kedelai` untuk `Z-D` alih-alih `Tomat`. Seluruh dashboard sudah 100% patuh terhadap 4 komoditas resmi MVP dan bebas prediksi finansial.

---

## 6. Aturan Pemeliharaan `SWIFT.md`

Perbarui `./SWIFT.md` setiap kali salah satu perubahan berikut terjadi:
- [ ] Menambahkan, memindahkan, atau menghapus direktori/modul tingkat atas (`frontend/`, `backend/`, `supabase/`, `scripts/`, `context/`) atau subfolder sistem utama.
- [ ] Mengubah status item dari `[PLANNED]` menjadi `[EXIST]` setelah implementasi awal selesai dibuat.
- [ ] Menambah atau mengubah daftar **Protected Files** di `context/ai_workflow_rules.md`.
- [ ] Mengubah daftar variabel lingkungan wajib (`.env.local` / `.env`) atau konfigurasi Root Directory deployment.
- [ ] Menambahkan konfigurasi build/tooling baru (mis. `frontend/middleware.ts`, `backend/Dockerfile`, `backend/requirements.txt`).
