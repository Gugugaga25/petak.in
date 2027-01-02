# SWIFT.md — Peta Struktur Repositori `petak.in`

> **Proyek:** petak.in (*Spatial Decision Intelligence* — 3D Volumetric Low-Poly Terrain Diorama & Agentic AI Orchestrator / **PANDU**)  
> **Tanggal Pembaruan:** 2 Januari 2027  
> **Status Terkini:** Implementasi **Frontend (`frontend/`)** sudah sangat matang mencakup Landing Page (`/`), Auth UI (`/sign-in`, `/sign-up`), Stage 1 Setup & Batas Lahan (`/dashboard` — Leaflet native 4 titik sinkron koordinat + 9 layout zona), Galeri Lahan Tersimpan (`/dashboard/lahan` — 5 slot kartu + pratinjau diorama 3D), Stage 2 Ruang Kerja 3D Bervolume (`/dashboard/[farmId]` — R3F + Analisis Zona + Chat Slide **PANDU**), serta Ekspor *Decision Brief* PDF A4 2 halaman dengan logo vektor & fitur ambil ulang foto 3D. Ke-4 aset 3D `.glb` (`frontend/public/models/`) kini sudah `[EXIST]` (menunggu optimasi `cabai_rawit.glb` `< 1 MB` dan integrasi loader di `CropInstances.tsx`). Folder `backend/`, `supabase/`, `scripts/`, dan integrasi Clerk (`middleware.ts`) masih `[PLANNED]`.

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
│   └── progress_tracker.md                  [EXIST] Status fase, roadmap Fase 1–4, decision log, & open questions (2 Jan 2027)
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
│   │       ├── page.tsx                     [EXIST] Stage 1: setup peta Leaflet native, poligon 4 titik, & dropdown lahan tersimpan
│   │       ├── lahan/page.tsx               [EXIST] Galeri Lahan Tersimpan: 5 slot kartu dengan pratinjau diorama 3D & kuota
│   │       └── [farmId]/page.tsx            [EXIST] Stage 2: ruang kerja 3D bervolume, Analisis Zona, PANDU, & Decision Brief
│   ├── components/                          [EXIST] Komponen UI & visualisasi terpisah berdasarkan tanggung jawab
│   │   ├── InteractiveLandPreview.tsx       [EXIST] Pratinjau lahan interaktif pada landing page (catatan: Z-D masih Kedelai)
│   │   ├── PetakLogo.tsx                    [EXIST] Komponen logo petak.in
│   │   ├── SmoothScrollProvider.tsx         [EXIST] Provider smooth scroll (Lenis)
│   │   ├── auth/                            [EXIST] Komponen autentikasi
│   │   │   └── AuthSplitLayout.tsx          [EXIST] Split layout login/register (saat ini cookie lokal petakin_session)
│   │   ├── brief/                           [EXIST] Ekspor Decision Brief PDF (A4 Portrait 2 halaman)
│   │   │   ├── DecisionBriefDocument.tsx    [EXIST] Template PDF A4 Portrait 2 halaman light mode (@react-pdf/renderer)
│   │   │   ├── DecisionBriefModal.tsx       [EXIST] Modal pratinjau metrik, ambil ulang foto 3D, & unduh PDF
│   │   │   └── PetakPdfLogoMark.tsx         [EXIST] Logo vektor daun Petak.in (<Svg>/<Path> @react-pdf/renderer)
│   │   ├── dashboard/                       [EXIST] Orkestrator Stage 1, Galeri Lahan Tersimpan, & Stage 2
│   │   │   ├── FarmSetupStage1.tsx          [EXIST] Setup lahan: kuota 5 lahan, geocoding, 4 input koordinat 2 arah, 9 layout zona
│   │   │   ├── SavedFarmsPage.tsx           [EXIST] Galeri 5 slot kartu lahan tersimpan, indikator kuota, & hapus lahan non-seeded
│   │   │   ├── FarmMiniDioramaPreview.tsx   [EXIST] Pratinjau 3D kartu lahan (cuplikan WebGL atau fallback SVG isometrik 4 strata)
│   │   │   └── FarmWorkspaceStage2.tsx      [EXIST] Ruang kerja 3D: 4 layer spasial, kontrol glassmorphic, Analyze, mode foto 3D, & PANDU
│   │   ├── icons/                           [EXIST] Ilustrasi ikon kustom
│   │   │   └── CropBadgeIcon.tsx            [EXIST] Ikon SVG 4 komoditas resmi (Padi, Cabai Rawit, Jagung, Tomat) + Kosong
│   │   ├── map/                             [EXIST] Peta 2D Leaflet native (client-only, ssr: false)
│   │   │   └── FarmPolygonMap.tsx           [EXIST] Leaflet native L.map(), basemap Satelit/OSM, 4 vertex geser, isConvexQuad, & badge zona
│   │   ├── panels/                          [EXIST] Panel inspeksi zona & simulasi What-If
│   │   │   ├── ZoneInspectorPanel.tsx       [EXIST] Panel "Analisis Zona": gauge kesesuaian/risiko, profil tanah, tukar alternatif
│   │   │   └── WhatIfSimulatorPanel.tsx     [EXIST] Panel chat PANDU: Quick Prompts dinamis, badge cache L0/L1, guardrail, alternatif
│   │   ├── scene/                           [EXIST] Visualisasi 3D React Three Fiber (R3F)
│   │   │   ├── TerrainDiorama3D.tsx         [EXIST] Mesh terrain low-poly bervolume, 4 strata tanah, kamera preset, snapshot WebGL 1200x480
│   │   │   └── CropInstances.tsx            [EXIST] InstancedMesh tanaman prosedural low-poly (CROP_GLB_SLOTS belum memuat .glb)
│   │   └── ui/                              [PLANNED] Komponen primitif shadcn/ui jika diinisialisasi (Protected)
│   ├── types/                               [EXIST] Kontrak tipe TypeScript sisi klien
│   │   ├── scene.ts                         [EXIST] Kontrak SceneState, ScenePatch, FarmRecord, 9 GridLayout, CROP_COLORS (Protected)
│   │   └── brief.ts                         [EXIST] Tipe payload & kalkulasi metrik Decision Brief (helper .md legacy masih tersisa)
│   ├── store/                               [EXIST] Manajemen state klien (Zustand 5)
│   │   └── useFarmStore.ts                  [EXIST] Store farms, activeSceneByFarm, snapshotsByFarm, cache L0, swap, & resetStore()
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
│   │   └── models/                          [EXIST] Aset .glb low-poly (padi 125KB, jagung 273KB, tomat 765KB, cabai_rawit 1.51MB*)
│   ├── middleware.ts                        [PLANNED] Clerk auth middleware (Protected; proteksi /dashboard*, / & /sign-up publik)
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
| `frontend/components/dashboard/` & `auth/` | Orkestrator Stage 1 (`FarmSetupStage1`), Galeri Lahan (`SavedFarmsPage`, `FarmMiniDioramaPreview`), Stage 2 (`FarmWorkspaceStage2`), & `AuthSplitLayout` | React 19, Tailwind CSS v4, Lucide React | `[EXIST]` — Tim Frontend |
| `frontend/components/map/` | Peta 2D Leaflet native poligon 4 titik & basemap Satelit/OSM | `leaflet` 1.9 native (`L.map()`, `ssr: false`) | `[EXIST]` — Tim Frontend (client-only; tidak lagi memakai `react-leaflet`) |
| `frontend/components/scene/` & `lib/geo/` | 3D *Low-Poly Volumetric Diorama*, 4 strata tanah, & `InstancedMesh` | Three.js 0.188, R3F v9, `@react-three/drei` v10 | `[EXIST]` — Tim Frontend; 4 aset `.glb` (`public/models/`) `[EXIST]` namun belum dimuat di `CropInstances.tsx` |
| `frontend/components/panels/` & `icons/` | Panel *Analisis Zona*, chat slide **PANDU**, & ilustrasi komoditas SVG | Tailwind CSS v4, Lucide React, SVG kustom | `[EXIST]` — Tim Frontend |
| `frontend/components/brief/` | Ekspor *Decision Brief* PDF (A4 Portrait, 2 halaman) & logo vektor (`PetakPdfLogoMark`) | `@react-pdf/renderer` v4 | `[EXIST]` — Tim Frontend; palet *light mode* terkunci, khusus PDF (tanpa `.md` di UI & tanpa blok tanda tangan) |
| `frontend/store/` & `frontend/lib/` | State klien (`useFarmStore` + `snapshotsByFarm`), cache L0, klien REST/SSE `fetch()`, & fallback demo | Zustand 5, Fetch `ReadableStream`, fallback TS/JSON | `[EXIST]` — Tim Frontend; `lib/fallback/*` termasuk *Protected File* |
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

