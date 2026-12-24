# Progress Tracker (`context/progress_tracker.md`)

Versi 3.0 · 24 Desember 2026 · Tenggat: **Sebelum 6 Januari 2027**

## Status Saat Ini (*Current State*)

* **Fase Aktif:** **Fase 1 (M1 Final + Kontrak Data & Skema SQL)** — Sinkronisasi seluruh 6 file konteks spesifikasi (`context/*.md`) v3.0 selesai pada 24 Desember 2026.
* **Status Implementasi Kode:** Siap masuk ke tahap *coding* (Setup kontrak `backend/schemas/scene.py`/`frontend/types/scene.ts`, migrasi PostGIS Supabase, Clerk `/sign-in` + *mockup* `/register`, dan fondasi FastAPI *Zero-GDAL*).
* **Bloker / Ketergantungan Tim:** Desain visual & penempatan final panel AI masih dikerjakan oleh **UI/UX Designer**; aset *low-poly* `.glb` modular dikerjakan oleh **3D Designer**. Komponen logika dibangun terpisah agar tidak memblokir jadwal.

## Peta Jalan & Milestone (24 Des 2026 – 5 Jan 2027)

### Fase 1: Kontrak, Fondasi Data & Auth (24 – 26 Des 2026) — *[Sedang Berjalan]*

* [x] Finalisasi cakupan MVP v3.0 pasca-sinkronisasi tim (terdokumentasi di 6 file `context/*.md`)
* [x] Perbarui 6 file konteks ke v3.0 (`context/project_overview.md`, `context/architecture.md` + API Contracts, `context/code_standards.md`, `context/ai_workflow_rules.md`, `context/ui_context.md`, `context/progress_tracker.md`)
* [x] Penyesuaian **ERD v3.0** (Supabase + PostGIS vektor, `soil_reference_grid`, `what_if_cache` terisolasi, *composite FK*)
* [ ] Bekukan kontrak `backend/schemas/scene.py` dan `frontend/types/scene.ts` (`frontend/types/brief.ts`)
* [ ] Jalankan migrasi SQL **Supabase PostGIS** (`supabase/migrations/001_init_postgis.sql`) termasuk RLS, *composite FK* `(farm_id, clerk_user_id)`, dan indeks GiST
* [ ] Siapkan `scripts/preprocess_demnas.py` (*offline* lokal) serta `supabase/seed.sql` (**1 lahan demo *seeded*** DEMNAS ~8 m + `soil_reference_grid` + `agronomy_rules` + `market_trends`) & `supabase/reset_seed.sql`
* [ ] Setup proyek Next.js + **Clerk** (`/sign-in` nyata, tanpa tombol *guest*) + halaman *mockup* **`/register`** (UI-only tanpa backend) + `frontend/middleware.ts`
* [ ] Setup `frontend/lib/fallback/` (2–3 file **fallback JSON** tervalidasi Pydantic)

### Fase 2: Peta Leaflet → 3D Bervolume & Core Agentic AI (27 – 30 Des 2026)

* [ ] Bangun **Dashboard Multi-Lahan** (`/dashboard`) — tampil 1 lahan *seeded*, kuota maks. **5 lahan/akun** (`409 Conflict` di backend), dan fitur hapus lahan (`ON DELETE CASCADE`)
* [ ] Bangun halaman **Tambah Lahan Baru** (`/farms/new`): input **nama lahan + alamat** → *geocoding* (Nominatim submit / Photon) → **Leaflet 2D poligon 4 titik** (`ssr: false`)
* [ ] Implementasikan endpoint backend `POST /farms`, `GET /farms`, `GET /farms/{farm_id}`, `DELETE /farms/{farm_id}` (simpan PostGIS + *lookup* otomatis `soil_reference_grid` + **Open-Meteo Elevation GLO-90** + *fallback* relief mikro)
* [ ] Bangun generator **3D *Low-Poly* Volumetric Diorama** (`R3F`): *flat-shaded triangular mesh*, dinding samping **4 pita lapisan tanah**, tutup bawah, *Soil Layer Toggle*, slider *Depth Control*, **Reset Kamera**, **Tampilan Atas (2D-like)**, dan `<Html>` *warning pins*
* [ ] Implementasikan filter **preset zona `1 / 2 / 3 / 4`** (`1x1`, `1x2`, `1x3`, `2x2`) dan pemilih **`selection_mode`** (`manual` 1–4 komoditas / `auto_suggest`)
* [ ] Implementasikan `backend/tools/scoring.py` (deterministik, ambang `warning_pin` kuning `#F59E0B` & merah `#EF4444`) dan `backend/tools/guardrail.py` (3 lapis)
* [ ] Bangun **`backend/agent/analyze_graph.py`** (SSE streaming `step`, `result`/`patch`, `final`, `error`)
* [ ] Bangun **`backend/agent/what_if_graph.py`** + **`backend/tools/what_if_cache.py`** (L0 Zustand + L1 Supabase, opsional L2 *intent signature*, dukungan **`alternative_recommendations`** saat fokus 1 komoditas)

