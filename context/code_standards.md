# Standar Kode (`context/code_standards.md`)

Versi 3.0 · 24 Desember 2026 · Acuan: `context/project_overview.md` & `context/architecture.md`

## Umum

- Jaga modul, komponen, *node* LangGraph, dan *tool* Python tetap kecil, fokus, dan memiliki satu tanggung jawab jelas (*single-purpose*).
- Perbaiki akar masalah langsung di sumbernya; jangan menumpuk *workaround* sementara (mis. jangan menambal JSON LLM yang rusak di dalam komponen 3D atau melewati validasi Pydantic).
- Jangan mencampur tanggung jawab berbeda dalam satu file: pisahkan dengan tegas rendering 3D R3F, peta 2D Leaflet, panel UI, template `@react-pdf/renderer`, *state* Zustand, *helper* Clerk, dan orkestrasi FastAPI/LangGraph.
- Gunakan **Conventional Commits** (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`) agar progres antar-fase tetap rapi.
- **Larangan Mutlak:** Jangan pernah memasukkan prediksi finansial (biaya Rupiah, modal, profit, estimasi panen kuantitatif, jadwal tanam harian, atau BEP) ke dalam *prompt*, skema, *tool*, teks UI, maupun template PDF.

## TypeScript & Frontend

- Wajib mengaktifkan mode ketat (`"strict": true`) di seluruh `frontend/`.
- Gunakan `.tsx` untuk semua komponen React dan `.ts` untuk utilitas, *store*, klien SSE, dan definisi tipe (tanpa `.jsx` biasa).
- Hindari penggunaan `any`; gunakan *interface* eksplisit atau *union type* sempit (`CropType`, `PlantedCrop`, `ZoneId`, `GridLayout`, `SelectionMode`, `WarningSeverity`, `Trend`, `Level`).
- Selaraskan tipe TypeScript di `frontend/types/scene.ts` secara persis dengan model Pydantic `backend/schemas/scene.py` (`SceneResponse`, `ScenePatch`, `SceneState`, `ZoneState`, `CropOption`, `WarningPin`). Tipe ekspor PDF ditempatkan di `frontend/types/brief.ts`.
- Validasi seluruh respons API/SSE yang masuk di batas aplikasi sebelum menyimpannya ke Zustand.

## Next.js, Clerk, Leaflet & React Three Fiber (R3F)

- Gunakan *Server Components* secara bawaan di `frontend/app/`. Tambahkan `'use client'` hanya pada komponen yang membutuhkan interaktivitas browser, Zustand, WebGL, Leaflet, atau generasi PDF.
- **Autentikasi & Mockup Registrasi:**
  - Proteksi seluruh rute *workspace* dan *dashboard* melalui `frontend/middleware.ts` (**Clerk**).
  - Jangan membuat tombol *guest* atau mekanisme *bypass* login.
  - Biarkan rute `/register` tetap dapat diakses publik sebagai **halaman *mockup* UI utuh tanpa backend** (tanpa label "simulasi" dan tanpa panggilan API pembuatan akun).
  - Sertakan `Authorization: Bearer <clerk_jwt>` pada setiap permintaan terproteksi (termasuk `fetch()` POST SSE). **Jangan** memakai `EventSource` bawaan browser karena tidak mendukung body POST maupun header `Authorization`.
- **Dynamic Import (`ssr: false`):** Muat `<Canvas>` R3F, komponen peta **Leaflet (`react-leaflet` v5)**, dan komponen **`@react-pdf/renderer`** menggunakan `next/dynamic` dengan `ssr: false` untuk mencegah error hidrasi SSR.
- **Manajemen State (Zustand):**
  - Gunakan selector atomik (`useSceneStore((s) => s.selectedZoneId)`) agar perubahan 3D tidak memicu *re-render* yang tidak perlu pada panel UI.
  - Wajib memanggil `resetStore()` otomatis saat pengguna *logout* atau saat `user.id` Clerk berubah agar **cache L0 *What-If*** tidak pernah bocor antar-akun di browser yang sama.
  - Saat beralih lahan di *dashboard*, pastikan konteks aktif terikat ke `farm_id` yang dipilih.
- **Standar 3D *Low-Poly* Bervolume:**
  - Konversi koordinat geografis ke sumbu Three.js **`Y-up`** (`x, z` horizontal, `y` = elevasi) melalui satu fungsi transformasi baku.
  - Bangkitkan *terrain* dari poligon 4 titik (`rectangle`/quad cembung) dengan `toNonIndexed()`, `computeVertexNormals()`, dan `flatShading: true` untuk menghasilkan faset *low-poly* tajam.
  - Tarik dinding samping (*side wall*) ke bawah menjadi 4 pita lapisan tanah (*Soil Layer Mesh*) + tutup bawah datar agar tidak bolong saat diputar.
  - Dukung preset **`1` (`1x1`), `2` (`1x2`), `3` (`1x3`), dan `4` (`2x2`) zona** (`Z-A` s.d. `Z-D`), *Soil Layer Toggle*, slider *Depth Control*, `THREE.InstancedMesh` untuk aset tanaman berulang, serta tombol preset kamera (**Reset Kamera** & **Tampilan Atas / 2D-like**).
  - **Jangan** mengaktifkan `preserveDrawingBuffer: true` secara permanen pada `<Canvas>`. Ambil *snapshot* WebGL untuk PDF **Decision Brief** secara *on-demand* (`gl.render(scene, camera)` lalu `toDataURL('image/png')` / `toBlob`).

## Styling & Ekspor PDF (*Decision Brief*)

- Gunakan kelas utilitas **Tailwind CSS**; hindari file CSS kustom di luar token tema global, impor CSS Leaflet, dan utilitas *scrollbar* ringan.
- Gunakan token CSS custom properties yang diatur di `context/ui_context.md` (menyesuaikan hasil final tim UI/UX), tanpa kode *hex* statis di komponen UI—kecuali `color_hex` dinamis dari `SceneState`/`ScenePatch` dan palet terang khusus template PDF.
- Batasi efek `backdrop-blur` agar laptop standar dengan GPU terintegrasi tetap stabil di **30–60 FPS** (NFR-01).
- Selalu tampilkan *skeleton loader* saat pemuatan awal, *step loader* saat streaming SSE, label transparansi sumber data elevasi (`DEMNAS ~8 m (pra-olahan)` vs. `Copernicus GLO-90 / Open-Meteo`), badge `Skenario Validasi/Simulasi`, serta *disclaimer* *Decision Support*.
- Template PDF di `frontend/components/brief/` wajib bertema **terang (*light mode*)**, ukuran **A4 Portrait (2 halaman)**, menggunakan **`@react-pdf/renderer`** (*fallback*: `react-to-print`), **tanpa** blok persetujuan atau kolom tanda tangan.

## Backend FastAPI, SSE & LangGraph (*Zero-GDAL Runtime*)

- **Zero-GDAL di Produksi:** Jangan memasukkan `GDAL`, `Rasterio`, atau `GeoPandas` ke dalam `backend/requirements.txt` maupun `backend/Dockerfile` produksi. Pemrosesan raster DEMNAS dilakukan secara **offline** melalui `scripts/preprocess_demnas.py`.
- Gunakan *type hints* Python dan model ketat **Pydantic** (`extra="forbid"`) untuk setiap body request dan response; jangan pernah mengirim teks LLM mentah yang belum tervalidasi ke klien (NFR-03).
- Jaga *route handler* FastAPI tetap tipis—delegasikan orkestrasi ke `backend/agent/` dan komputasi ke `backend/tools/`.
- Ambil `clerk_user_id` **hanya** dari *claim* `sub` JWT Clerk yang sudah diverifikasi lewat JWKS yang di-*cache*. Jangan pernah mempercayai `clerk_user_id` dari JSON body request.
- Validasi batas maksimal **5 lahan per akun** di backend (`COUNT(*) FROM farms WHERE clerk_user_id = :sub`); tolak penambahan lahan ke-6 dengan **`409 Conflict`**.
- **Protokol SSE:** Kirim header `Cache-Control: no-cache`, `Connection: keep-alive`, dan `X-Accel-Buffering: no`. Gunakan format event standar (`step`, `result`/`patch`, `final`, `rejected`, `error`) dengan batas *timeout* (`asyncio.timeout(12.0)` / 10 detik sesuai kontrak) dan maks. 1× *retry* bila output Pydantic gagal.
- **Dua Graf LangGraph Terpisah:**
  - `backend/agent/analyze_graph.py` — alur *Analyze & Plan* (`selection_mode`: `manual` 1–4 komoditas atau `auto_suggest`).
  - `backend/agent/what_if_graph.py` — alur *What-If* (cek **L1 cache** sebelum `input_guardrail` → Guardrail 3 lapis → *parse intent* → opsional L2 cache → skoring delta + `alternative_recommendations` dari katalog 4 komoditas bila user fokus 1 komoditas → sintesis → validasi & simpan cache).
- Hitung `suitability_score` (`0–100`), `risk_score` (`0–100`), dan ambang `warning_pin` (`medium` `#F59E0B` pada `45–69`, `high` `#EF4444` pada `70–100`) secara deterministik di `backend/tools/scoring.py`. Timpa ulang seluruh field numerik dari Python sebelum mengirim SSE.
- **Jangan** menyimpan `event: error`, *timeout*, atau `event: rejected` ke dalam tabel `what_if_cache`.

## Data, PostGIS & Variabel Lingkungan (`.env`)

- Aktifkan ekstensi **PostGIS vektor** di Supabase (`extensions.geometry(Polygon, 4326)`); jangan bergantung pada `postgis_raster`.
- Setiap query repository Python ke tabel milik pengguna (`farms`, `zones`, `what_if_cache`, `saved_scenarios`) **wajib** menyertakan filter eksplisit `WHERE clerk_user_id = :auth_user_id` (meski RLS aktif, karena `SUPABASE_SERVICE_ROLE_KEY` mem-*bypass* RLS).
- Tabel master (`soil_reference_grid`, `agronomy_rules`, `market_trends`) bersifat **read-only** saat runtime agen. Pengambilan karakteristik tanah otomatis menggunakan query *nearest-neighbor* GiST (`ORDER BY location_geom <-> centroid_geom LIMIT 1`).
- Untuk *geocoding* alamat → `lat, lon`, batasi pencarian ke aksi submit/Enter (maks. 1 *request*/detik dengan `User-Agent` & atribusi pada Nominatim, atau gunakan Photon) dan selalu siapkan *fallback* elevasi lokal bila API **Open-Meteo Elevation** *timeout*.
- Simpan aset *low-poly* `.glb` di `frontend/public/` dan 2–3 snapshot **fallback JSON** di `frontend/lib/fallback/`.
- Seluruh kunci rahasia wajib diambil dari environment variable (jangan di-*commit* ke Git):
  - **Frontend:** `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_API_BASE_URL`
  - **Backend:** `GEMINI_API_KEY`, `CLERK_JWKS_URL` / `CLERK_ISSUER`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (atau `DATABASE_URL`)

## Organisasi Folder

- `frontend/middleware.ts` — proteksi rute Clerk (rute `/register` tetap publik)
- `frontend/app/(auth)/` — halaman `<SignIn />` Clerk dan *mockup* `/register`
- `frontend/app/` — *dashboard* multi-lahan (maks. 5), halaman tambah lahan, dan *workspace* 3D
- `frontend/components/map/` — komponen Leaflet 2D poligon 4 titik & pencarian alamat
- `frontend/components/scene/` — R3F 3D *low-poly* bervolume (4 pita tanah, preset `1/2/3/4` zona, *Depth Control*, `InstancedMesh`, preset kamera, *snapshot* WebGL, `<Html>` *warning pin*)
- `frontend/components/panels/` — panel *Analyze & Plan*, SSE *reasoning log*, *Kenapa Zona Ini?*, dan *What-If Chat* (*Quick Prompts* dinamis)
- `frontend/components/brief/` — template PDF **Decision Brief** (`@react-pdf/renderer`) & modal pratinjau
- `frontend/components/ui/` — komponen `shadcn/ui` (dilindungi)
- `frontend/types/` — kontrak TypeScript (`scene.ts`, `brief.ts`)
- `frontend/store/` — Zustand store + cache L0 + `resetStore()`
- `frontend/lib/` — klien SSE `fetch()` POST, helper token Clerk, & `fallback/` JSON
- `backend/api/` — router FastAPI, verifikasi JWT Clerk, proxy Open-Meteo, & formatter SSE
- `backend/agent/` — `analyze_graph.py` & `what_if_graph.py`
- `backend/tools/` — query PostGIS, `scoring.py`, `guardrail.py`, & `what_if_cache.py`
- `backend/schemas/` — kontrak tunggal Pydantic (`scene.py`)
- `supabase/` — migrasi PostGIS, RLS, *composite FK*, `seed.sql`, & `reset_seed.sql`
- `scripts/preprocess_demnas.py` — skrip *offline* lokal untuk memotong sampel DEMNAS