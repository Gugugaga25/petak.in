# Konteks UI (`context/ui_context.md`)

Versi 3.0 · 24 Desember 2026 · Acuan: `context/project_overview.md`, `context/architecture.md`, & `context/code_standards.md`

> **Status Desain (WIP — Menunggu Tim UI/UX):** Tema warna keseluruhan (apakah akhir nantinya *light mode* hangat seperti referensi mockup diorama 3D atau *dark mode*) dan tata letak pasti panel AI **masih dalam pengembangan oleh tim UI/UX Designer**. Satu-satunya komponen visual yang sudah **terkunci** adalah **gaya 3D lahan (*low-poly volumetric diorama*)**. Gunakan catatan *inline* `<!-- ADJUST: ... -->` sebagai penanda titik perubahan yang aman tanpa merusak kontrak data, alur Leaflet → 3D, atau performa WebGL.

## Tema (*Theme*)

<!-- ADJUST: Tema global aplikasi web belum dikunci final oleh tim UI/UX. Referensi terbaru mengarah ke Light Mode hangat minimalis agar selaras dengan diorama tanah natural dan PDF Decision Brief, tetapi token CSS di bawah tetap dibuat abstrak agar mudah diganti tanpa mengubah komponen. -->

* **Ruang Kerja Web:** Menggunakan CSS custom properties terpusat (`--bg-base`, `--bg-surface`, `--bg-elevated`, `--text-primary`, `--text-muted`, `--accent-primary`, `--border-default`). Hindari penulisan kode *hex* langsung di komponen UI.
* **Panduan Performa WebGL (NFR-01):** Batasi penggunaan efek `backdrop-blur` hanya pada chip/HUD kecil agar laptop desktop standar dengan GPU terintegrasi tetap berjalan stabil pada **30–60 FPS**.
* **Pengecualian Cetak PDF:** Dokumen ekspor **Decision Brief** (`@react-pdf/renderer`, A4 Portrait, 2 halaman) **terkunci menggunakan palet *light mode* cetak** (`#FFFFFF` latar, `#111827` teks, `#059669` aksen) untuk keterbacaan lapangan dan penghematan tinta.

## Warna & Token (*Colors*)

Semua komponen web wajib memakai token variabel CSS. Pengecualian hanya berlaku untuk:
1. Nilai dinamis `color_hex` dari kontrak `SceneState` / `ScenePatch` untuk material zona 3D dan *badge* legenda komoditas.
2. Palet cetak terang di dalam `frontend/components/brief/`.
3. Warna natural 4 pita lapisan tanah pada *Side Wall* diorama 3D.

<!-- ADJUST: Perbarui nilai hex di tabel ini setelah tim UI/UX mengunci palet akhir (Light Mode hangat vs Dark Mode). -->

| Peran (*Role*) | Variabel CSS | Nilai Sementara (Referensi *Light Diorama*) |
| --- | --- | --- |
| Latar halaman | `--bg-base` | `#F6F5F0` |
| Permukaan kartu (*Surface*) | `--bg-surface` | `#FFFFFF` |
| Permukaan terangkat (*Elevated*) | `--bg-elevated` | `#EFECE6` |
| Teks utama | `--text-primary` | `#18201B` |
| Teks sekunder (*Muted*) | `--text-muted` | `#5F6F65` |
| Aksen utama | `--accent-primary` | `#059669` |
| Garis batas (*Border*) | `--border-default` | `#DDDAD2` |
| Peringatan (`medium` pin, `45–69`) | `--state-warning` | `#F59E0B` |
| Risiko tinggi (`high` pin, `70–100`) | `--state-error` | `#EF4444` |
| Aman (`low` pin, `0–24`) | `--state-success` | `#22C55E` |

## Tipografi (*Typography*)

<!-- ADJUST: Nama font dapat disesuaikan dengan pilihan final tim UI/UX, namun pastikan tetap ada 1 font sans-serif untuk UI dan 1 font monospace (tabular-nums) untuk angka & log. -->

