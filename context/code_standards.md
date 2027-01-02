# Standar Kode (`context/code_standards.md`)

Versi 3.2 · 2 Januari 2027 · Acuan: `context/project_overview.md` & `context/architecture.md`

## Umum

- Jaga modul, komponen, *node* LangGraph, dan *tool* Python tetap kecil, fokus, dan memiliki satu tanggung jawab jelas (*single-purpose*).
- Perbaiki akar masalah langsung di sumbernya; jangan menumpuk *workaround* sementara (mis. jangan menambal JSON LLM yang rusak di dalam komponen 3D atau melewati validasi Pydantic).
- Jangan mencampur tanggung jawab berbeda dalam satu file: pisahkan dengan tegas rendering 3D R3F (`components/scene/`), peta 2D Leaflet (`components/map/`), panel UI (`components/panels/`), template `@react-pdf/renderer` (`components/brief/`), *state* Zustand (`store/`), klien API/SSE (`lib/api/`), utilitas geometri (`lib/geo/`), dan orkestrasi FastAPI/LangGraph (`backend/`).
- **Larangan Mutlak:** Jangan pernah memasukkan prediksi finansial (biaya Rupiah, modal, profit, estimasi panen kuantitatif, jadwal tanam harian/HST, atau BEP) ke dalam *prompt*, skema, *tool*, teks UI, maupun template PDF.
- **Katalog Komoditas Resmi:** Seluruh komponen, skema, dan token warna komoditas wajib menggunakan 4 komoditas resmi (`padi`, `cabai_rawit`, `jagung`, `tomat`) + `kosong`. Jangan menambahkan komoditas di luar katalog MVP (mis. kedelai).

## Standar Git & Commit (Ringkasan)

