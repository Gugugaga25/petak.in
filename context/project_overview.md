# petak.in

## Overview

**petak.in** adalah platform *Spatial Decision Intelligence* berbasis web untuk tema lomba *"Agentic AI dalam Digital Economy"* yang menggabungkan **3D Digital Twin topografi lahan** dengan **Agentic AI Orchestrator**. Filosofi utama aplikasi ini adalah ***Decision Support* (pendukung keputusan)**—bukan memandu, menyuruh, atau mengambil alih keputusan. Dengan menyatukan data fisik lahan (elevasi, kelembapan, drainase) dan sinyal ekonomi pasar (tren harga grosir dan tingkat permintaan), **petak.in** membantu pengambil keputusan menimbang *trade-off* secara visual, mengurangi *cognitive overload* serta risiko *oversupply*, dan menjalankan simulasi *what-if* sebelum keputusan tanam ditetapkan secara mandiri.

### User Personas

- **Primary Users:** Pengusaha agribisnis, *farm manager*, dan pemilik lahan skala menengah–besar yang terbiasa bekerja dengan laptop saat rapat perencanaan, mengelola beberapa blok lahan, dan memiliki data bisnis privat yang dilindungi akses *login*.
- **Secondary Users:** Pengurus koperasi tani modern, konsultan/analis lahan, dan investor agritech yang membutuhkan gambaran spasial 3D serta data tren pasar untuk evaluasi lahan dan *due diligence*.
- **Indirect Beneficiaries:** Petani lapangan sebagai eksekutor yang menjalankan keputusan manajemen berdasarkan hasil ekspor *Decision Brief* (bukan pengguna langsung antarmuka 3D desktop).

## Goals

1. **Menyatukan Data Spasial & Ekonomi Pasar:** Menerjemahkan data kontur lahan (*heightmap*/DEM), konteks cuaca simulasi, aturan agronomi, dan tren pasar ke dalam satu *viewport* 3D interaktif (FR-02, FR-03).
2. **Menyediakan Sintesis Data *Decision Support*:** Menghasilkan opsi zonasi berbasis data menggunakan penalaran multi-langkah agen AI serta skoring kesesuaian/risiko deterministik tanpa memprediksi biaya Rupiah, profit, atau BEP (FR-04, FR-05, FR-06).
3. **Menjaga Privasi & Isolasi Data Antar-Pengguna:** Memproteksi ruang kerja dan riwayat simulasi melalui autentikasi riil **Clerk** serta isolasi kepemilikan lahan dan cache per `clerk_user_id` di **Supabase** (FR-01, NFR-06).
4. **Mendukung Simulasi Risiko yang Cepat & Hemat Token:** Memungkinkan pengujian skenario *what-if* dengan respons **5–8 detik** (atau `< 1 detik` saat *cache hit* riwayat L0/L1), lengkap dengan *Quick Prompts* dan *Guardrail Input* (FR-07, NFR-02).
5. **Menjembatani Analisis Desktop ke Koordinasi Lapangan:** Menyediakan ekspor **Decision Brief** berformat PDF (`@react-pdf/renderer`, A4 Portrait 2 halaman *print-friendly*) yang memuat snapshot peta lahan, matriks data, dan catatan lapangan (FR-08).
6. **Siap Demo Sebelum Tenggat:** Menyelesaikan seluruh cakupan MVP, pengujian performa (30–60 FPS), *deployment*, dan video demo cadangan sebelum **6 Januari 2027**.

## Core User Flow

