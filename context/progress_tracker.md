# Progress Tracker (`context/progress_tracker.md`)

Versi 3.1 · 1 Januari 2027 · Tenggat: **Sebelum 6 Januari 2027**

## Status Saat Ini (*Current State*)

* **Fase Aktif:** **Transisi Fase 2 → Fase 3 (Frontend Mayoritas Selesai; Backend & Database Siap Mulai)** — Seluruh alur utama Frontend (Landing Page, UI Auth, Stage 1 Leaflet + 4 Titik Koordinat + 9 Layout Zona, Stage 2 3D Volumetric Diorama, Panel *Analisis Zona*, Asisten *What-If* **PANDU**, dan Ekspor *Decision Brief* PDF/MD) telah diimplementasikan pada branch `feat/beranda` dengan simulasi deterministik lokal penuh.
* **Status Backend & Infrastruktur:** Folder `backend/`, `supabase/`, dan `scripts/` masih kosong (`[PLANNED]`). Integrasi **Clerk** (`@clerk/nextjs` + `frontend/middleware.ts`) dan penyambungan `NEXT_PUBLIC_API_BASE_URL` ke FastAPI belum dilakukan.
* **Ketergantungan Tim:** Menunggu aset *low-poly* `.glb` dari **3D Designer** untuk ditempatkan di `frontend/public/models/` (`padi.glb`, `cabai_rawit.glb`, `jagung.glb`, `tomat.glb`); saat ini sudah ada geometri prosedural `InstancedMesh` sebagai *fallback* aktif.

## Peta Jalan & Milestone (24 Des 2026 – 5 Jan 2027)

### Fase 1: Kontrak, Fondasi Data & Auth

* [x] Finalisasi cakupan MVP v3.0 & sinkronisasi 6 file konteks + `SWIFT.md` (diperbarui ke v3.1 pada 1 Jan 2027)
* [x] Kunci kontrak frontend `frontend/types/scene.ts` dan `frontend/types/brief.ts`
* [x] Setup `frontend/lib/fallback/demoFallbacks.ts` (3 snapshot fallback JSON tervalidasi kontrak)
* [x] Bangun UI Auth split layout (`/sign-in` & `/sign-up` via `AuthSplitLayout.tsx`, saat ini memakai cookie sesi lokal sementara)
* [ ] Bekukan kontrak backend `backend/schemas/scene.py` (selaras 100% dengan `frontend/types/scene.ts` v3.1)
* [ ] Jalankan migrasi SQL **Supabase PostGIS** (`supabase/migrations/001_init_postgis.sql`) termasuk RLS, *composite FK* `(farm_id, clerk_user_id)`, dan indeks GiST
* [ ] Siapkan `scripts/preprocess_demnas.py` (*offline* lokal) serta `supabase/seed.sql` (1 lahan demo Cipanas DEMNAS ~8 m + `soil_reference_grid` + `agronomy_rules` + `market_trends`) & `supabase/reset_seed.sql`
* [ ] Integrasikan **Clerk** riil (`@clerk/nextjs`, `<SignIn />` di `/sign-in`, `<UserButton />`, token JWT Bearer, & `frontend/middleware.ts`)

### Fase 2: Peta Leaflet → 3D Bervolume & Core Agentic AI

