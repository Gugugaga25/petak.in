# petak.in

## Ringkasan Produk

**petak.in** adalah platform *Spatial Decision Intelligence* berbasis web untuk tema lomba *"Agentic AI dalam Digital Economy"* yang menggabungkan **3D Volumetric Low-Poly Terrain Diorama** dengan **Agentic AI Orchestrator**. Filosofi utama aplikasi ini adalah ***Decision Support* (pendukung keputusan)**—bukan memandu, menyuruh, atau mengambil alih keputusan. Dengan menyatukan input lokasi sederhana (alamat & poligon 4 titik), karakteristik tanah otomatis, kondisi iklim musiman, serta sinyal ekonomi pasar (tren harga dan tingkat permintaan), **petak.in** membantu badan usaha pertanian menimbang *trade-off* secara visual, mengurangi *cognitive overload* serta risiko *oversupply*, dan menguji simulasi *what-if* sebelum keputusan tanam ditetapkan secara mandiri.

### Persona Pengguna

- **Pengguna Utama (*Primary*):** Badan usaha pertanian, pengusaha agribisnis, *farm manager*, dan pemilik lahan skala menengah–besar yang bekerja menggunakan laptop saat perencanaan, mengelola lebih dari satu blok lahan privat, dan membutuhkan sintesis data cepat (baik fokus **1 komoditas** maupun pembagian **multi-komoditas**).
- **Pengguna Sekunder (*Secondary*):** Pengurus koperasi tani modern, konsultan/analis lahan, dan investor agritech yang membutuhkan visualisasi 3D bervolume serta data tren pasar yang transparan untuk evaluasi lahan dan *due diligence*.
- **Penerima Manfaat Tidak Langsung:** Petani lapangan sebagai eksekutor yang menjalankan keputusan manajemen berdasarkan hasil ekspor **Decision Brief PDF** (bukan pengguna langsung antarmuka 3D desktop).

## Tujuan Proyek (*Goals*)

1. **Menyatukan Data Spasial, Tanah & Ekonomi Pasar:** Mengubah alamat dan batas poligon 4 titik dari peta 2D Leaflet menjadi diorama 3D bervolume yang memadukan profil tanah otomatis (`soil_reference_grid`), konteks musim, aturan agronomi, dan tren pasar (FR-03, FR-04).
2. **Menyediakan Sintesis Data *Decision Support*:** Menghasilkan evaluasi zonasi menggunakan penalaran multi-langkah agen AI serta skoring kesesuaian/risiko deterministik di Python tanpa memprediksi biaya Rupiah, profit, atau BEP (FR-05, FR-06).
3. **Menjaga Privasi & Isolasi Data Multi-Lahan / Multi-Pengguna:** Memproteksi ruang kerja dan riwayat simulasi melalui autentikasi riil **Clerk** serta isolasi kepemilikan lahan (`farms`) dan *cache* per `clerk_user_id` + `farm_id` di **Supabase PostGIS** (FR-01, FR-02, NFR-06).
4. **Mendukung Simulasi Risiko Cepat & Hemat Token:** Memungkinkan pengujian skenario *what-if* dalam **5–8 detik** (`< 1 detik` dan 0 token saat *cache hit* L0/L1), lengkap dengan *Quick Prompts* dinamis, *Guardrail Input* 3 lapis, serta saran alternatif komoditas saat pengguna fokus pada 1 komoditas (FR-07, NFR-02).
5. **Menjembatani Analisis Desktop ke Koordinasi Lapangan:** Menyediakan ekspor **Decision Brief PDF** (`@react-pdf/renderer`, A4 Portrait 2 halaman bertema terang) tanpa blok persetujuan/tanda tangan (FR-08).
6. **Siap Demo Sebelum Tenggat:** Menyelesaikan seluruh cakupan MVP, pengujian performa (30–60 FPS), *deployment*, dan video demo cadangan sebelum **6 Januari 2027**.

## Alur Pengguna Utama (*Core User Flow*)

