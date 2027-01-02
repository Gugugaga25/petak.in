# Konteks UI (`context/ui_context.md`)

Versi 3.2 · 2 Januari 2027 · Disinkronkan dengan implementasi desain final `frontend/` (`globals.css`, `layout.tsx`, & komponen dashboard)

> **Status Desain:** Desain visual final telah diterapkan oleh tim Frontend menggunakan tema **Light Mode hijau-krem organik** (`Plus Jakarta Sans` + `Geist Mono`, Tailwind CSS v4 kustom + Lucide React, tanpa `shadcn/ui`). Gaya 3D lahan (**low-poly volumetric diorama**) terkunci bersama kontrol glassmorphic ringan dan panel slide asisten **PANDU**.

## Tema (*Theme*)

* **Ruang Kerja Web:** Menggunakan *Light Mode* hijau-krem organik berbasis CSS custom properties di `frontend/app/globals.css` sehingga selaras antara Landing Page, Stage 1 Leaflet, Diorama 3D Stage 2, dan dokumen cetak PDF *Decision Brief*.
* **Panduan Performa WebGL (NFR-01):** Efek `backdrop-blur` dibatasi pada kontrol HUD kecil dan modal agar laptop standar dengan GPU terintegrasi tetap stabil pada **30–60 FPS**. Saat panel **PANDU** terbuka/tertutup, lebar kanvas 3D dijaga stabil (`stableCanvasWidth`) agar tidak memicu *WebGL resize lag*.
* **Pengecualian Cetak PDF:** Dokumen ekspor **Decision Brief** (`@react-pdf/renderer`, A4 Portrait, 2 halaman) **terkunci menggunakan palet *light mode* cetak** (`#FFFFFF` latar, `#111827` teks, `#325711` aksen hijau primer, `#E19F15` aksen titik).

## Warna & Token (`frontend/app/globals.css`)

Pengecualian penulisan warna *hex* langsung hanya berlaku untuk:
1. Nilai dinamis `color_hex` dari kontrak `SceneState` / `ScenePatch` (`CROP_COLORS`).
2. Palet cetak terang di `frontend/components/brief/DecisionBriefDocument.tsx`.
3. Warna natural 4 pita lapisan tanah pada *Side Wall* diorama 3D (`#6B4E2E`, `#8C663E`, `#A88459`, `#C4A882`).

| Peran (*Role*) | Variabel CSS (`globals.css`) | Nilai Aktual |
| --- | --- | --- |
| Latar dasar | `--bg-base` | `#F2F5ED` |
| Permukaan halaman | `--surface` | `#FAFBF7` |
| Permukaan terangkat | `--surface-elevated` | `#EEF3E6` |
| Permukaan kartu | `--card-surface` | `#FFFFFF` |
| Teks utama | `--on-bg-base` / `--on-surface` | `#1D2C11` |
| Teks sekunder (*Muted*) | `--text-muted` | `#58654E` |
| Aksen primer (hijau tua) | `--primary` / `--primary-hover` | `#2D5512` / `#23430D` |
| Teks di atas primer | `--on-primary` | `#FAFBF7` |
| Garis batas (*Outline*) | `--outline` | `#E3E9DC` |
| Peringatan (`medium`, skor risiko `45–69`) | `--warning` | `#E9A20D` (pin 3D: `#F59E0B`) |
| Risiko tinggi (`high`, skor risiko `70–100`) | `--error` | `#B65A1C` (pin 3D: `#EF4444`) |
| Aman / Rendah (skor risiko `0–44`) | `--success` | `#2D5512` (indikator: `#84CC16` / `#22C55E`) |

**Skala Ambang Skor Risiko & Kesesuaian (Tersinkronisasi dengan `lib/api/agent.ts` & `ZoneInspectorPanel.tsx`):**
- **Risiko (`risk_score` 0–100):** `0–44` = **Rendah**, `45–69` = **Sedang** (*warning pin* `medium`), `70–100` = **Tinggi** (*warning pin* `high`).
- **Kesesuaian (`suitability_score` 0–100):** `≥ 82` Sangat Sesuai, `70–81` Sesuai, `55–69` Cukup Sesuai, `40–54` Kurang Sesuai, `< 40` Berisiko Tinggi.

> **Catatan Audit Token:** `globals.css` baris 23 masih menyimpan variabel `--crop-kedelai: #9BA61F` yang dipakai oleh `InteractiveLandPreview.tsx` di landing page. Di luar landing page (seluruh dashboard), katalog warna mengikuti `CROP_COLORS` resmi (`padi`, `cabai_rawit`, `jagung`, `tomat`, `kosong`).

## Tipografi (`frontend/app/layout.tsx`)

| Peran | Font | Variabel |
| --- | --- | --- |
| Teks antarmuka | **Plus Jakarta Sans** (`400–800`) | `--font-plus-jakarta-sans` (`--font-sans`) |
| Skor / koordinat / elevasi / log | **Geist Mono** | `--font-geist-mono` (`--font-mono`) |

