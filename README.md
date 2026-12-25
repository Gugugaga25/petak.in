# petak.in

> **Spatial Decision Intelligence** berbasis **3D Digital Twin** & **Agentic AI Orchestrator** untuk perencanaan tanam presisi.

**petak.in** adalah platform web pendukung keputusan (*Decision Support*) untuk tema lomba *"Agentic AI dalam Digital Economy"*. Aplikasi ini menyatukan data fisik lahan (elevasi, kelembapan, drainase) dengan sinyal ekonomi pasar (tren harga grosir dan tingkat permintaan) ke dalam *viewport* 3D interaktif agar pengambil keputusan dapat menimbang *trade-off* secara visual, menjalankan simulasi *what-if*, dan mengurangi risiko *oversupply* sebelum menentukan rencana tanam secara mandiri.

> **Filosofi Produk:** *Decision Support* — membantu analisis berbasis data, **bukan** memprediksi biaya Rupiah, profit, estimasi panen kuantitatif, jadwal tanam kaku, atau titik impas (*Break-Even Point* / BEP).

---

## Fitur Utama

### Saat Ini Tersedia di Repository (`frontend/`)
- **Landing Page & Branding:** Halaman utama *Petak.in — Spatial Decision Twin* dengan pratinjau lahan interaktif (`InteractiveLandPreview`) dan navigasi *smooth scroll* (Lenis).
- **Antarmuka Autentikasi:** Halaman `/sign-in` dan `/sign-up` dengan tata letak *split layout* (`AuthSplitLayout`).

### Cakupan MVP & Arsitektur yang Direncanakan
- **Autentikasi & Isolasi Data:** Login riil via **Clerk** (`login`/`logout`, middleware, verifikasi JWT di FastAPI) dengan isolasi kepemilikan lahan dan cache per `clerk_user_id` di **Supabase**.
- **3D Digital Twin Interaktif:** Model topografi `10 × 10` unit terbagi menjadi 4 kuadran zona (`Z-A` s.d. `Z-D`) dengan React Three Fiber (`THREE.InstancedMesh`), *layer* spasial (elevasi, kelembapan, drainase), *floating warning pins*, serta tombol *Reset Kamera* & *Tampilan Atas (2D-like)*.
- **Agentic AI Orchestrator (SSE Streaming):** Dua graf LangGraph terpisah (`analyze_graph.py` dan `what_if_graph.py`) berbasis Google Gemini API yang mengalirkan log penalaran via **SSE (`fetch` POST + `ReadableStream`)**.
- **Inspeksi Data Zona (*"Kenapa Zona Ini?"*):** Sintesis tren harga pasar (`naik`/`stabil`/`turun`), tingkat permintaan (`rendah`/`sedang`/`tinggi`), skor kesesuaian (`0–100`), skor risiko (`0–100`), dan opsi alternatif komoditas.
- **Simulasi *What-If*:** Mendukung *Quick Prompts*, *Guardrail Input* 3 lapis, dan cache terisolasi per user (`L0` Zustand + `L1` Supabase) tanpa mengubah data master.
- **Ekspor *Decision Brief* (PDF):** Dokumen A4 Portrait 2 halaman bertema terang menggunakan `@react-pdf/renderer` (dengan *fallback* `react-to-print`) lengkap dengan snapshot peta lahan dan label `Skenario Validasi/Simulasi`.

---

## Arsitektur & Tech Stack

| Layer | Teknologi | Status |
| --- | --- | --- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide React, Lenis | Aktif di `frontend/` |
| **3D Viewport & State** | Three.js / React Three Fiber, `@react-three/drei`, Zustand | Direncanakan |
| **PDF Export** | `@react-pdf/renderer` (*fallback:* `react-to-print`) | Direncanakan |
| **Auth** | Clerk (JWT verification via JWKS) | Direncanakan |
| **Backend API** | FastAPI (Python), Pydantic, SSE (`StreamingResponse`) | Direncanakan |
| **Agentic AI** | LangGraph / LangChain + Google Gemini API | Direncanakan |
| **Database** | Supabase (PostgreSQL + RLS) | Direncanakan |

