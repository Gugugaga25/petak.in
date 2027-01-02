# petak.in

## Ringkasan Produk

**petak.in** adalah platform *Spatial Decision Intelligence* berbasis web untuk tema lomba *"Agentic AI dalam Digital Economy"* yang menggabungkan **3D Volumetric Low-Poly Terrain Diorama** dengan **Agentic AI Orchestrator** (asisten **PANDU** — *Penasihat Agronomi & Navigasi Data Usaha*). Filosofi utama aplikasi ini adalah ***Decision Support* (pendukung keputusan)**—bukan memandu, menyuruh, atau mengambil alih keputusan. Dengan menyatukan input lokasi sederhana (alamat, peta 2D Leaflet, & koordinat poligon 4 titik), karakteristik tanah otomatis, kondisi iklim musiman, serta sinyal ekonomi pasar (tren harga dan tingkat permintaan), **petak.in** membantu badan usaha pertanian menimbang *trade-off* secara visual, mengurangi *cognitive overload* serta risiko *oversupply*, dan menguji simulasi *what-if* sebelum keputusan tanam ditetapkan secara mandiri.

### Persona Pengguna

- **Pengguna Utama (*Primary*):** Badan usaha pertanian, pengusaha agribisnis, *farm manager*, dan pemilik lahan skala menengah–besar yang bekerja menggunakan laptop saat perencanaan, mengelola lebih dari satu blok lahan privat, dan membutuhkan sintesis data cepat (baik fokus **1 komoditas** maupun pembagian **multi-komoditas**).
- **Pengguna Sekunder (*Secondary*):** Pengurus koperasi tani modern, konsultan/analis lahan, dan investor agritech yang membutuhkan visualisasi 3D bervolume serta data tren pasar yang transparan untuk evaluasi lahan dan *due diligence*.
- **Penerima Manfaat Tidak Langsung:** Petani lapangan sebagai eksekutor yang menjalankan keputusan manajemen berdasarkan hasil ekspor **Decision Brief PDF** (bukan pengguna langsung antarmuka 3D desktop).

## Tujuan Proyek (*Goals*)

1. **Menyatukan Data Spasial, Tanah & Ekonomi Pasar:** Mengubah alamat dan batas poligon 4 titik dari peta 2D Leaflet (sinkron 2 arah dengan 4 input koordinat) menjadi diorama 3D bervolume yang memadukan profil tanah otomatis (`soil_reference_grid`), konteks musim, aturan agronomi, dan tren pasar (FR-03, FR-04).
2. **Menyediakan Sintesis Data *Decision Support*:** Menghasilkan evaluasi zonasi menggunakan penalaran multi-langkah agen AI serta skoring kesesuaian/risiko deterministik di Python tanpa memprediksi biaya Rupiah, profit, atau BEP (FR-05, FR-06).
3. **Menjaga Privasi & Isolasi Data Multi-Lahan / Multi-Pengguna:** Memproteksi ruang kerja dan riwayat simulasi melalui autentikasi riil **Clerk** (target produksi; saat ini di frontend masih memakai sesi cookie lokal sementara) serta isolasi kepemilikan lahan (`farms`) dan *cache* per `clerk_user_id` + `farm_id` di **Supabase PostGIS** (FR-01, FR-02, NFR-06).
4. **Mendukung Simulasi Risiko Cepat & Hemat Token:** Memungkinkan pengujian skenario *what-if* melalui asisten **PANDU** dalam **5–8 detik** (`< 1 detik` dan 0 token saat *cache hit* L0/L1), lengkap dengan *Quick Prompts* dinamis, *Guardrail Input* 3 lapis, serta saran alternatif komoditas saat pengguna fokus pada 1 komoditas (FR-07, NFR-02).
5. **Menjembatani Analisis Desktop ke Koordinasi Lapangan:** Menyediakan ekspor **Decision Brief PDF** (`@react-pdf/renderer`, A4 Portrait 2 halaman bertema terang dengan logo vektor dan *snapshot* 3D interaktif) tanpa blok persetujuan/tanda tangan (FR-08).
6. **Siap Demo Sebelum Tenggat:** Menyelesaikan seluruh cakupan MVP, pengujian performa (30–60 FPS), *deployment*, dan video demo cadangan sebelum **6 Januari 2027**.