Gunakan `tabular-nums` (dan `--font-mono` pada koordinat/revisi) untuk `suitability_score`, `risk_score`, `area_hectares`, `elevation_avg` (`mdpl`), `slope_deg`, `ph_level`, `organic_matter_pct`, `drainage_score`, dan koordinat poligon. **Jangan pernah** menampilkan metrik Rupiah, modal, profit, atau BEP.

## Sudut Membulat, Scroll & Ikon

* **Border Radius:** `rounded-full` untuk tombol CTA/pill/tab, `rounded-xl`/`rounded-2xl` untuk kartu & modal, `rounded-3xl` untuk panel utama (*Analisis Zona*, *PANDU*, dan viewport 3D).
* **Scroll & Animasi:** `Lenis` (`SmoothScrollProvider`) pada halaman publik; kelas `.panel-scroll` & `data-lenis-prevent` pada kontainer scroll internal (peta, modal, riwayat chat PANDU); animasi `.animate-auth-fade-slide` dan `.animate-analyze-glow` (menghormati `prefers-reduced-motion`).
* **Ikon:** **Lucide React** (`strokeWidth={1.75}` pada modal/header) + ilustrasi SVG komoditas kustom di `frontend/components/icons/CropBadgeIcon.tsx`.

## Status Umpan Balik Wajib

* **Loading & Step Loaders:** Indikator `Loader2` saat memuat Leaflet, membangkitkan diorama 3D, dan menampilkan langkah streaming SSE pada tombol *Analyze & Plan* maupun chat **PANDU**.
* **Cache Badge:** Badge **`Dari Riwayat · 0 Token`** untuk *cache hit* L0/L1 disertai tombol **`Ulangi`** (*force regenerate*) dan tombol **`Reset`** (ketika `revision > 1`).
* **Kartu Penolakan Guardrail:** Kartu amber inline (*"Di Luar Cakupan Simulasi"*) ketika input ditolak guardrail (topik non-agribisnis atau permintaan finansial/Rupiah/BEP).
* **Banner Fallback & Error:** Pesan error inline dengan opsi fallback saat analisis gagal/timeout.
* **Label Transparansi Sumber Data:** Badge `Skenario Validasi/Simulasi`, keterangan sumber elevasi (`DEMNAS ~8 m (pra-olahan)` vs. `Copernicus GLO-90 / Open-Meteo` vs. `Estimasi Relief Mikro (Fallback Lokal)`), dan *disclaimer* *Decision Support*.

## Pola Tata Letak Aktual (*Layout Patterns*)

### 1. Landing Page (`/`)
* Navbar *sticky* dengan tautan seksi (*Beranda*, *Cara Kerja*, *Keunggulan*, *Peta Lahan*, *Untuk Siapa*, *Kontak*) dan CTA ke `/sign-in` / `/sign-up`.
* Hero dengan latar sawah aerial, alur kerja 3 tahap, pratinjau lahan interaktif (`InteractiveLandPreview`), segmen pengguna, dan footer.

### 2. Halaman Autentikasi (`/sign-in` & `/sign-up`)
* Menggunakan **AuthSplitLayout** (`frontend/components/auth/AuthSplitLayout.tsx`): panel kiri menampilkan kontur topografi SVG, proposisi nilai, & ilustrasi `/terrain-isometric.png`; panel kanan berisi toggle tab *Daftar Akun Baru* / *Masuk* dan formulir.
* Target produksi: panel `/sign-in` menggunakan komponen `<SignIn />` Clerk tanpa tombol *guest*, sedangkan `/sign-up` tetap UI-only mockup.

### 3. Stage 1 — Setup Batas Lahan (`/dashboard`)
* Diimplementasikan dalam `FarmSetupStage1.tsx`:
  * **Header & Menu Akun:** Tombol cepat `Isi Data Demo` dan dropdown menu akun kanan atas berisi pratinjau daftar lahan tersimpan (`X/5`), tautan ke `/dashboard/lahan` (*Lihat Semua Lahan (5 Slot)*), dan tombol `Logout`.
  * **Form Setup Lahan Baru:** Input Nama Lahan, pencarian Alamat (*geocoding* + deteksi GPS opsional), serta **4 input koordinat titik sudut** yang tersinkronisasi 2 arah dengan poligon Leaflet.
  * **Peta 2D Leaflet Native (`FarmPolygonMap`, `ssr: false`):** Toggle basemap Satelit / Peta Jalan OSM, 4 *vertex marker* geser, kontrol zoom/fit/reset/pindah ke tengah peta, serta badge ringkas tiap zona.
  * **Konfigurasi Zona & Komoditas:** Pemilih jumlah zona (`1–4`), **9 *template* layout zona** dengan pratinjau SVG (`1x1`, `1x2`, `2x1`, `1x3`, `3x1`, `1l2r`, `2x2`, `1x4`, `4x1`), mode `manual` (1–4 komoditas) / `auto_suggest`, dan ringkasan profil tanah otomatis (*read-only*).