---

## Struktur Proyek

```text
petak.in/
├── context/                          # Dokumentasi produk, arsitektur & kontrak API
│   ├── project_overview.md           # Overview, persona, fitur, scope & kriteria sukses
│   ├── architecture.md               # Arsitektur sistem, stack & invarians
│   ├── API_Contracts_petak_in.md     # Kontrak REST API, SSE & skema Pydantic
│   ├── code_standards.md             # Standar penulisan kode
│   ├── ui_context.md                 # Konteks UI & desain
│   ├── ai_workflow_rules.md          # Aturan alur kerja pengembangan
│   └── progress_tracker.md           # Pelacak progres & keputusan arsitektur
├── frontend/                         # Aplikasi Next.js (App Router)
│   ├── app/
│   │   ├── (auth)/                   # Halaman autentikasi (sign-in, sign-up)
│   │   ├── globals.css               # Konfigurasi gaya global Tailwind CSS v4
│   │   ├── layout.tsx                # Root layout & SmoothScrollProvider
│   │   └── page.tsx                  # Landing page
│   ├── components/
│   │   ├── auth/AuthSplitLayout.tsx  # Layout split untuk halaman auth
│   │   ├── InteractiveLandPreview.tsx
│   │   ├── PetakLogo.tsx
│   │   └── SmoothScrollProvider.tsx
│   ├── public/                       # Aset statis (gambar, ikon, logo SVG)
│   └── package.json
└── README.md
```

> Folder `backend/` (FastAPI + LangGraph) dan `supabase/` (migrasi SQL, RLS, `seed.sql`) dirancang pada dokumen [architecture.md](context/architecture.md) dan akan ditambahkan sesuai jadwal pengembangan MVP.

---

## Menjalankan Proyek Secara Lokal (Frontend)

### Prasyarat
- **Node.js** (direkomendasikan v20+ LTS)
- **npm** (atau package manager kompatibel seperti pnpm/yarn/bun)

### Langkah Instalasi

1. Masuk ke direktori `frontend`:
   ```bash
   cd frontend
   ```
2. Pasang dependensi:
   ```bash
   npm install
   ```
3. Jalankan *development server*:
   ```bash
   npm run dev
   ```
4. Buka [http://localhost:3000](http://localhost:3000) di browser.

### Perintah yang Tersedia (`frontend/`)

| Perintah | Deskripsi |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan Next.js |
| `npm run build` | Membuild aplikasi untuk produksi |
| `npm run start` | Menjalankan hasil build produksi |
| `npm run lint` | Menjalankan pemeriksaan ESLint |

---

## Ringkasan Kontrak API

Base URL backend yang dirancang: `/api/v1` (seluruh endpoint terproteksi memerlukan header `Authorization: Bearer <Clerk session token>`).

| Method | Endpoint | Auth | Deskripsi |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Cek status layanan |
| `GET` | `/farms` | Token | Daftar lahan milik pengguna |
| `GET` | `/farms/{farm_id}` | Token | Detail lahan, zona (`Z-A`–`Z-D`), dan `heightmap_url` |
| `POST` | `/farms/{farm_id}/analyze` | Token | Menjalankan *Analyze & Plan* (SSE stream) |
| `POST` | `/farms/{farm_id}/what-if` | Token | Menjalankan simulasi *What-If* (SSE stream) |

Detail skema data (`SceneState`, `SceneResponse`, `ScenePatch`, `ZoneState`, `WarningPin`) dan kode error tersedia lengkap di [API_Contracts_petak_in.md](context/API_Contracts_petak_in.md).

---

## Target Pengembangan

- **Target Selesai MVP & Demo:** Sebelum **6 Januari 2027**
- Lihat progres dan daftar tugas terbaru di [progress_tracker.md](context/progress_tracker.md).

---

## Dokumentasi Referensi

- [Project Overview](context/project_overview.md)
- [Architecture Context](context/architecture.md)
- [REST API Contracts](context/API_Contracts_petak_in.md)
- [Progress Tracker](context/progress_tracker.md)
- [Code Standards](context/code_standards.md)