| Peran | Font | Variabel |
| --- | --- | --- |
| Teks antarmuka | Geist Sans | `--font-sans` |
| Skor / koordinat / elevasi / log SSE | Geist Mono | `--font-mono` |

Gunakan `--font-mono` dengan `tabular-nums` untuk `suitability_score` (`0–100`), `risk_score` (`0–100`), `area_hectares`, `elevation_avg` (`mdpl`), `slope_deg`, `ph_level`, `organic_matter_pct`, `moisture_level`, `drainage_score`, koordinat poligon, dan log streaming SSE. **Jangan pernah** menampilkan metrik Rupiah, modal, profit, atau BEP.

## Sudut Membulat & Ikon (*Radius & Icons*)

* **Border Radius:** `rounded-md` untuk *badge*/chip kecil, `rounded-xl` untuk kartu & panel konteks, `rounded-2xl` untuk modal & bingkai kanvas 3D/peta.
* **Ikon:** **Lucide React** (*stroke-based* saja, `strokeWidth={1.75}`). Ukuran standar: `h-4 w-4` untuk indikator inline, kontrol kamera, dan langkah reasoning; `h-5 w-5` untuk tombol utama dan header panel.

## Pustaka Komponen & Status Umpan Balik

Menggunakan **`shadcn/ui`** di atas Tailwind CSS (`frontend/components/ui/` — direktori yang dilindungi).

Status umpan balik wajib:
* **Skeleton Loaders:** Saat memuat daftar lahan, profil tanah otomatis, atau *terrain* 3D.
* **Step Loaders:** Menampilkan progres streaming **SSE** (`event: step`) secara langsung di dalam **Agent Reasoning Log**.
* **Cache Badge:** Badge ringkas pada respons *What-If* hasil cache (`Dari Riwayat • 0 Token` untuk L0/L1, `Riwayat Intent • Hemat Sintesis` untuk L2) disertai tombol **`Regenerate`**.
* **Kartu Penolakan Guardrail:** Pesan inline informatif dan tenang ketika `event: rejected` / `OFF_TOPIC` dikembalikan.
* **Banner Fallback:** Banner eksplisit saat `event: error` menawarkan snapshot **fallback JSON** simulasi.
* **Label Transparansi Sumber Data:** Wajib menampilkan badge **`Skenario Validasi/Simulasi`** serta keterangan sumber elevasi (`DEMNAS ~8 m (pra-olahan)` untuk lahan demo, atau `Copernicus GLO-90 / Open-Meteo • Relief mikro dari kondisi lahan` untuk lahan baru).

## Pola Tata Letak (*Layout Patterns*)

<!-- ADJUST: Tata letak, proporsi lebar kolom, dan penempatan panel AI (apakah panel samping kanan permanen, drawer yang bisa dilipat, atau floating card) akan mengikuti hasil akhir tim UI/UX Designer. Daftar di bawah adalah kebutuhan fungsional UI minimum per halaman. -->

