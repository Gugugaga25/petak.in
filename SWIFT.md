# SWIFT.md — Peta Struktur Repositori `petak.in`

> **Proyek:** petak.in (*Spatial Decision Intelligence* — 3D Volumetric Low-Poly Terrain Diorama & Agentic AI Orchestrator)  
> **Tanggal Pembaruan:** 24 Desember 2026  
> **Status Pemisahan:** `frontend/`, `backend/`, dan `context/` **selesai dipisah** di root repositori (`.gitignore` sudah terpusat di root; referensi pada 6 file `context/*.md` sudah diselaraskan). Implementasi kode `frontend/` masih berupa kerangka awal Next.js dan `backend/` masih kosong (siap masuk tahap coding Fase 1).

---

## 1. Visual Tree Struktur Aktual

Label status:
- `[EXIST]` — sudah ada di disk saat ini.
- `[PLANNED]` — tercantum di spesifikasi `context/*.md`, belum dibuat di disk.

```text
petak.in/                                    [EXIST] Root repositori monorepo
├── .gitignore                               [EXIST] Aturan ignore terpusat (frontend, backend, Python, .env*)
├── SWIFT.md                                 [EXIST] Dokumentasi peta struktur repositori (file ini)
│
├── context/                                 [EXIST] 6 file spesifikasi & acuan tunggal (single source of truth)
│   ├── project_overview.md                  [EXIST] Ringkasan produk, persona, tujuan, alur pengguna, & ruang lingkup MVP
│   ├── architecture.md                      [EXIST] Stack teknologi, batas sistem, model data PostGIS, auth, invarian, & kontrak REST/SSE
│   ├── code_standards.md                    [EXIST] Konvensi TypeScript, Next.js, R3F, FastAPI Zero-GDAL, LangGraph, & env vars
│   ├── ai_workflow_rules.md                 [EXIST] Alur kerja spec-driven, aturan pemecahan tugas, & daftar Protected Files
│   ├── ui_context.md                        [EXIST] Token tema CSS, tipografi, komponen umpan balik, & pola tata letak (WIP UI/UX)
│   └── progress_tracker.md                  [EXIST] Status fase, roadmap Fase 1–4, decision log, & open questions
│
├── frontend/                                [EXIST] Aplikasi web Next.js 16 (App Router + TypeScript)
│   ├── app/                                 [EXIST] Next.js App Router (saat ini masih template awal)
│   │   ├── favicon.ico                      [EXIST] Ikon aplikasi
│   │   ├── globals.css                      [EXIST] Entry CSS global Tailwind v4
│   │   ├── layout.tsx                       [EXIST] Root layout (font Geist Sans & Geist Mono)
│   │   ├── page.tsx                         [EXIST] Halaman awal (template Next.js)
│   │   └── (auth)/                          [PLANNED] Halaman Clerk <SignIn /> & mockup UI /register
│   ├── public/                              [EXIST] Aset statis (saat ini SVG bawaan Next.js; nanti aset .glb low-poly)
│   ├── components/                          [PLANNED] Komponen UI & visualisasi terpisah berdasarkan tanggung jawab
│   │   ├── map/                             [PLANNED] Peta 2D Leaflet (ssr: false), geocoding alamat, & poligon 4 titik
│   │   ├── scene/                           [PLANNED] R3F 3D low-poly volumetric diorama, 4 strata tanah, InstancedMesh, & warning pins
│   │   ├── panels/                          [PLANNED] Panel Analyze & Plan, SSE reasoning log, Kenapa Zona Ini?, & What-If Chat
│   │   ├── brief/                           [PLANNED] Template PDF Decision Brief (@react-pdf/renderer, A4 Portrait 2 halaman)
│   │   └── ui/                              [PLANNED] Komponen primitif shadcn/ui (Protected)
│   ├── types/                               [PLANNED] Kontrak TypeScript: scene.ts (Protected) & brief.ts
│   ├── store/                               [PLANNED] Zustand store (SceneState, L0 What-If cache, resetStore())
│   ├── lib/                                 [PLANNED] Klien SSE fetch() POST, helper token Clerk, & fallback/ JSON (Protected)
│   ├── middleware.ts                        [PLANNED] Clerk auth middleware (Protected; /register tetap publik)
│   ├── components.json                      [PLANNED] Konfigurasi shadcn/ui (akan dibuat saat inisialisasi)
│   ├── AGENTS.md                            [EXIST] Aturan agent auto-generated oleh Next.js 16 (experimental.agentFeedback)
│   ├── README.md                            [EXIST] README bawaan create-next-app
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

> Catatan: Direktori artefak/build seperti `.git/`, `frontend/node_modules/`, `frontend/.next/`, `frontend/next-env.d.ts`, `backend/.venv/`, dan `backend/__pycache__/` diabaikan oleh `.gitignore` di root.

---

## 2. Tabel Peta Peran & Batas Sistem

| Path | Layer / Peran | Teknologi Utama | Catatan Kepemilikan |
| --- | --- | --- | --- |
| `frontend/app/` & `frontend/middleware.ts` | Shell aplikasi, routing, & proteksi sesi | Next.js 16 (App Router), TypeScript, Clerk | Tim Frontend; `middleware.ts` termasuk *Protected File* |
| `frontend/components/map/` | Pencarian alamat & poligon 4 titik 2D | `react-leaflet` v5 (`ssr: false`), Nominatim/Photon | Tim Frontend (client-only) |
| `frontend/components/scene/` | 3D *Low-Poly Volumetric Diorama* | Three.js, React Three Fiber, `@react-three/drei` | Tim Frontend + aset `.glb` dari Tim 3D Designer |
| `frontend/components/panels/` & `frontend/components/ui/` | Panel kontrol, inspector zona, What-If chat, & primitif UI | Tailwind CSS v4, `shadcn/ui`, Lucide React | Tim Frontend + desain final dari Tim UI/UX; `ui/*` *Protected* |
| `frontend/components/brief/` | Ekspor *Decision Brief* PDF (A4 Portrait, 2 halaman) | `@react-pdf/renderer` *(fallback: `react-to-print`)* | Tim Frontend; palet *light mode* terkunci, tanpa blok tanda tangan |
| `frontend/store/` & `frontend/lib/` | State klien, cache L0, klien SSE `fetch()`, & fallback demo | Zustand, Fetch `ReadableStream`, JSON statis | Tim Frontend; `lib/fallback/*` termasuk *Protected File* |
| `frontend/types/` | Kontrak tipe data sisi klien | TypeScript (`strict: true`) | Sinkron ketat dengan `backend/schemas/scene.py` (*Protected*) |
| `backend/api/` | Endpoint REST terproteksi, verifikasi JWT, & SSE stream | FastAPI, `httpx`, Clerk JWKS | Tim Backend; handler tipis, delegasi ke `agent/` & `tools/` |
| `backend/agent/` | Orkestrasi AI (`analyze_graph.py`, `what_if_graph.py`) | LangGraph, LangChain, Google Gemini API | Tim AI / Backend; *stateless* antar-user & antar-lahan |
| `backend/tools/` | Skoring deterministik, guardrail 3 lapis, cache L1/L2, & query DB | Python, Supabase/PostGIS client | Tim Backend; `scoring.py` sumber tunggal skor numerik |
| `backend/schemas/` | Kontrak tunggal payload API & SSE | Pydantic (`extra="forbid"`) | Tim Backend; `scene.py` termasuk *Protected File* |
| `supabase/` | Skema tabel PostGIS vektor, RLS, composite FK, & seed | PostgreSQL + PostGIS (Supabase) | Tim Backend / Data; seluruh skrip SQL termasuk *Protected File* |
| `scripts/` | Pra-pemrosesan raster DEMNAS secara *offline* | Python, Rasterio (lokal saja) | Developer lokal; **dilarang** masuk `backend/Dockerfile` produksi |
| `context/` | Spesifikasi produk, arsitektur, standar kode, UI, & progres | Markdown (6 file acuan) | Seluruh tim; wajib diperbarui saat spesifikasi berubah |

---

## 3. Ringkasan Migrasi Path (Next.js Root → Struktur Baru)

| Path Lama (Next.js Tunggal di Root) | Path Baru | Status |
| --- | --- | --- |
| `./app/*` | `frontend/app/*` | Selesai dipindah |
| `./public/*` | `frontend/public/*` | Selesai dipindah |
| `./package.json`, `./package-lock.json` | `frontend/package.json`, `frontend/package-lock.json` | Selesai dipindah |
| `./next.config.ts`, `./tsconfig.json`, `./eslint.config.mjs` | `frontend/next.config.ts`, `frontend/tsconfig.json`, `frontend/eslint.config.mjs` | Selesai dipindah |
| `./AGENTS.md`, `./README.md` | `frontend/AGENTS.md`, `frontend/README.md` | Selesai dipindah |
| `./.gitignore` *(sempat ikut ke `frontend/.gitignore`)* | `./.gitignore` (root, diperluas untuk `frontend/`, `backend/`, & `.env*`) | Selesai dirapikan (`git mv`) |
| *(Baru — terpisah)* | `backend/` | Folder siap (masih kosong, `[PLANNED]` isinya) |
| *(Baru — terpisah)* | `context/*.md` (6 file dengan penamaan underscore `_`) | Selesai dipisah & diselaraskan referensinya |

---

## 4. Daftar Protected Files

Sesuai [context/ai_workflow_rules.md](context/ai_workflow_rules.md), file/direktori berikut **tidak boleh diubah tanpa instruksi eksplisit**:

1. `frontend/components/ui/*` — komponen primitif hasil generate `shadcn/ui`.
2. `frontend/middleware.ts` — middleware proteksi rute Clerk (rute `/register` tetap publik sebagai mockup UI).
3. `backend/schemas/scene.py` & `frontend/types/scene.ts` — kontrak tunggal Pydantic ↔ TypeScript (hanya boleh diubah bersamaan atas persetujuan eksplisit).
4. `supabase/migrations/*`, `supabase/seed.sql`, & `supabase/reset_seed.sql` — skema PostGIS, composite FK, indeks GiST, dan data dasar demo.
5. `frontend/lib/fallback/*` — 2–3 snapshot fallback JSON tervalidasi untuk ketahanan demo.
6. Artefak internal dependensi pihak ketiga (`frontend/node_modules/`, Python `site-packages`, dll.).

---

## 5. Panduan Working Directory, Env, & Deployment

### Working Directory Perintah Lokal
- **Frontend (`frontend/`):** Jalankan seluruh perintah Node/Next.js dari dalam folder `frontend/`:
  ```powershell
  cd frontend
  npm run dev     # server development
  npm run build   # production build & typecheck
  npm run lint    # ESLint
  ```
- **Backend (`backend/`):** Jalankan seluruh perintah Python/FastAPI dari dalam folder `backend/` setelah environment & kode backend tersedia:
  ```powershell
  cd backend
  python -m venv .venv
  .\.venv\Scripts\Activate.ps1
  pip install -r requirements.txt
  uvicorn api.main:app --reload
  ```

### Pemisahan File Environment (`.env*` tidak di-commit ke Git)
- **Frontend — `frontend/.env.local`:**
  - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
  - `CLERK_SECRET_KEY`
  - `NEXT_PUBLIC_API_BASE_URL`
- **Backend — `backend/.env`:**
  - `GEMINI_API_KEY`
  - `CLERK_JWKS_URL` / `CLERK_ISSUER`
  - `SUPABASE_URL`
  - `SUPABASE_SERVICE_ROLE_KEY` (atau `DATABASE_URL`)

### Catatan Root Directory untuk Deployment
- **Vercel (Frontend):** Atur **Root Directory** ke `frontend` pada pengaturan proyek Vercel agar build membaca `frontend/package.json` dan `frontend/next.config.ts`.
- **Railway / Render / Hugging Face Spaces (Backend):** Atur **Root Directory** (atau Docker build context) ke `backend` menggunakan `backend/Dockerfile` (*Zero-GDAL* Python image; tanpa `GDAL`/`Rasterio`/`GeoPandas`).

---

## 6. Sisa Audit / Catatan Lanjutan

- **Folder `backend/` masih kosong:** Seluruh struktur backend (`api/`, `agent/`, `tools/`, `schemas/`, `requirements.txt`, `Dockerfile`) serta environment Python (`.venv`) belum dibuat.
- **Folder pendukung masih `[PLANNED]`:** `supabase/` (`migrations/`, `seed.sql`, `reset_seed.sql`), `scripts/preprocess_demnas.py`, dan subfolder fitur di `frontend/` (`components/`, `types/`, `store/`, `lib/`, `middleware.ts`, `app/(auth)/`) belum dibuat.
- **Konfigurasi `shadcn/ui` (`frontend/components.json`):** Belum ada karena `shadcn/ui` belum diinisialisasi; saat menjalankan `npx shadcn@latest init` di `frontend/`, pastikan path CSS menunjuk ke `app/globals.css` dan alias `@/*` tetap selaras dengan `frontend/tsconfig.json`.
- **Peringatan Turbopack Root (lokal Windows):** Saat `next build` dijalankan dari `frontend/`, Next.js sempat menampilkan peringatan adanya `package-lock.json` di direktori induk user (`C:\Users\THINKPAD`) di luar repo Git. Tidak memengaruhi build, namun opsional dapat menambahkan `turbopack.root` di `frontend/next.config.ts` bila diperlukan.
- **Ketergantungan Tim:** Desain visual & tata letak panel AI final masih menunggu Tim UI/UX (`context/ui_context.md`), dan aset `.glb` low-poly menunggu Tim 3D Designer (`context/progress_tracker.md`).

---

## 7. Aturan Pemeliharaan `SWIFT.md`

Perbarui `./SWIFT.md` setiap kali salah satu perubahan berikut terjadi:
- [ ] Menambahkan, memindahkan, atau menghapus direktori/modul tingkat atas (`frontend/`, `backend/`, `supabase/`, `scripts/`, `context/`) atau subfolder sistem utama.
- [ ] Mengubah status item dari `[PLANNED]` menjadi `[EXIST]` setelah implementasi awal selesai dibuat.
- [ ] Menambah atau mengubah daftar **Protected Files** di `context/ai_workflow_rules.md`.
- [ ] Mengubah daftar variabel lingkungan wajib (`.env.local` / `.env`) atau konfigurasi Root Directory deployment.
- [ ] Menambahkan konfigurasi build/tooling baru (mis. `frontend/components.json`, `backend/Dockerfile`, `backend/pyproject.toml`).