1. **Autentikasi Riil (Clerk):** Pengguna masuk ke **petak.in** menggunakan kredensial akun riil melalui Clerk (saat demo menggunakan akun demo yang sudah di-*seed* di database, tanpa tombol *guest*).
2. **Eksplorasi Lahan 3D:** Pengguna masuk ke ruang kerja *Bento Grid*, meninjau 4 kuadran zona lahan (`Z-A` s.d. `Z-D`), mengaktifkan/mematikan *layer* spasial (elevasi, kelembapan, drainase), dan mengatur sudut pandang termasuk tombol **Reset Kamera** dan **Tampilan Atas (2D-like)**.
3. **Sintesis Data (*Analyze & Plan*):** Pengguna menekan **Analyze & Plan**. Backend menjalankan graf LangGraph `analyze_graph.py` sambil melakukan *streaming* log langkah berpikir lewat **SSE (`fetch` POST + `ReadableStream`)**, lalu mewarnai zona, menempatkan aset tanaman *low-poly* (`InstancedMesh`), dan menampilkan `warning_pin` bila ada risiko.
4. **Inspeksi Data Zona (*"Kenapa Zona Ini?"*):** Pengguna mengklik salah satu zona (`Z-A`–`Z-D`) untuk membaca sintesis data: **tren harga pasar**, **tingkat permintaan**, **skor kesesuaian lahan (`0–100`)**, **skor risiko (`0–100`)**, serta detail peringatan (*warning pin* jika ada).
5. **Simulasi *What-If* Interaktif:** Pengguna memilih **Quick Prompt** atau mengetik skenario kontekstual (mis. *"Ubah Zona B menjadi Cabai Rawit"* atau *"Simulasikan kemarau maju 1 bulan"*). Backend mengecek **cache L0/L1 terisolasi per user**, menyaring input lewat **Guardrail Input** 3 lapis, lalu mengirim **JSON *patch*** untuk memperbarui zona terdampak tanpa menimpa data master di Supabase.
6. **Ekspor *Decision Brief* (PDF):** Pengguna menekan **Export Decision Brief**, melengkapi judul skenario/opsi snapshot peta lahan di modal pratinjau, lalu mengunduh file PDF **A4 Portrait (2 halaman, tema terang)** untuk rapat manajemen dan koordinasi lapangan.

## Features

### Keamanan, Autentikasi & Data (FR-01)

- **Autentikasi Riil dengan Clerk:** Mendukung `login`, `logout`, dan proteksi rute (*middleware*) Next.js serta verifikasi JWT di FastAPI—tanpa tombol *guest*.
- **Isolasi Data & Cache Per User:** Kepemilikan lahan (`farms`), skenario, dan tabel `what_if_cache` (L1/L2) terikat pada `clerk_user_id` sehingga histori *prompt* User A tidak pernah terbaca oleh User B.

### 3D Digital Twin & Navigasi Spasial (FR-02, FR-03, FR-05)

- **Model Topografi 3D Interaktif:** `PlaneGeometry` `10 × 10` unit terbagi menjadi 4 kuadran zona (`Z-A` lereng atas s.d. `Z-D` dataran landai) dengan kontrol orbit, zoom, pan, serta tombol **Reset Kamera** dan **Tampilan Atas (2D-like)**.
- **Layer Visualisasi Spasial:** Filter visual *toggleable* untuk elevasi, tingkat kelembapan tanah, dan estimasi drainase.
- **Pemetaan Opsi Zonasi & *Warning Pins*:** Pewarnaan zona dinamis dengan animasi *lerping*, aset tanaman *low-poly* via `THREE.InstancedMesh`, serta `<Html>` *floating warning pins* (`low`, `medium` kuning `#F59E0B`, `high` merah `#EF4444`).

### Agentic AI Orchestrator & Simulasi *What-If* (FR-04, FR-06, FR-07)

- **Dua Graf LangGraph Terpisah (`analyze_graph.py` & `what_if_graph.py`):** Alur penalaran terikat (*bounded workflow*) dengan *streaming* **SSE** (`step`, `patch`, `final`, `rejected`, `error`).
- **Inspeksi Data *"Kenapa Zona Ini?"*:** Panel perbandingan berbasis data tren harga pasar (`naik`/`stabil`/`turun`), tingkat permintaan (`rendah`/`sedang`/`tinggi`), skor kesesuaian (`0–100`), dan skor risiko (`0–100`).
- **Simulasi *What-If* dengan *Quick Prompts*, *Guardrail* & *Cache*:** 5 *Quick Prompts* siap pakai, penyaringan input 3 lapis (menolak topik luar agribisnis, *prompt injection*, dan pertanyaan finansial/BEP), serta *reuse* riwayat **L0 (Zustand) + L1 (Supabase)** untuk menghemat token LLM.