1. **Akses Awal (`/register` Mockup atau `/sign-in` Clerk):** Pengunjung dapat melihat halaman mockup registrasi badan usaha (tampilan UI utuh tanpa backend dan dilengkapi *shortcut* ke Login) atau langsung *login* melalui Clerk menggunakan kredensial akun demo yang tersedia.
2. **Dashboard Multi-Lahan (Maks. 5 Lahan/Akun):** Setelah *login*, pengguna melihat daftar lahan miliknya yang diawali dengan **1 lahan *seeded*** siap pakai, beserta opsi membuka lahan, menghapus lahan uji coba, atau menambahkan lahan baru.
3. **Tambah Lahan Baru (Alamat → Peta Leaflet → Tanah Otomatis):** Pengguna cukup mengisi **nama lahan** dan **alamat/lokasi** → sistem melakukan *geocoding* ke koordinat (`lat, lon`) dan mengarahkan peta 2D Leaflet ke lokasi tersebut → pengguna menggambar **poligon 4 titik (*rectangle*/quad cembung)** → sistem menyimpan poligon ke **Supabase PostGIS**, mengambil data elevasi (*Open-Meteo GLO-90* + relief mikro), dan **agen otomatis menarik karakteristik tanah** terdekat dari `soil_reference_grid`.
4. **Eksplorasi 3D Bervolume & Pengaturan Zona/Komoditas:** Lahan ditampilkan sebagai blok *low-poly* bervolume dengan 4 pita lapisan tanah bawah permukaan, *Soil Layer Toggle*, slider *Depth Control*, **Reset Kamera**, dan **Tampilan Atas (2D-like)**. Pengguna memilih **preset zona (`1`, `2`, `3`, atau `4` zona)** dan **mode komoditas** (`manual` 1–4 komoditas atau `auto_suggest` saran AI).
5. **Sintesis Data (*Analyze & Plan*):** Pengguna menekan **Analyze & Plan**. Backend menjalankan graf LangGraph `backend/agent/analyze_graph.py` sambil melakukan *streaming* log langkah berpikir lewat **SSE (`fetch` POST + `ReadableStream`)**, lalu mewarnai zona, menaruh aset *low-poly* (`InstancedMesh`), dan menampilkan `warning_pin` bila ada risiko.
6. **Inspeksi Data Zona (*"Kenapa Zona Ini?"*):** Pengguna mengklik salah satu zona (`Z-A`–`Z-D`) untuk meninjau sintesis narasi, karakteristik fisik & tanah (*luas, elevasi, kemiringan, tekstur, pH, bahan organik, kelembapan, drainase*), **tren harga pasar**, **tingkat permintaan**, **skor kesesuaian (`0–100`)**, **skor risiko (`0–100`)**, dan detail peringatan risiko.
7. **Simulasi *What-If* Interaktif:** Pengguna memilih **Quick Prompt** dinamis atau mengetik kendala kontekstual. Backend mengecek **cache L0/L1 terisolasi per `clerk_user_id` + `farm_id`**, menyaring input lewat **Guardrail Input** 3 lapis, lalu mengirim **JSON *patch*** (`ScenePatch`) untuk memperbarui zona terdampak—termasuk **`alternative_recommendations`** dari katalog 4 komoditas bila pengguna sedang fokus 1 komoditas dan menanyakan kendala/opsi lain.
8. **Ekspor *Decision Brief* (PDF):** Pengguna menekan **Export Decision Brief**, melengkapi judul/catatan opsional pada modal pratinjau, lalu mengunduh file PDF **A4 Portrait (2 halaman, tema terang)** untuk rapat manajemen dan koordinasi lapangan.

## Fitur Utama (*Features*)

### Keamanan, Autentikasi & Multi-Lahan (FR-01, FR-02)

- **Autentikasi Riil (Clerk) & Mockup Registrasi (`/register`):** Mendukung `login`, `logout`, dan proteksi rute (*middleware*) Next.js serta verifikasi JWT `sub` di FastAPI—tanpa tombol *guest*. Rute `/register` menampilkan antarmuka registrasi utuh tanpa backend (tanpa label "simulasi") beserta *shortcut* menuju halaman Login.
- **Dashboard Multi-Lahan (Maks. 5 Lahan/Akun):** Setiap `clerk_user_id` diawali 1 lahan *seeded* (kontur DEMNAS pra-olahan *offline*), dapat menambah lahan baru hingga maksimal 5 lahan (`409 Conflict` di backend bila melebihi batas), dan dapat menghapus lahan uji coba (`ON DELETE CASCADE`).