### Fase 3: Integrasi UI Final, Aset 3D & Export PDF (31 Des 2026 – 2 Jan 2027)

* [ ] Pasang desain visual & tata letak panel final dari tim **UI/UX Designer** ke token `context/ui_context.md`
* [ ] Pasang aset *low-poly* `.glb` modular dari tim **3D Designer** menggunakan `THREE.InstancedMesh`
* [ ] Implementasikan **Quick Prompts dinamis** (menyesuaikan jumlah zona aktif & komoditas terpilih) serta tombol `Regenerate`
* [ ] Bangun modal & template **Decision Brief PDF** via **`@react-pdf/renderer`** (A4 Portrait 2 halaman *light mode*, *snapshot* WebGL *on-demand*, tanpa blok persetujuan/tanda tangan)
* [ ] Tambahkan label transparansi sumber data (`DEMNAS ~8 m (pra-olahan)` vs. `Copernicus GLO-90 / Open-Meteo`) dan *disclaimer* *Decision Support*

### Fase 4: Pengujian, Stabilisasi & Persiapan Demo (3 – 5 Jan 2027)

* [ ] **Uji Isolasi Multi-User & Multi-Lahan (`ISO-01` s.d. `ISO-04`):** pastikan data & cache User A/Lahan A tidak pernah bocor ke User B/Lahan B, dan `resetStore()` membersihkan cache L0 saat *logout*
* [ ] **Uji Performa 3D:** pastikan stabil **30–60 FPS** di laptop desktop standar
* [ ] **Uji Ketahanan Demo:** uji *Guardrail* 3 lapis (`OFF_TOPIC`, prediksi finansial), *cache hit* 0 token (`< 1 detik`), serta *fallback* JSON saat LLM *timeout*
* [ ] *Deployment* produksi: **Vercel** (Frontend) + **Docker FastAPI *Zero-GDAL*** (Railway/Render/HF Spaces)
* [ ] Jalankan `supabase/reset_seed.sql` untuk merapikan data akun demo, finalisasi *pitch deck*, dan rekam video cadangan demo sebelum **6 Januari 2027**

## Log Keputusan Arsitektur (*Decision Log*)

| Tanggal | Keputusan | Alasan |
| --- | --- | --- |
| 24 Des 2026 | **Registrasi `/register` = Mockup UI saja**, autentikasi riil hanya **Login (Clerk)** | Memangkas risiko & beban backend manajemen akun baru menjelang tenggat 6 Jan 2027. |
| 24 Des 2026 | **PDF murni *Decision Brief*** (tanpa blok *Approval Sign-Off* / tanda tangan) | Fokus produk adalah sintesis data pendukung keputusan, bukan sistem persetujuan administratif. |
| 24 Des 2026 | **Multi-lahan maks. 5 lahan/akun** (diawali 1 lahan *seeded*) | Menunjukkan skalabilitas untuk badan usaha pertanian dengan tetap menjaga batas demo yang aman. |
| 24 Des 2026 | **Arsitektur GIS *Hybrid Zero-GDAL*** (*DEMNAS offline* untuk *seed* + *Open-Meteo GLO-90* JSON untuk lahan baru) | Menghindari bengkak/error *build* Docker `GDAL`/`Rasterio` dan keterbatasan `postgis_raster` di Supabase. |
| 24 Des 2026 | **Profil tanah otomatis dari `soil_reference_grid` (PostGIS)** | Pengguna cukup input nama & alamat; menghindari risiko API publik SoilGrids REST yang sedang *paused*. |
| 24 Des 2026 | **Preset zona `1 / 2 / 3 / 4`** & **fokus `1–4` komoditas / `auto_suggest`** | Fleksibel untuk bisnis tunggal maupun multi-komoditas tanpa kompleksitas poligon zona bebas. |
| 24 Des 2026 | **What-If boleh menyarankan alternatif** dari katalog 4 saat fokus 1 komoditas | Memberi nilai *Decision Support* nyata ketika komoditas utama terkendala iklim/risiko. |
| 24 Des 2026 | **Cuaca & harga pasar tetap *baseline* musiman + *mock/seeded*** | Tidak melanggar batasan non-finansial (tanpa Rupiah, modal, profit, atau BEP). |

## Pertanyaan Terbuka (*Open Questions*)

* [ ] **Prioritas Cache L2 (`intent_signature`):** Apakah cukup mengunci **L0 + L1 exact match** di Fase 2 terlebih dahulu, lalu mengaktifkan L2 di Fase 3 jika waktu tersisa?
* [ ] **Detail Desain Final UI/UX:** Menunggu penyerahan tema warna final (*light* vs. *dark*) dan posisi panel *drawer* AI dari tim UI/UX Designer.
* [ ] **Wilayah Sampel `supabase/seed.sql`:** Mengunci koordinat 1 wilayah pertanian demo spesifik (mis. dataran menengah Banten / Jawa Barat) untuk dipotong dari file GeoTIFF DEMNAS lokal via `scripts/preprocess_demnas.py`.