- Gunakan model branching **GitHub Flow**: branch `main` bersifat stabil dan diproteksi; setiap pekerjaan dilakukan pada branch terpisah berbasis domain (`feat/fe-<slug>`, `feat/be-<slug>`, `fix/fe-<slug>`, `fix/be-<slug>`, `docs/<slug>`, `assets/3d-<slug>`, `chore/<slug>`).
- Gunakan **Conventional Commits** (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`) pada setiap pesan commit.
- **Aturan Agent:** AI Agent hanya boleh melakukan staging (`git add`) dan commit lokal (`git commit`). **Dilarang keras** menjalankan `git push` atau merge langsung ke `main`—proses push, Pull Request (PR), review, dan merge sepenuhnya dilakukan oleh human. Rincian lengkap ada di `context/ai_workflow_rules.md`.

## TypeScript & Frontend

- Wajib mengaktifkan mode ketat (`"strict": true`) di seluruh `frontend/`.
- Gunakan `.tsx` untuk semua komponen React dan `.ts` untuk utilitas, *store*, klien API/SSE, dan definisi tipe (tanpa `.jsx` biasa).
- Hindari penggunaan `any`; gunakan *interface* eksplisit atau *union type* sempit (`CropType`, `PlantedCrop`, `ZoneId`, `ZoneCount`, `GridLayout`, `SelectionMode`, `WarningSeverity`, `Trend`, `Level`, `ElevationSource`).
- Selaraskan tipe TypeScript di `frontend/types/scene.ts` secara persis dengan model Pydantic `backend/schemas/scene.py` (`SceneResponse`, `ScenePatch`, `SceneState`, `ZoneState`, `CropOption`, `WarningPin`, `FarmRecord`, `CreateFarmRequest`). Tipe ekspor *Decision Brief* ditempatkan di `frontend/types/brief.ts`.
- Validasi seluruh respons API/SSE yang masuk di batas aplikasi (`frontend/lib/api/`) sebelum menyimpannya ke Zustand.

## Next.js, Auth, Leaflet & React Three Fiber (R3F)

- Gunakan *Server Components* secara bawaan di `frontend/app/`. Tambahkan `'use client'` hanya pada komponen yang membutuhkan interaktivitas browser, Zustand, WebGL, Leaflet, Lenis, atau generasi PDF.
- **Autentikasi & Rute:**
  - Target produksi memproteksi `/dashboard`, `/dashboard/lahan`, dan `/dashboard/[farmId]` melalui `frontend/middleware.ts` (**Clerk**) tanpa tombol *guest* atau mekanisme *bypass*.
  - Biarkan `/` dan `/sign-up` tetap publik (`/sign-up` adalah antarmuka *mockup* UI tanpa pemanggilan API registrasi).
  - Sertakan `Authorization: Bearer <clerk_jwt>` pada setiap permintaan terproteksi (termasuk `fetch()` POST SSE di `frontend/lib/api/agent.ts` & `farms.ts`). **Jangan** memakai `EventSource` bawaan browser karena tidak mendukung body POST maupun header `Authorization`.
- **Dynamic Import (`ssr: false`) & Leaflet Native:**
  - Muat `<Canvas>` R3F (`TerrainDiorama3D`), peta **Leaflet** (`FarmPolygonMap`), dan modal **`@react-pdf/renderer`** (`DecisionBriefModal`) menggunakan `next/dynamic` dengan `ssr: false` untuk mencegah error hidrasi SSR.
  - Gunakan **Leaflet native (`L.map()`)** pada elemen DOM terpisah di `FarmPolygonMap.tsx` (hindari `react-leaflet` `MapContainer`) agar aman terhadap React 19 StrictMode, HMR, dan Next.js 16 Router Cache / `<Activity>`.
- **Manajemen State (Zustand — `frontend/store/useFarmStore.ts`):**
  - Gunakan selector atomik (`useFarmStore((s) => s.selectedZoneId)`) agar perubahan 3D tidak memicu *re-render* yang tidak perlu pada panel UI.
  - Wajib memanggil `resetStore()` otomatis pada seluruh tombol `Logout` maupun saat `user.id` Clerk berubah agar **cache L0 *What-If*** (`whatIfCacheL0`) dan `snapshotsByFarm` tidak pernah bocor antar-akun di browser yang sama.
  - Saat menghapus lahan (`removeFarm`), pastikan seluruh cache L0 dengan prefix `${farmId}::` serta `snapshotsByFarm[farmId]` ikut dibersihkan.
- **Standar 3D *Low-Poly* Bervolume:**
  - Konversi koordinat geografis ke sumbu Three.js **`Y-up`** melalui fungsi baku `geoQuadToWorldQuad()` di `frontend/lib/geo/terrain3d.ts`.
  - Bangkitkan *terrain* dari poligon 4 titik cembung (`isConvexQuad`) dengan geometri non-indexed, `computeVertexNormals()`, dan `flatShading: true`.
  - Bangun dinding samping 4 pita lapisan tanah (`buildSoilStrataWallGeometries`) + tutup bawah datar (`buildBottomCapGeometry`) agar blok tidak bolong saat diputar.
  - Dukung 9 variasi `GridLayout` (`1x1`, `1x2`, `2x1`, `1x3`, `3x1`, `1l2r`, `2x2`, `1x4`, `4x1`), *Soil Layer Toggle*, slider *Depth Control*, `THREE.InstancedMesh` (`CropInstances.tsx` dengan `CROP_GLB_SLOTS`), serta kontrol kamera (*Reset*, *Isometrik*, *2D-like*, *Focus Zone*, *Fullscreen*).
  - **Jangan** mengaktifkan `preserveDrawingBuffer: true` secara permanen pada `<Canvas>`. Ambil *snapshot* WebGL untuk PDF **Decision Brief** dan kartu `/dashboard/lahan` secara *on-demand* (`gl.render(scene, snapCam)` resolusi tetap `1200×480` → komposit latar gradien → `toDataURL('image/png')`, lalu kembalikan ukuran & `pixelRatio` renderer).

## Styling & Ekspor PDF (*Decision Brief*)

- Gunakan kelas utilitas **Tailwind CSS v4**; hindari file CSS kustom di luar token tema global (`frontend/app/globals.css`), impor CSS Leaflet, dan utilitas *scrollbar* ringan (`.panel-scroll`).
- Gunakan token CSS custom properties yang terdokumentasi di `context/ui_context.md`. Pengecualian kode *hex* hanya untuk `color_hex` dinamis dari `SceneState`/`ScenePatch`, warna 4 pita tanah 3D, dan palet cetak terang di `frontend/components/brief/`.
- Batasi efek `backdrop-blur` agar laptop standar dengan GPU terintegrasi tetap stabil di **30–60 FPS** (NFR-01).
- Selalu tampilkan *loading state*, *step loader* saat streaming SSE, label transparansi sumber elevasi (`DEMNAS ~8 m (pra-olahan)` vs. `Copernicus GLO-90 / Open-Meteo`), badge `Skenario Validasi/Simulasi`, serta *disclaimer* *Decision Support*.
- Template PDF di `frontend/components/brief/DecisionBriefDocument.tsx` wajib bertema **terang (*light mode*)**, ukuran **A4 Portrait (2 halaman)**, menggunakan **`@react-pdf/renderer`**, **tanpa** blok persetujuan atau kolom tanda tangan.

## Backend FastAPI, SSE & LangGraph (*Zero-GDAL Runtime*)

- **Zero-GDAL di Produksi:** Jangan memasukkan `GDAL`, `Rasterio`, atau `GeoPandas` ke dalam `backend/requirements.txt` maupun `backend/Dockerfile` produksi. Pemrosesan raster DEMNAS dilakukan secara **offline** melalui `scripts/preprocess_demnas.py`.
- Gunakan *type hints* Python dan model ketat **Pydantic** (`extra="forbid"`) untuk setiap body request dan response; jangan pernah mengirim teks LLM mentah yang belum tervalidasi ke klien (NFR-03).
- Jaga *route handler* FastAPI tetap tipis—delegasikan orkestrasi ke `backend/agent/` dan komputasi ke `backend/tools/`.
- Ambil `clerk_user_id` **hanya** dari *claim* `sub` JWT Clerk yang sudah diverifikasi lewat JWKS yang di-*cache*. Jangan pernah mempercayai `clerk_user_id` dari JSON body request.
- Validasi batas maksimal **5 lahan per akun** di backend (`COUNT(*) FROM farms WHERE clerk_user_id = :sub`); tolak penambahan lahan ke-6 dengan **`409 Conflict`**.
- **Protokol SSE:** Kirim header `Cache-Control: no-cache`, `Connection: keep-alive`, dan `X-Accel-Buffering: no`. Gunakan format event standar (`step`, `result`/`patch`/`final`, `rejected`, `error`) dengan batas *timeout* (`asyncio.timeout(12.0)`) dan maks. 1× *retry* bila output Pydantic gagal.
- **Dua Graf LangGraph Terpisah:**
  - `backend/agent/analyze_graph.py` — alur *Analyze & Plan* (`zone_count`, `grid_layout`, `selection_mode`, `selected_crops`).
  - `backend/agent/what_if_graph.py` — alur *What-If* (**PANDU**): cek **L1 cache** (kecuali `force_regenerate: true`) → Guardrail 3 lapis → *parse intent* → opsional L2 cache → skoring delta + `alternative_recommendations` → sintesis → validasi & simpan cache.
- Hitung `suitability_score` (`0–100`), `risk_score` (`0–100`), dan ambang `warning_pin` (`medium` `#F59E0B` pada `45–69`, `high` `#EF4444` pada `70–100`) secara deterministik di `backend/tools/scoring.py`. Timpa ulang seluruh field numerik dari Python sebelum mengirim SSE.
- **Jangan** menyimpan `event: error`, *timeout*, atau `event: rejected` ke dalam tabel `what_if_cache`.

## Data, PostGIS & Variabel Lingkungan (`.env`)

- Aktifkan ekstensi **PostGIS vektor** di Supabase (`extensions.geometry(Polygon, 4326)`); jangan bergantung pada `postgis_raster`.
- Setiap query repository Python ke tabel milik pengguna (`farms`, `zones`, `what_if_cache`, `saved_scenarios`) **wajib** menyertakan filter eksplisit `WHERE clerk_user_id = :auth_user_id`.
- Tabel master (`soil_reference_grid`, `agronomy_rules`, `market_trends`) bersifat **read-only** saat runtime agen. Lookup tanah otomatis menggunakan query *nearest-neighbor* GiST (`ORDER BY location_geom <-> centroid_geom LIMIT 1`).
- Batasi *geocoding* Nominatim ke aksi submit/Enter dengan fallback Photon & referensi lokal, serta siapkan *fallback* elevasi lokal bila API **Open-Meteo Elevation** *timeout*.
- Simpan aset *low-poly* `.glb` di `frontend/public/models/` (`padi.glb`, `cabai_rawit.glb`, `jagung.glb`, `tomat.glb`) dengan target optimasi ukuran **`< 1 MB` per model** (kompresi Draco/decimate mesh bila melebihi batas, mis. `cabai_rawit.glb` saat ini ~1,51 MB) dan simpan snapshot **fallback JSON** di `frontend/lib/fallback/demoFallbacks.ts`.
- Seluruh kunci rahasia wajib diambil dari environment variable (jangan di-*commit* ke Git):
  - **Frontend (`frontend/.env.local`):** `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_API_BASE_URL`
  - **Backend (`backend/.env`):** `GEMINI_API_KEY`, `CLERK_JWKS_URL` / `CLERK_ISSUER`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (atau `DATABASE_URL`)

## Organisasi Folder Aktual & Terencana

- `frontend/app/` `[EXIST]` — Landing (`/`), Auth (`(auth)/sign-in`, `(auth)/sign-up`), Stage 1 (`/dashboard`), Galeri Lahan Tersimpan (`/dashboard/lahan`), Stage 2 (`/dashboard/[farmId]`)
- `frontend/middleware.ts` `[PLANNED]` — Proteksi rute Clerk (`/dashboard`, `/dashboard/lahan`, `/dashboard/[farmId]`)
- `frontend/components/auth/` `[EXIST]` — `AuthSplitLayout.tsx`
- `frontend/components/dashboard/` `[EXIST]` — `FarmSetupStage1.tsx`, `SavedFarmsPage.tsx`, `FarmMiniDioramaPreview.tsx`, & `FarmWorkspaceStage2.tsx`
- `frontend/components/map/` `[EXIST]` — `FarmPolygonMap.tsx` (Leaflet native `L.map()` poligon 4 titik)
- `frontend/components/scene/` `[EXIST]` — `TerrainDiorama3D.tsx` & `CropInstances.tsx`
- `frontend/components/panels/` `[EXIST]` — `ZoneInspectorPanel.tsx` & `WhatIfSimulatorPanel.tsx` (PANDU)
- `frontend/components/brief/` `[EXIST]` — `DecisionBriefModal.tsx`, `DecisionBriefDocument.tsx`, & `PetakPdfLogoMark.tsx`
- `frontend/components/icons/` `[EXIST]` — `CropBadgeIcon.tsx`
- `frontend/public/models/` `[EXIST]` — `padi.glb`, `jagung.glb`, `tomat.glb`, `cabai_rawit.glb` (belum dimuat di `CropInstances.tsx`)
- `frontend/components/ui/` `[PLANNED]` — Komponen `shadcn/ui` (*Protected* bila digunakan)
- `frontend/types/` `[EXIST]` — `scene.ts` (*Protected*) & `brief.ts`
- `frontend/store/` `[EXIST]` — `useFarmStore.ts`
- `frontend/lib/api/` `[EXIST]` — `farms.ts` & `agent.ts`
- `frontend/lib/geo/` `[EXIST]` — `polygon.ts` & `terrain3d.ts`
- `frontend/lib/fallback/` `[EXIST]` — `demoFallbacks.ts` (*Protected*)
- `backend/api/`, `backend/agent/`, `backend/tools/`, `backend/schemas/` `[PLANNED]` — Layanan FastAPI + LangGraph *Zero-GDAL*
- `supabase/` `[PLANNED]` — Migrasi PostGIS, RLS, *composite FK*, `seed.sql`, & `reset_seed.sql`
- `scripts/preprocess_demnas.py` `[PLANNED]` — Skrip *offline* lokal pemotong sampel DEMNAS