### Input Spasial, Tanah Otomatis & 3D Bervolume (FR-03, FR-04)

- **Alamat → Peta 2D Leaflet (Poligon 4 Titik) → PostGIS:** Pencarian alamat (*geocoding*) mengarahkan peta Leaflet; poligon 4 titik disimpan sebagai `geometry(Polygon, 4326)` di **Supabase PostGIS**.
- **Pengambilan Karakteristik Tanah Otomatis:** Agen menjalankan *lookup* spasial terdekat dari tabel `soil_reference_grid` (tekstur, pH, bahan organik, kelembapan, drainase, dan 4 pita strata tanah) berdasarkan titik tengah poligon—tanpa mengharuskan pengguna mengisi kondisi tanah manual.
- **3D *Low-Poly* Volumetric Diorama:** *Procedural triangular mesh* *flat-shaded* dengan dinding samping 4 lapisan tanah, *Soil Layer Toggle*, slider *Depth Control*, `InstancedMesh` aset *low-poly*, tombol **Reset Kamera** & **Tampilan Atas (2D-like)**, serta `<Html>` *floating warning pins* (`low`, `medium` kuning `#F59E0B`, `high` merah `#EF4444`).
- **Preset Zona Fleksibel (`1 / 2 / 3 / 4` Zona):** Mendukung `1x1` (zona utuh), `1x2`, `1x3`, dan `2x2` (`Z-A` s.d. `Z-D`) serta pilihan **`selection_mode`**: `manual` (`1–4` komoditas) atau `auto_suggest` (saran AI) dari katalog tetap 4 komoditas (`padi`, `cabai_rawit`, `jagung`, `tomat`).

### Agentic AI Orchestrator & Simulasi *What-If* (FR-05, FR-06, FR-07)

- **Dua Graf LangGraph Terpisah (`backend/agent/analyze_graph.py` & `backend/agent/what_if_graph.py`):** Alur penalaran terikat (*bounded workflow*) dengan *streaming* **SSE** (`step`, `patch`, `final`, `rejected`, `error`).
- **Inspeksi Data *"Kenapa Zona Ini?"*:** Menampilkan profil fisik/tanah lengkap, tren harga pasar (`naik`/`stabil`/`turun`), tingkat permintaan (`rendah`/`sedang`/`tinggi`), skor kesesuaian (`0–100`), dan skor risiko (`0–100`).
- **Simulasi *What-If*, *Guardrail*, *Cache* & Alternatif Komoditas:** *Quick Prompts* dinamis yang mengikuti jumlah zona & komoditas aktif, penyaringan input 3 lapis, *reuse* riwayat **L0 (Zustand) + L1 (Supabase)** terisolasi per user & lahan (0 token LLM saat *cache hit*), serta dukungan menyarankan alternatif dari katalog 4 komoditas ketika pengguna fokus 1 komoditas.

### Pelaporan & Transparansi Data (FR-08)

- **Ekspor *Decision Brief* (PDF):** Menggunakan **`@react-pdf/renderer`** (*client-side*, dengan `react-to-print` sebagai *fallback*) dalam format A4 Portrait 2 halaman bertema terang—berisi snapshot peta WebGL *on-demand*, matriks perbandingan zona, detail profil tanah & `warning_pin`, log *What-If*, label sumber elevasi, dan *disclaimer* *Decision Support* (tanpa blok persetujuan/tanda tangan).

## Ruang Lingkup (*Scope*)

### Termasuk (*In Scope*)