### Pelaporan & Transparansi Data (FR-08)

- **Ekspor *Decision Brief* (PDF):** Menggunakan `@react-pdf/renderer` (*client-side*, dengan `react-to-print` sebagai *fallback*) dalam format A4 Portrait 2 halaman bertema terang—mencakup snapshot peta lahan *on-demand*, matriks perbandingan zona, detail *warning pin*, log *What-If*, serta area catatan koordinasi lapangan.
- **Label Transparansi & *Disclaimer*:** Semua tampilan analisis dan PDF mencantumkan label **`Skenario Validasi/Simulasi`** dan *disclaimer* *Decision Support*.

## Scope

### In Scope

- Autentikasi riil **Clerk** (`login`, `logout`, proteksi rute/JWT) tanpa tombol *guest*.
- Database **Supabase (PostgreSQL)** berisi data *seeded* realistis, skrip *reset/re-seed*, serta **2–3 file *fallback* JSON** tervalidasi di *frontend*.
- 1 model topografi 3D statis dengan 4 zona (`Z-A`–`Z-D`), layer spasial, tombol **Reset Kamera / Tampilan Atas (2D-like)**, dan `InstancedMesh` tanaman *low-poly*.
- FastAPI + LangGraph (2 graf terpisah) + Google Gemini API dengan validasi Pydantic ketat, **SSE streaming**, *Quick Prompts*, **Guardrail Input**, dan cache *What-If* L0/L1 terisolasi per user.
- Skoring kesesuaian, risiko, dan ambang `warning_pin` deterministik di Python (tanpa prediksi finansial).
- Ekspor **Decision Brief** berformat PDF (`@react-pdf/renderer`, A4 Portrait 2 halaman *light mode*).

### Out of Scope

- Prediksi finansial dan operasional kaku: estimasi modal/biaya Rupiah, proyeksi profit, estimasi panen kuantitatif, jadwal tanam mendetail, maupun titik impas (*Break-Even Point* / BEP).
- Tombol *guest* / *bypass login*.
- Fitur auth sekunder: *Register* publik, *Forgot Password*, verifikasi email manual, OAuth sosial, atau manajemen RBAC kompleks.
- Integrasi data eksternal *real-time*: sensor IoT langsung, *streaming* citra satelit, *upload* file DEM kustom oleh pengguna, atau *scraping* *e-commerce* langsung.
- Aplikasi mobile *native* dan kolaborasi *real-time* multi-user via WebSocket.

## Success Criteria

1. Pengguna dapat *login* dengan akun demo via **Clerk** dan mengakses *viewport* 3D (`Z-A`–`Z-D`) pada **30–60 FPS** di laptop desktop standar tanpa plugin (FR-01, FR-02, NFR-01, NFR-05).
2. Menekan **Analyze & Plan** mengalirkan log penalaran via **SSE** dan memperbarui seluruh zona 3D dalam **5–8 detik** tanpa *rendering crash* (FR-04, FR-05, NFR-02, NFR-03).
3. Simulasi *What-If* menerapkan `ScenePatch` secara *real-time* tanpa merusak data master Supabase, menolak input di luar konteks lewat **Guardrail Input**, serta mengembalikan hasil **0 token (`< 1 detik`)** pada *prompt* berulang milik user & kondisi yang sama (FR-07, NFR-06).
4. Histori dan cache *What-If* terisolasi penuh antar-akun (User A tidak pernah membaca cache milik User B, termasuk saat berganti akun di browser yang sama).
5. Klik zona menampilkan sintesis data lengkap (tren harga, permintaan, skor kesesuaian, risiko, dan `warning_pin`), dan **Decision Brief** PDF 2 halaman dapat diunduh dengan rapi (FR-06, FR-08).
6. Pengujian *end-to-end*, *deployment* (Vercel + Docker), *pitch deck* (beserta kredensial akun demo), dan video demo cadangan selesai sebelum **6 Januari 2027**.