## Alur Pengguna Utama (*Core User Flow*)

1. **Landing Page (`/`) & Akses Autentikasi (`/sign-in` & `/sign-up`):** Pengunjung dapat menjelajahi beranda produk (cara kerja, keunggulan, pratinjau lahan interaktif) lalu masuk melalui `/sign-in` atau melihat antarmuka pendaftaran `/sign-up` (*split layout*). Target produksi menggunakan autentikasi riil **Clerk** pada `/sign-in` tanpa tombol *guest* (saat ini frontend menggunakan cookie lokal sementara `petakin_session=active` sampai integrasi Clerk & backend aktif).
2. **Stage 1 — Setup Batas Lahan (`/dashboard`) & Galeri Lahan Tersimpan (`/dashboard/lahan`):**
   - Halaman `/dashboard` (`FarmSetupStage1`) memandu pembuatan lahan baru dengan dropdown daftar lahan tersimpan (maks. **5 lahan/akun**, diawali **1 lahan *seeded*** `farm_demo_01` di Kec. Cipanas, Kab. Cianjur):
     - Pengguna mengisi **nama lahan** dan **alamat/lokasi** → *geocoding* (`Nominatim` → `Photon` → referensi lokal) mengarahkan peta 2D Leaflet native (satelit/street).
     - Pengguna menggambar/menggeser **poligon 4 titik cembung** pada peta Leaflet atau mengetikkan langsung pada **4 input koordinat yang sinkron 2 arah**.
     - Pengguna memilih jumlah zona (`1–4`), **9 variasi *template* layout zona** (`1x1`, `1x2`, `2x1`, `1x3`, `3x1`, `1l2r`, `2x2`, `1x4`, `4x1`), serta mode komoditas (`manual` 1–4 komoditas atau `auto_suggest`).
     - Sistem mengambil elevasi (*Open-Meteo GLO-90* + relief mikro/fallback) dan menarik profil tanah otomatis (`soil_reference_grid`), lalu menyimpan lahan dan membuka Stage 2.
   - Halaman `/dashboard/lahan` (`SavedFarmsPage` + `FarmMiniDioramaPreview`) menampilkan galeri **5 slot kartu lahan tersimpan** lengkap dengan indikator kuota `X/5`, pratinjau diorama 3D (cuplikan WebGL asli dari Stage 2 atau fallback SVG isometrik 4 strata tanah), metrik ringkas, komoditas, serta aksi buka ruang kerja 3D atau hapus lahan non-seeded.