* [x] Bangun Stage 1 terpadu `/dashboard` (`FarmSetupStage1`): daftar multi-lahan (1 *seeded* `farm_demo_01`, kuota maks. 5 lahan, hapus lahan), input alamat + *geocoding* (Nominatim/Photon/lokal), **4 input koordinat sinkron 2 arah**, & peta 2D **Leaflet** (`FarmPolygonMap`, `ssr: false`)
* [x] Bangun Stage 2 `/dashboard/[farmId]` (`FarmWorkspaceStage2` + `TerrainDiorama3D` + `CropInstances`): 3D *low-poly* bervolume, 4 pita lapisan tanah bertekstur *grain*, tutup bawah, *Soil Layer Toggle*, *Depth Control*, 4 layer spasial, preset kamera (*Reset*, *Isometrik*, *2D-like*, *Focus Zone*, *Fullscreen*), & proyeksi *warning pins*
* [x] Implementasikan preset `1–4` zona dengan **9 variasi `GridLayout`** (`1x1`, `1x2`, `2x1`, `1x3`, `3x1`, `1l2r`, `2x2`, `1x4`, `4x1`) & pemilih `selection_mode` (`manual` / `auto_suggest`)
* [x] Implementasikan klien API/SSE frontend (`frontend/lib/api/farms.ts`, `frontend/lib/api/agent.ts`) + cache L0 Zustand (`useFarmStore.ts`) + guardrail klien & skoring deterministik fallback
* [ ] Implementasikan endpoint backend `POST /farms`, `GET /farms`, `GET /farms/{farm_id}`, `DELETE /farms/{farm_id}` (simpan PostGIS + *lookup* `soil_reference_grid` + Open-Meteo Elevation GLO-90 + fallback relief mikro + kuota `409 Conflict`)
* [ ] Implementasikan `backend/tools/scoring.py` (deterministik, ambang `45–69` medium & `70–100` high) dan `backend/tools/guardrail.py` (3 lapis)
* [ ] Bangun `backend/agent/analyze_graph.py` (SSE streaming `step`, `result`/`final`, `error`)
* [ ] Bangun `backend/agent/what_if_graph.py` + `backend/tools/what_if_cache.py` (L1 Supabase, opsional L2 *intent signature*, dukungan `force_regenerate` & `alternative_recommendations`)

### Fase 3: Integrasi UI Final, Aset 3D & Export PDF

* [x] Implementasikan desain visual final (*Light Mode* hijau-krem organik, `Plus Jakarta Sans` + `Geist Mono`, kontrol 3D glassmorphic, panel *Analisis Zona* & slide chat **PANDU**)
* [x] Implementasikan **Quick Prompts dinamis**, tombol `Ulangi` (*force regenerate*), & tombol `Reset` di `WhatIfSimulatorPanel.tsx`
* [x] Bangun modal & template **Decision Brief PDF** (`DecisionBriefModal` + `DecisionBriefDocument` via `@react-pdf/renderer`, A4 Portrait 2 halaman *light mode*, *snapshot* WebGL *on-demand*, tanpa blok tanda tangan) + ekspor Markdown (`.md`)
* [x] Tambahkan label transparansi sumber data elevasi & *disclaimer* *Decision Support* di Stage 1, Stage 2, dan Decision Brief
* [ ] Pasang aset *low-poly* `.glb` modular dari **3D Designer** ke `frontend/public/models/` dan hubungkan pada `CropInstances.tsx` (`CROP_GLB_SLOTS`)
* [ ] **Perbaikan Guardrail Minor (Tim Frontend):** Ganti referensi `Z-D Kedelai` & `--crop-kedelai` pada `frontend/components/InteractiveLandPreview.tsx` dan `frontend/app/globals.css` menjadi **`Tomat`** agar 100% konsisten dengan katalog 4 komoditas resmi MVP

### Fase 4: Pengujian, Stabilisasi & Persiapan Demo (3 – 5 Jan 2027)

* [ ] **Integrasi End-to-End FE ↔ BE:** Hubungkan `NEXT_PUBLIC_API_BASE_URL` dan uji seluruh alur dengan FastAPI + Supabase + Gemini riil
* [ ] **Uji Isolasi Multi-User & Multi-Lahan (`ISO-01` s.d. `ISO-04`):** Pastikan data & cache User A/Lahan A tidak bocor ke User B/Lahan B, dan `resetStore()` membersihkan cache L0 saat *logout*
* [ ] **Uji Performa 3D:** Pastikan stabil **30–60 FPS** di laptop desktop standar
* [ ] **Uji Ketahanan Demo:** Uji *Guardrail* 3 lapis (`OFF_TOPIC`, `FINANCIAL_PROHIBITED`), *cache hit* 0 token (`< 1 detik`), serta *fallback* JSON saat LLM *timeout*
* [ ] *Deployment* produksi: **Vercel** (Frontend, Root Directory `frontend`) + **Docker FastAPI *Zero-GDAL*** (Backend, Root Directory `backend`)
* [ ] Jalankan `supabase/reset_seed.sql`, finalisasi *pitch deck*, dan rekam video cadangan demo sebelum **6 Januari 2027**