- Autentikasi riil **Clerk** (`login`/`logout`/proteksi rute & JWT) tanpa tombol *guest*, ditambah halaman *mockup* UI **`/register`** tanpa backend.
- **Dashboard multi-lahan** (1 lahan *seeded* awal, maks. 5 lahan per akun, fitur hapus lahan).
- **Supabase (PostgreSQL + PostGIS vektor)** berisi `farms`, `zones`, `soil_reference_grid`, `agronomy_rules`, `market_trends`, `what_if_cache`, dan opsional `saved_scenarios`, lengkap dengan `supabase/reset_seed.sql` dan **2–3 file *fallback* JSON** di `frontend/lib/fallback/`.
- Input **nama lahan + alamat** → *geocoding* → **Leaflet poligon 4 titik** → elevasi *hybrid* (*DEMNAS offline* untuk *seed* + **Open-Meteo GLO-90** + relief mikro/fallback untuk lahan baru) → *lookup* tanah otomatis.
- **3D *low-poly* bervolume** (4 pita lapisan tanah, *toggle*, *Depth Control*, `InstancedMesh`, **Reset Kamera / 2D-like**) dengan preset **`1 / 2 / 3 / 4` zona** (`Z-A`–`Z-D`) dan pilihan fokus **`1–4` komoditas** (`padi`, `cabai_rawit`, `jagung`, `tomat`).
- FastAPI (*Zero-GDAL* di produksi) + 2 graf LangGraph + Google Gemini + **SSE streaming** + **Guardrail 3 lapis** + **cache L0/L1** + alternatif komoditas saat *What-If*.
- **Ekspor *Decision Brief* PDF** (`@react-pdf/renderer`, A4 Portrait 2 halaman *light mode*).

### Tidak Termasuk (*Out of Scope*)

- Prediksi finansial dan operasional kaku: Rupiah, estimasi modal/biaya per hektare, proyeksi profit, estimasi panen kuantitatif, jadwal tanam harian, maupun *Break-Even Point* (BEP).
- Backend registrasi dari `/register`, tombol *guest*, *Forgot Password*, verifikasi email manual, OAuth sosial, atau RBAC multi-anggota tim.
- Dokumen/blok persetujuan tanda tangan (*Approval Sign-Off*) pada PDF.
- Pemrosesan raster *on-the-fly* berat di Docker produksi (`GDAL`/`Rasterio`/`GeoPandas`), `postgis_raster`, REST API SoilGrids *live*, sensor IoT langsung, atau *scraping* harga *e-commerce*.
- Poligon gambar bebas cekung/berlubang, preset zona `6` atau `9`, dan katalog di luar 4 komoditas MVP.
- Aplikasi mobile *native* dan kolaborasi multi-user via WebSocket.

## Kriteria Keberhasilan (*Success Criteria*)

1. Pengunjung dapat melihat *mockup* `/register`, *login* dengan akun demo Clerk, melihat **1 lahan *seeded*** di *dashboard*, menambah lahan baru hingga **maks. 5 lahan**, dan menghapus lahan uji coba (FR-01, FR-02, NFR-06).
2. Input nama lahan + alamat → poligon 4 titik Leaflet tersimpan ke PostGIS, menarik profil tanah otomatis dari `soil_reference_grid`, dan merender **3D *low-poly* bervolume** (`1/2/3/4` zona) pada **30–60 FPS** di laptop standar (FR-03, FR-04, NFR-01, NFR-05).
3. Menekan **Analyze & Plan** (mode `manual` 1–4 komoditas maupun `auto_suggest`) mengalirkan log **SSE** dan memperbarui 3D dalam **5–8 detik** tanpa *rendering crash* (FR-05, NFR-02, NFR-03).
4. Simulasi **What-If** mengembalikan **0 token (`< 1 detik`)** pada *prompt* berulang milik user & lahan yang sama, menolak input di luar konteks lewat **Guardrail 3 lapis**, terisolasi penuh antar-user & antar-lahan, serta mampu menyarankan komoditas alternatif dari katalog 4 saat user fokus 1 komoditas (FR-07, NFR-06).
5. Klik zona menampilkan profil fisik/tanah, tren harga, permintaan, skor kesesuaian, risiko, dan `warning_pin`; serta **Decision Brief PDF** 2 halaman dapat diunduh dengan rapi tanpa elemen prediksi finansial atau blok persetujuan (FR-06, FR-08, NFR-04).
6. Pengujian *end-to-end*, *deployment* (Vercel + Docker), *pitch deck* (beserta kredensial akun demo), dan video demo cadangan selesai sebelum **6 Januari 2027**.