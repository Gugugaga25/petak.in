# Aturan Alur Kerja AI (`context/ai_workflow_rules.md`)

Versi 3.0 · 24 Desember 2026 · Acuan: `context/project_overview.md`, `context/architecture.md`, & `context/code_standards.md`

## Pendekatan (*Approach*)

Bangun **petak.in** secara bertahap menggunakan alur kerja *spec-driven* dan *contract-first*. Seluruh file konteks (`context/project_overview.md`, `context/architecture.md`, `context/code_standards.md`, `context/ui_context.md`, dan `context/progress_tracker.md`) menjadi acuan tunggal mengenai apa yang dibangun, bagaimana cara membangunnya, dan status progres saat ini. Selalu implementasikan fitur secara ketat mengikuti spesifikasi serta kontrak Pydantic ↔ TypeScript (`SceneResponse` / `ScenePatch`)—jangan menebak, mengarang, atau berhalusinasi fitur di luar dokumen.

Pertahankan filosofi ***Decision Support*** di seluruh lapisan aplikasi: jangan pernah menambahkan prediksi biaya Rupiah, modal/biaya per hektare, profit, estimasi panen kuantitatif, jadwal tanam harian, atau *Break-Even Point* (BEP).

## Aturan Pembatasan Ruang Lingkup (*Scoping Rules*)

* Kerjakan **satu unit fitur** dalam satu waktu, selaras dengan fase aktif (**Fase 1–4** menuju tenggat sebelum **6 Januari 2027**).

* Utamakan peningkatan kecil yang cepat diverifikasi dibandingkan perubahan spekulatif besar (misalnya: verifikasi Clerk `/sign-in`, *mockup* `/register`, dan migrasi PostGIS `supabase/seed.sql` terlebih dahulu sebelum merakit *mesh* 3D bervolume, *input* Leaflet, streaming SSE, atau ekspor PDF).

* Jangan menggabungkan batas sistem yang tidak berkaitan dalam satu langkah implementasi (pisahkan dengan tegas: Next.js/UI, Clerk/middleware, peta Leaflet 2D, generator 3D *low-poly* bervolume R3F, template `@react-pdf/renderer`, migrasi Supabase PostGIS, serta *backend* FastAPI/LangGraph).

* Pertahankan arsitektur ***Zero-GDAL* di produksi**: jangan menambahkan `GDAL`, `Rasterio`, atau `GeoPandas` ke dalam container Docker/FastAPI produksi.

## Kapan Harus Memecah Pekerjaan (*When to Split Work*)

Pecah satu langkah implementasi apabila menggabungkan:

* **Auth (Clerk) & Database (Supabase PostGIS) dengan Fitur UI/3D:** Jangan mencampur perubahan `frontend/middleware.ts`, verifikasi JWT Clerk, atau migrasi SQL `supabase/` dengan komponen 3D R3F maupun prompt LangGraph dalam satu langkah.

* **3D/UI Frontend dengan Backend Agen AI:** Kunci terlebih dahulu kontrak JSON (`backend/schemas/scene.py` dan `frontend/types/scene.ts`), baru implementasikan dan verifikasi masing-masing sisi secara terpisah.

* **Dua Graf LangGraph atau Fitur Besar Berbeda:** Jangan mengimplementasikan `backend/agent/analyze_graph.py` (*Analyze & Plan*), `backend/agent/what_if_graph.py` (*What-If* dengan cache L0/L1, Guardrail 3 lapis, & `alternative_recommendations`), *input* peta Leaflet poligon 4 titik, dan ekspor **Decision Brief PDF** (`@react-pdf/renderer`) sekaligus dalam satu perubahan.

* **Perilaku di Luar Spesifikasi File Konteks:** Setiap perilaku yang belum ditetapkan (mis. komoditas di luar 4 enum MVP, preset zona `6`/`9`, poligon cekung/berlubang, blok persetujuan tanda tangan di PDF, *backend* registrasi `/register`, atau API SoilGrids *live*) wajib diklarifikasi dan dicatat di file konteks terlebih dahulu sebelum *coding*.

Jika suatu perubahan tidak dapat diverifikasi *end-to-end* dengan cepat, berarti cakupannya terlalu luas—pecah menjadi unit yang lebih kecil.

## Menangani Kebutuhan yang Belum Jelas

* Jangan mengarang perilaku produk yang tidak tertulis di file konteks.