3. **Stage 2 — Ruang Kerja 3D Bervolume (`/dashboard/[farmId]`):** Lahan ditampilkan sebagai blok *low-poly* bervolume (`FarmWorkspaceStage2` + `TerrainDiorama3D`) dengan 4 pita lapisan tanah bawah permukaan, *Soil Layer Toggle*, slider *Depth Control*, **Reset Kamera**, **Isometrik**, **Tampilan Atas (2D-like)**, **Fokus Zona**, **Fullscreen**, serta 4 layer spasial (*Komoditas*, *Elevasi*, *Kelembapan*, *Drainase*).
4. **Sintesis Data (*Analyze & Plan*):** Pengguna menekan **Analyze & Plan**. Backend menjalankan graf LangGraph `backend/agent/analyze_graph.py` sambil melakukan *streaming* log langkah berpikir lewat **SSE (`fetch` POST + `ReadableStream`)**, lalu mewarnai zona, menaruh aset *low-poly* (`InstancedMesh`), dan menampilkan *warning pin* bila ada risiko (dengan simulasi deterministik lokal otomatis bila backend belum terhubung).
5. **Inspeksi Data Zona (*"Analisis Zona"*):** Pengguna mengklik zona di 3D atau selector `A/B/C/D` pada panel kanan (`ZoneInspectorPanel`) untuk meninjau gauge kesesuaian (`0–100`) & risiko (`0–100`), narasi sintesis, profil fisik & tanah (*luas, elevasi, kemiringan, tekstur, pH, bahan organik, kelembapan, drainase*), **tren harga pasar**, **tingkat permintaan**, *warning pin*, serta tombol tukar cepat ke komoditas alternatif langsung di frontend.
6. **Simulasi *What-If* Interaktif (**PANDU**):** Pengguna membuka panel slide **PANDU** (`WhatIfSimulatorPanel`), memilih **Quick Prompt** dinamis, atau mengetik skenario kontekstual. Sistem mengecek **cache L0 (Zustand) / L1 (Supabase)** terisolasi per user + lahan, menyaring input lewat **Guardrail Input** 3 lapis, lalu menerapkan **JSON *patch*** (`ScenePatch`) pada zona terdampak—termasuk **`alternative_recommendations`** dari katalog 4 komoditas bila pengguna fokus 1 komoditas atau menanyakan opsi lain.
7. **Ekspor *Decision Brief* (PDF):** Pengguna membuka modal *Ringkasan Rencana Lahan* (`DecisionBriefModal`), melengkapi judul/catatan opsional, menggunakan mode interaktif **Ambil Ulang Foto 3D** untuk memutar/zoom sudut kamera WebGL bila perlu, lalu mengunduh **Decision Brief PDF (A4 Portrait, 2 halaman, tema terang, logo vektor Petak.in)** untuk koordinasi lapangan.

## Fitur Utama (*Features*)

### Keamanan, Autentikasi & Multi-Lahan (FR-01, FR-02)

- **Autentikasi (`/sign-in` & `/sign-up`):** Target produksi adalah autentikasi riil **Clerk** (`login`, `logout`, `frontend/middleware.ts`, verifikasi JWT `sub` di FastAPI) tanpa tombol *guest*, dengan `/sign-up` sebagai *mockup* UI tanpa backend. *(Status aktual frontend: `AuthSplitLayout` dengan cookie sesi lokal sementara; integrasi Clerk masih `[PLANNED]`).*
- **Dashboard Multi-Lahan (`/dashboard` & `/dashboard/lahan`, Maks. 5 Lahan/Akun):** Diawali 1 lahan *seeded* (`farm_demo_01` — kontur DEMNAS pra-olahan *offline*), mendukung tambah lahan hingga maksimal 5 lahan (`409 Conflict` di backend bila melebihi batas), galeri 5 slot kartu dengan pratinjau diorama 3D di `/dashboard/lahan`, dan hapus lahan uji coba (`ON DELETE CASCADE`).

### Input Spasial, Tanah Otomatis & 3D Bervolume (FR-03, FR-04)

- **Alamat + 4 Titik Koordinat → Peta 2D Leaflet → PostGIS:** Pencarian alamat (*geocoding*) mengarahkan peta Leaflet (basemap Satelit & OSM); poligon 4 titik cembung (sinkron 2 arah dengan 4 input koordinat) disimpan sebagai `geometry(Polygon, 4326)` di **Supabase PostGIS**.
- **Pengambilan Karakteristik Tanah Otomatis:** *Lookup* spasial terdekat dari `soil_reference_grid` (tekstur, pH, bahan organik, kelembapan, drainase, dan 4 pita strata tanah) berdasarkan titik tengah poligon—tanpa input tanah manual.
- **3D *Low-Poly* Volumetric Diorama:** *Procedural triangular mesh* *flat-shaded* dengan dinding samping 4 lapisan tanah bertekstur *grain*, *Soil Layer Toggle*, slider *Depth Control*, `InstancedMesh` aset *low-poly* (siap slot `.glb`), preset kamera (*Reset*, *Isometrik*, *2D-like*, *Fokus Zona*, *Fullscreen*), 4 layer spasial, serta proyeksi *floating warning pins* (`low`, `medium` kuning `#F59E0B`, `high` merah `#EF4444`).
- **Preset & Template Zona Fleksibel (`1 / 2 / 3 / 4` Zona — 9 Layout):** Mendukung `1x1`, `1x2`, `2x1`, `1x3`, `3x1`, `1l2r`, `2x2`, `1x4`, dan `4x1` (`Z-A` s.d. `Z-D`) serta **`selection_mode`**: `manual` (`1–4` komoditas) atau `auto_suggest` (saran AI) dari katalog resmi 4 komoditas (`padi`, `cabai_rawit`, `jagung`, `tomat` + `kosong`).