### 4. Galeri Lahan Tersimpan (`/dashboard/lahan`)
* Diimplementasikan dalam `SavedFarmsPage.tsx` + `FarmMiniDioramaPreview.tsx`:
  * **Header & Indikator Kuota 5 Slot:** Bar visual 5 segmen slot terpakai (`X/5`) dan tombol CTA `+ Tambah Lahan Baru` menuju `/dashboard` (nonaktif saat kuota `5/5` penuh).
  * **Grid 5 Kartu Slot (`grid-cols-1 md:grid-cols-2 xl:grid-cols-3`):** Menampilkan kartu lahan terisi dan kartu slot kosong bertanda garis putus-putus hingga total 5 slot.
  * **Pratinjau 3D Kartu (`FarmMiniDioramaPreview`):** Menampilkan cuplikan WebGL asli (`snapshotsByFarm`) jika lahan sudah pernah dibuka/dianalisis di Stage 2, atau diorama isometrik SVG bervolume 4 strata tanah yang dihitung dari poligon riil & 9 layout zona.
  * **Metrik & Aksi Kartu:** Luas (Ha), rentang elevasi (mdpl), kesesuaian/lereng, badge komoditas (`CropBadgeIcon`), badge risiko, tombol `Buka Ruang Kerja 3D`, serta hapus lahan non-seeded dengan konfirmasi 2 langkah.

### 5. Stage 2 — Ruang Kerja 3D Diorama Bervolume (`/dashboard/[farmId]`)
* Diimplementasikan dalam `FarmWorkspaceStage2.tsx` dengan tata letak 2 kolom + kolom ke-3 slide (*PANDU*):
  * **Header Minimalis:** Logo Petak.in dan menu akun kanan atas berisi tautan ke **Lahan Tersimpan (`/dashboard/lahan`)** dengan badge kuota `X/5`, **Setup Lahan Baru (`/dashboard`)**, dan **Logout** (`resetStore()`).
  * **Kolom Kiri — Viewport 3D (`TerrainDiorama3D`):**
    * Tab 4 layer spasial (*Komoditas*, *Elevasi*, *Kelembapan*, *Drainase*) + legenda warna dinamis.
    * Kontrol glassmorphic: *Soil Layer Toggle*, slider *Depth Control*, preset kamera (*Reset*, *Isometrik*, *2D-like*), *Fullscreen*, kompas, dan tombol utama **`Mulai Analisis`** (berubah menjadi tombol bulat saat panel PANDU terbuka).
    * Banner mengambang mode **Ambil Ulang Foto 3D** (`isRetakingSnapshot`) saat user ingin memutar/zoom sudut kamera sebelum mengunduh PDF.
    * Blok terrain *low-poly* bervolume 4 strata + `InstancedMesh` tanaman + label/warning pin terproyeksi.
  * **Kolom Kanan — Panel *Analisis Zona* (`ZoneInspectorPanel`):**
    * Header hijau tua (`#2D5512`), selector cepat zona `A / B / C / D`, pill kategori risiko, dan popover ringkasan cuaca/pasar.
    * Gauge radial *Kesesuaian* & *Risiko*, kartu komoditas utama (`CropBadgeIcon`), tren pasar & permintaan, detail profil fisik/tanah yang dapat dilipat, *warning pin*, kartu alternatif horizontal (klik untuk tukar langsung di FE), serta tombol **`Export Decision Brief`**.
  * **Kolom 3 (Slide-in) & Tombol Mengambang — Asisten *What-If* **PANDU** (`WhatIfSimulatorPanel`):**
    * Tombol pemicu bulat mengambang di sudut kanan bawah; saat dibuka menggeser halus tanpa merusak ukuran kanvas WebGL.
    * Berisi *Topik Cepat* (*Quick Prompts* dinamis), riwayat diskusi dengan badge cache & tombol *Ulangi*/*Reset*, kartu `Alternatif untuk <Zona>`, dan input chat bebas.

### 6. Modal Ekspor *Decision Brief* (`DecisionBriefModal`)
* Overlay terpusat menampilkan 4 kartu metrik hijau pastel tegas (`#DFECD0` — Luas, Kesesuaian rata-rata, Risiko rata-rata, Perlu perhatian), pratinjau *snapshot* 3D `1200×480` + tombol **`Ambil ulang`** (membuka mode kamera 3D interaktif), input judul & catatan lapangan, checkbox sertakan 3D & riwayat simulasi, tabel perbandingan zona dengan header hijau gelap (`#2D5512`), serta tombol **`Unduh PDF`** (`@react-pdf/renderer`, A4 Portrait 2 halaman dengan logo vektor `PetakPdfLogoMark`, tanpa tombol `.md` dan tanpa blok tanda tangan).