### 1. Halaman Autentikasi (`/sign-in` & `/register`)
* **`/sign-in` (Clerk):** Halaman login terpusat yang menampilkan komponen `<SignIn />` dari Clerk, *tagline* **petak.in**, dan tanpa tombol *guest*/*bypass*.
* **`/register` (Mockup UI Only):** Halaman registrasi badan usaha utuh (nama lengkap, nama badan usaha, jabatan, email, no. HP, password) **tanpa fungsi backend**, **tanpa label "simulasi"**, dan dilengkapi tombol *shortcut* menuju `/sign-in`.

### 2. Dashboard Multi-Lahan (`/dashboard`)
* Menampilkan daftar lahan privat milik `clerk_user_id` (diawali **1 lahan *seeded*** siap pakai).
* Menampilkan indikator kuota lahan (mis. `1 / 5 lahan`), tombol **`+ Tambah Lahan`** (dinonaktifkan jika sudah mencapai batas 5), tombol buka ruang kerja 3D, dan opsi hapus lahan.

### 3. Halaman Tambah Lahan Baru (`/farms/new`)
* **Form Ringkas (Nama & Alamat):** Hanya meminta **Nama Lahan** dan **Alamat/Lokasi** (tanpa input manual pH/tekstur/kelembapan tanah). Tombol *Cari* / `Enter` melakukan *geocoding* ke `lat, lon` dan mengarahkan peta.
* **Peta 2D Leaflet (`ssr: false`):** Menampilkan lokasi hasil *geocoding* tempat pengguna menggambar **poligon 4 titik (`rectangle`/quad cembung)**.
* **Ringkasan Profil Tanah Otomatis (*Read-Only*):** Setelah poligon terbentuk, tampilkan kartu hasil *lookup* otomatis dari `soil_reference_grid` (tekstur, pH, bahan organik, kelembapan, drainase, estimasi luas) agar pengguna bisa memverifikasi sebelum masuk ke ruang kerja 3D.

### 4. Ruang Kerja 3D Diorama Bervolume (`/farms/[id]`)
* **Tampilan 3D Terkunci (*Low-Poly Volumetric Diorama*):**
  * Blok *terrain* segitiga *flat-shaded* mengikuti kontur elevasi.
  * Dinding samping bervolume (**4 pita lapisan tanah** cokelat–krem) + tutup bawah datar.
  * Warna zona natural (hijau, kuning, oranye, hijau tua) yang berubah dinamis sesuai komoditas/layer.
  * Penanda titik `<Html>` berkontras tinggi di tengah setiap zona aktif (`Z-A` s.d. `Z-D`) dengan *severity warning pin* (`low`, `medium` amber `#F59E0B`, `high` merah `#EF4444`).
* **Kontrol Wajib di Area 3D:**
  * *Soil Layer Toggle* (tampilkan/sembunyikan lapisan tanah).
  * Slider *Depth Control* (mengatur kedalaman potongan volume).
  * Preset kamera: **`Reset Kamera`** dan **`Tampilan Atas (2D-like)`**.
  * *Layer toggles* spasial (elevasi, kelembapan, drainase) dan legenda warna komoditas (`color_hex`).
* **Panel Konfigurasi & AI *(Posisi Mengikuti Tim UI/UX)*:**
  * **Filter Jumlah Zona:** Preset **`1` (`1×1`), `2` (`1×2`), `3` (`1×3`), dan `4` (`2×2`) zona**.
  * **Pemilih Mode Komoditas:** `manual` (fokus `1–4` komoditas) atau `auto_suggest` (saran AI) dari 4 komoditas MVP (`padi`, `cabai_rawit`, `jagung`, `tomat`).
  * **Tombol Utama `Analyze & Plan`** + **Agent Reasoning Log** (streaming SSE).
  * **Zone Inspector (*"Kenapa Zona Ini?"*):** Menampilkan narasi sintesis, profil fisik/tanah (*luas, elevasi, kemiringan, tekstur, pH, bahan organik, kelembapan, drainase*), **tren harga pasar**, **tingkat permintaan**, **skor kesesuaian (`0–100`)**, **skor risiko (`0–100`)**, `warning_pin`, serta *disclaimer* ***Decision Support***.
  * **What-If Chat:** Deretan **Quick Prompts dinamis** (menyesuaikan jumlah zona & komoditas aktif), input teks kontekstual, badge cache hemat token, tombol **`Regenerate`**, serta kartu **`Rekomendasi Alternatif`** jika agen menyarankan opsi komoditas lain saat fokus 1 komoditas.
  * **Top Bar / Header:** Identitas **petak.in**, badge **`Skenario Validasi/Simulasi`**, tombol **`Export Decision Brief`**, dan `<UserButton />` dari Clerk.

### 5. Modal Ekspor *Decision Brief* (PDF)
* Overlay terpusat menampilkan ringkasan metadata lahan, input opsional judul/catatan rapat, opsi *toggle* snapshot WebGL & riwayat *What-If*, serta tombol **`Download PDF`** (murni dokumen **Decision Brief**, tanpa blok persetujuan/tanda tangan).