### Agentic AI Orchestrator & Simulasi *What-If* — PANDU (FR-05, FR-06, FR-07)

- **Dua Graf LangGraph Terpisah (`backend/agent/analyze_graph.py` & `backend/agent/what_if_graph.py`):** Alur penalaran terikat (*bounded workflow*) dengan *streaming* **SSE** (`step`, `result`/`patch`/`final`, `rejected`, `error`).
- **Inspeksi Data *"Analisis Zona"*:** Menampilkan gauge kesesuaian (`0–100`), gauge risiko (`0–100`), profil fisik/tanah lengkap, tren harga pasar (`naik`/`stabil`/`turun`), tingkat permintaan (`rendah`/`sedang`/`tinggi`), `warning_pin`, serta tukar alternatif langsung tanpa panggilan API.
- **Asisten *What-If* PANDU, *Guardrail*, *Cache* & Alternatif Komoditas:** *Quick Prompts* dinamis mengikuti zona & komoditas aktif, penyaringan input 3 lapis (tolak finansial/off-topic/injection), *reuse* riwayat **L0 (Zustand) + L1 (Supabase)** terisolasi per user & lahan (0 token saat *cache hit*), tombol *Ulangi* (*force regenerate*) & *Reset*, serta kartu **`alternative_recommendations`**.

### Pelaporan & Transparansi Data (FR-08)

- **Ekspor *Decision Brief* (PDF):** Menggunakan **`@react-pdf/renderer`** (*client-side*) dalam format A4 Portrait 2 halaman bertema terang—berisi logo vektor resmi (`PetakPdfLogoMark`), *snapshot* peta WebGL *on-demand* `1200×480` (dengan mode *Ambil Ulang Foto 3D* interaktif), metrik ringkas, matriks perbandingan zona, rincian *"Kenapa Zona Ini?"*, log *What-If*, label sumber elevasi, dan *disclaimer* *Decision Support* (tanpa blok persetujuan/tanda tangan).

## Ruang Lingkup (*Scope*)

### Termasuk (*In Scope*)

- Landing page (`/`), halaman auth (`/sign-in`, `/sign-up`), target integrasi autentikasi riil **Clerk** (`login`/`logout`/proteksi rute & JWT) tanpa tombol *guest*.
- **Setup batas lahan (`/dashboard`) & Galeri Lahan Tersimpan (`/dashboard/lahan`)** (1 lahan *seeded* awal, maks. 5 lahan per akun, 5 slot kartu pratinjau 3D, hapus lahan, input alamat + 4 titik koordinat sinkron 2 arah + Leaflet native poligon 4 titik).
- **Supabase (PostgreSQL + PostGIS vektor)** berisi `farms`, `zones`, `soil_reference_grid`, `agronomy_rules`, `market_trends`, `what_if_cache`, dan opsional `saved_scenarios`, lengkap dengan `supabase/reset_seed.sql` dan **3 snapshot *fallback* JSON** di `frontend/lib/fallback/demoFallbacks.ts`.
- Elevasi *hybrid* (*DEMNAS offline* untuk *seed* + **Open-Meteo GLO-90** + relief mikro/fallback untuk lahan baru) → *lookup* tanah otomatis.
- **3D *low-poly* bervolume** (`/dashboard/[farmId]`) dengan 4 pita lapisan tanah, *toggle*, *Depth Control*, `InstancedMesh`, preset kamera, 9 layout zona (`1–4` zona, `Z-A`–`Z-D`), dan katalog resmi 4 komoditas (`padi`, `cabai_rawit`, `jagung`, `tomat` + `kosong`).
- FastAPI (*Zero-GDAL* di produksi) + 2 graf LangGraph + Google Gemini + **SSE streaming** + **Guardrail 3 lapis** + **cache L0/L1** + alternatif komoditas saat *What-If* (**PANDU**).
- **Ekspor *Decision Brief* PDF** (`@react-pdf/renderer`, A4 Portrait 2 halaman *light mode*, logo vektor `PetakPdfLogoMark`, & fitur ambil ulang foto 3D).