* Jika ada kebutuhan yang masih menunggu tim lain (misalnya tata letak dan warna final dari tim **UI/UX Designer** atau aset `.glb` dari **3D Designer**), bangun komponen logika secara terpisah tanpa mengunci desain visual permanen.

* Jika ada kebutuhan yang hilang atau ambigu, catat sebagai *Open Question* di `context/progress_tracker.md` sebelum melanjutkan implementasi.

## File yang Dilindungi (*Protected Files*)

Jangan mengubah file berikut tanpa instruksi eksplisit:

* `frontend/components/ui/*` — komponen primitif hasil *generate* `shadcn/ui`.

* `frontend/middleware.ts` — *middleware* proteksi rute Clerk (tetap biarkan `/register` publik sebagai *mockup* UI).

* `backend/schemas/scene.py` & `frontend/types/scene.ts` — kontrak tunggal Pydantic/TypeScript (ubah hanya bila kedua sisi diperbarui bersamaan dengan persetujuan eksplisit).

* `supabase/migrations/*`, `supabase/seed.sql`, & `supabase/reset_seed.sql` — skema PostGIS, *composite FK*, indeks GiST, dan data dasar demo yang sudah dikunci.

* `frontend/lib/fallback/*` — 2–3 snapshot *fallback* JSON tervalidasi untuk ketahanan demo.

* File internal pustaka pihak ketiga (`node_modules/`, Python site-packages, `@react-three/drei`, `three`, `react-leaflet`, `langgraph`, `@react-pdf/renderer`).

## Menjaga Sinkronisasi Dokumen

Perbarui file konteks yang relevan setiap kali implementasi berubah:

* **Arsitektur sistem, auth, GIS, atau batas modul** (mis. JWT Clerk, kontrak SSE, *node* `backend/agent/analyze_graph.py` / `backend/agent/what_if_graph.py`, `what_if_cache` L0/L1/L2, `backend/tools/scoring.py`, atau integrasi Open-Meteo GLO-90) → perbarui `context/architecture.md`.

* **Keputusan model penyimpanan PostGIS** (mis. perubahan tabel `farms`, `zones`, `soil_reference_grid`, *composite FK*, kebijakan RLS, atau `dataset_version`) → perbarui `context/architecture.md`.

* **Konvensi dan standar kode** (mis. aturan `resetStore()` Zustand, *snapshot* WebGL *on-demand*, `backend/tools/guardrail.py`, batas 5 lahan/`409 Conflict`, atau *env vars*) → perbarui `context/code_standards.md`.

* **Token visual atau tata letak UI** (mis. saat desain final dari tim UI/UX Designer turun) → perbarui `context/ui_context.md`.

* **Cakupan fitur atau *milestone*** (mis. penyesuaian FR-01–FR-08 / NFR-01–NFR-06) → perbarui `context/project_overview.md` dan `context/progress_tracker.md`.

## Daftar Periksa Sebelum Lanjut ke Unit Berikutnya

1. Unit saat ini berjalan *end-to-end* sesuai cakupannya (mis. login Clerk memproteksi rute tanpa *guest bypass* & `/register` tampil utuh sebagai *mockup*, poligon 4 titik Leaflet tersimpan ke PostGIS, 3D bervolume berjalan stabil **30–60 FPS**, atau stream SSE menghasilkan JSON Pydantic valid sesuai target latensi).

2. Tidak ada invarian di `context/architecture.md` yang dilanggar:

   * Isolasi ketat `WHERE clerk_user_id` dan *composite FK* `(farm_id, clerk_user_id)` diterapkan di semua query Supabase dan cache *What-If* L0/L1/L2 (tidak ada kebocoran antar-user atau antar-lahan).

   * Tabel master (`soil_reference_grid`, `agronomy_rules`, `market_trends`) tetap *read-only* saat runtime.

   * Tidak ada prediksi finansial (Rupiah, modal, profit, estimasi panen, jadwal tanam, atau BEP) yang bocor ke *prompt*, skema, UI, maupun **Decision Brief PDF**.

   * `suitability_score`, `risk_score`, dan ambang `warning_pin` dikunci secara deterministik oleh `backend/tools/scoring.py`.

   * Tidak ada dependensi berat `GDAL`/`Rasterio`/`GeoPandas` di dalam *container* produksi FastAPI.

3. `context/progress_tracker.md` sudah diperbarui dengan progres terbaru, keputusan arsitektur baru, dan langkah berikutnya.

4. `npm run build` lulus pada `frontend/` (dan `backend/` lulus pemeriksaan impor Python, *type hints*, serta validasi skema Pydantic tanpa error).