## Log Keputusan Arsitektur (*Decision Log*)

| Tanggal | Keputusan | Alasan |
| --- | --- | --- |
| 24 Des 2026 | **Registrasi = Mockup UI saja**, autentikasi riil hanya **Login (Clerk)** | Memangkas risiko & beban backend manajemen akun baru menjelang tenggat 6 Jan 2027. |
| 24 Des 2026 | **PDF murni *Decision Brief*** (tanpa blok *Approval Sign-Off* / tanda tangan) | Fokus produk adalah sintesis data pendukung keputusan, bukan sistem persetujuan administratif. |
| 24 Des 2026 | **Arsitektur GIS *Hybrid Zero-GDAL*** (*DEMNAS offline* untuk *seed* + *Open-Meteo GLO-90* JSON untuk lahan baru) | Menghindari bengkak/error *build* Docker `GDAL`/`Rasterio` dan keterbatasan `postgis_raster` di Supabase. |
| 24 Des 2026 | **Profil tanah otomatis dari `soil_reference_grid` (PostGIS)** | Pengguna cukup input nama & alamat; menghindari risiko API publik SoilGrids REST yang tidak stabil. |
| 1 Jan 2027 | **Penggabungan Dashboard & Tambah Lahan di `/dashboard` (Stage 1) + Workspace di `/dashboard/[farmId]` (Stage 2)** | Menyederhanakan navigasi demo; mendukung input 4 koordinat sinkron 2 arah dan 9 variasi `GridLayout`. |
| 1 Jan 2027 | **Nama asisten *What-If* = PANDU** (*Penasihat Agronomi & Navigasi Data Usaha*) dengan panel slide-in | Menjaga lebar kanvas WebGL tetap stabil (0 resize lag) dan memperkuat identitas produk. |
| 1 Jan 2027 | **Penyelarasan Kontrak API v1.2** (`AnalyzeRequest` mengirim konfigurasi zona/komoditas, `WhatIfRequest` + `force_regenerate`, `ScenePatch` + `alternative_recommendations`, `zones` 1–4) | Mencegah error `422` akibat `extra="forbid"` saat integrasi FE ↔ BE. |
| 1 Jan 2027 | **Adopsi GitHub Flow & Aturan Commit Lokal Agent** (`context/ai_workflow_rules.md`) | Menjaga branch `main` stabil; AI Agent hanya commit lokal di branch domain, push/PR/merge oleh human. |

## Pertanyaan Terbuka (*Open Questions*)

* [ ] **Prioritas Cache L2 (`intent_signature`):** Apakah cukup mengunci **L0 + L1 exact match** terlebih dahulu di backend, lalu mengaktifkan L2 jika waktu tersisa?
* [ ] **Jadwal Integrasi Clerk di Frontend:** Kapan `@clerk/nextjs` & `frontend/middleware.ts` dipasang untuk menggantikan cookie lokal sementara `petakin_session=active` di `/sign-in`?
* [ ] **Wilayah Sampel `supabase/seed.sql`:** Lahan demo FE saat ini menggunakan koordinat **Kec. Cipanas, Kab. Cianjur, Jawa Barat** (`-6.7238, 107.0245`, 405–448 mdpl). Konfirmasi apakah koordinat ini dikunci sebagai wilayah potong GeoTIFF DEMNAS lokal di `scripts/preprocess_demnas.py`.