### Tidak Termasuk (*Out of Scope*)

- Prediksi finansial dan operasional kaku: Rupiah, estimasi modal/biaya per hektare, proyeksi profit, estimasi panen kuantitatif, jadwal tanam harian (HST), maupun *Break-Even Point* (BEP).
- Backend registrasi akun baru dari `/sign-up`, tombol *guest*, *Forgot Password*, verifikasi email manual, OAuth sosial, atau RBAC multi-anggota tim.
- Dokumen/blok persetujuan tanda tangan (*Approval Sign-Off*) pada PDF.
- Pemrosesan raster *on-the-fly* berat di Docker produksi (`GDAL`/`Rasterio`/`GeoPandas`), `postgis_raster`, REST API SoilGrids *live*, sensor IoT langsung, atau *scraping* harga *e-commerce*.
- Poligon gambar bebas cekung/berlubang, preset zona `6` atau `9`, dan katalog di luar 4 komoditas resmi MVP.
- Aplikasi mobile *native* dan kolaborasi multi-user via WebSocket.

## Kriteria Keberhasilan (*Success Criteria*)

1. Pengunjung dapat menjelajahi landing page (`/`), melihat halaman `/sign-up`, *login* dengan akun demo Clerk di `/sign-in`, melihat **1 lahan *seeded*** di `/dashboard` & `/dashboard/lahan`, menambah lahan baru hingga **maks. 5 lahan**, dan menghapus lahan uji coba (FR-01, FR-02, NFR-06).
2. Input nama lahan + alamat + poligon 4 titik Leaflet (sinkron 4 input koordinat) tersimpan ke PostGIS, menarik profil tanah otomatis dari `soil_reference_grid`, dan merender **3D *low-poly* bervolume** (`1–4` zona, 9 layout) pada **30–60 FPS** di laptop standar (FR-03, FR-04, NFR-01, NFR-05).
3. Menekan **Analyze & Plan** (mode `manual` 1–4 komoditas maupun `auto_suggest`) mengalirkan log **SSE** dan memperbarui 3D dalam **5–8 detik** tanpa *rendering crash* (FR-05, NFR-02, NFR-03).
4. Simulasi **What-If (PANDU)** mengembalikan **0 token (`< 1 detik`)** pada *prompt* berulang milik user & lahan yang sama, menolak input di luar konteks/finansial lewat **Guardrail 3 lapis**, terisolasi penuh antar-user & antar-lahan, serta mampu menyarankan komoditas alternatif dari katalog 4 saat user fokus 1 komoditas (FR-07, NFR-06).
5. Klik zona menampilkan profil fisik/tanah, tren harga, permintaan, skor kesesuaian, risiko, dan `warning_pin`; serta **Decision Brief PDF** 2 halaman dapat diunduh dengan rapi tanpa elemen prediksi finansial atau blok persetujuan (FR-06, FR-08, NFR-04).
6. Pengujian *end-to-end*, *deployment* (Vercel + Docker), *pitch deck* (beserta kredensial akun demo), dan video demo cadangan selesai sebelum **6 Januari 2027**.