## 5. Catatan Audit Terbaru (2 Januari 2027)

- **Frontend semakin lengkap (mode FE-only deterministik):** Landing page, Auth UI, Stage 1 (`/dashboard` — Leaflet native `L.map()`), Galeri Lahan Tersimpan (`/dashboard/lahan` — 5 slot kartu + `FarmMiniDioramaPreview`), Stage 2 (`/dashboard/[farmId]` + mode *Ambil Ulang Foto 3D*), panel *Analisis Zona*, asisten **PANDU**, dan ekspor *Decision Brief* PDF A4 2 halaman dengan logo vektor `PetakPdfLogoMark` sudah `[EXIST]`. Tombol unduh Markdown (`.md`) telah dihapus dari UI `DecisionBriefModal.tsx`.
- **Aset 3D `.glb` sudah tersedia, namun belum terpasang & perlu optimasi ukuran:** Ke-4 file di `frontend/public/models/` sudah `[EXIST]` (`padi.glb` ~125 KB, `jagung.glb` ~273 KB, `tomat.glb` ~765 KB, `cabai_rawit.glb` ~1,51 MB). **`cabai_rawit.glb` melebihi target optimasi `< 1 MB`** (perlu kompresi Draco/decimate), dan `CropInstances.tsx` masih merender geometri prosedural `THREE.InstancedMesh` (belum memuat `.glb`).
- **Backend & Database masih `[PLANNED]`:** Seluruh isi `backend/`, `supabase/`, dan `scripts/` belum dibuat; kontrak Pydantic & REST/SSE di [context/architecture.md](context/architecture.md) v1.2 telah disinkronkan dengan payload aktual `frontend/` agar siap langsung diimplementasikan tanpa error `422`.
- **Autentikasi Clerk & Kebersihan Logout (Action Item):** `@clerk/nextjs` belum ada di `frontend/package.json` dan `frontend/middleware.ts` belum dibuat (saat aktif, wajib memproteksi `/dashboard`, `/dashboard/lahan`, dan `/dashboard/[farmId]`). Tombol `Logout` di dropdown `FarmSetupStage1.tsx` juga perlu memanggil `resetStore()` seperti di `SavedFarmsPage.tsx` dan `FarmWorkspaceStage2.tsx`.
- **Temuan Guardrail & Kebersihan Minor (Action Item Tim FE):** `frontend/components/InteractiveLandPreview.tsx` (baris 51–53) dan `frontend/app/globals.css` (baris 23 `--crop-kedelai`) masih mencantumkan `Kedelai` untuk `Z-D` alih-alih `Tomat`. Selain itu, `react-leaflet` masih tersisa di `frontend/package.json` (tidak lagi dipakai `FarmPolygonMap.tsx`) dan `buildDecisionBriefMarkdown` masih tersisa di `frontend/types/brief.ts`. Seluruh dashboard & PDF sudah 100% patuh guardrail.

---

## 6. Aturan Pemeliharaan `SWIFT.md`

Perbarui `./SWIFT.md` setiap kali salah satu perubahan berikut terjadi:
- [ ] Menambahkan, memindahkan, atau menghapus direktori/modul tingkat atas (`frontend/`, `backend/`, `supabase/`, `scripts/`, `context/`) atau subfolder sistem utama.
- [ ] Mengubah status item dari `[PLANNED]` menjadi `[EXIST]` setelah implementasi awal selesai dibuat.
- [ ] Menambah atau mengubah daftar **Protected Files** di `context/ai_workflow_rules.md`.
- [ ] Mengubah daftar variabel lingkungan wajib (`.env.local` / `.env`) atau konfigurasi Root Directory deployment.
- [ ] Menambahkan konfigurasi build/tooling baru (mis. `frontend/middleware.ts`, `backend/Dockerfile`, `backend/requirements.txt`).
