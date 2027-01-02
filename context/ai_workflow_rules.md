# Aturan Alur Kerja AI (`context/ai_workflow_rules.md`)

Versi 3.2 · 2 Januari 2027 · Acuan: `context/project_overview.md`, `context/architecture.md`, & `context/code_standards.md`

## Pendekatan (*Approach*)

Bangun **petak.in** secara bertahap menggunakan alur kerja *spec-driven* dan *contract-first*. Seluruh file konteks (`context/project_overview.md`, `context/architecture.md`, `context/code_standards.md`, `context/ui_context.md`, dan `context/progress_tracker.md`) serta `./SWIFT.md` menjadi acuan tunggal mengenai apa yang dibangun, bagaimana cara membangunnya, dan status progres saat ini. Selalu implementasikan fitur secara ketat mengikuti spesifikasi serta kontrak Pydantic ↔ TypeScript (`SceneResponse` / `ScenePatch` / `FarmRecord`)—jangan menebak, mengarang, atau berhalusinasi fitur di luar dokumen.

Pertahankan filosofi ***Decision Support*** di seluruh lapisan aplikasi: jangan pernah menambahkan prediksi biaya Rupiah, modal/biaya per hektare, profit, estimasi panen kuantitatif, jadwal tanam harian (HST), atau *Break-Even Point* (BEP).

## Git Workflow & Aturan Agent Commit

Seluruh kolaborasi repositori mengikuti model branching standar industri **GitHub Flow**:

1. **Branch Stabil (`main`):**
   - `main` adalah branch produksi/stabil yang diproteksi. Tidak boleh ada pengembangan langsung atau *force push* ke `main`.
2. **Penamaan Branch Berbasis Domain:**
   Setiap tugas dikerjakan pada branch terpisah dengan pola:
   - `feat/fe-<slug>` — fitur baru frontend (mis. `feat/fe-clerk-auth`)
   - `feat/be-<slug>` — fitur baru backend (mis. `feat/be-langgraph-analyze`)
   - `fix/fe-<slug>` — perbaikan bug frontend (mis. `fix/fe-landing-crop-catalog`)
   - `fix/be-<slug>` — perbaikan bug backend (mis. `fix/be-postgis-rls`)
   - `docs/<slug>` — sinkronisasi/pembaruan dokumentasi (mis. `docs/sync-context-swift`)
   - `assets/3d-<slug>` — penambahan/pembaruan aset 3D `.glb` (mis. `assets/3d-crop-models`)
   - `chore/<slug>` — konfigurasi tooling, CI, atau perawatan repositori
3. **Format Pesan Commit (**Conventional Commits**):**
   - Wajib memakai awalan standar: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:` (opsional dengan *scope*, mis. `feat(be): add FastAPI analyze SSE endpoint` atau `docs: sync context files and SWIFT.md with latest frontend`).
4. **Aturan Wajib untuk AI Agent (Commit Lokal Saja):**
   - Agent **hanya boleh melakukan staging (`git add`) dan commit lokal (`git commit`)** setelah tugas disetujui/selesai pada branch tugas yang sesuai (bukan langsung di `main`).
   - **DILARANG KERAS menjalankan `git push`, `git push --force`, atau `git merge` langsung ke `main`.**
   - Proses `git push`, pembuatan Pull Request (PR), code review, dan merge ke `main` tetap **sepenuhnya dilakukan oleh human**.

## Aturan Pembatasan Ruang Lingkup (*Scoping Rules*)

* Kerjakan **satu unit fitur** dalam satu waktu, selaras dengan fase aktif (**Fase 1–4** menuju tenggat sebelum **6 Januari 2027**).
* Utamakan peningkatan kecil yang cepat diverifikasi dibandingkan perubahan spekulatif besar (misalnya: kunci kontrak `backend/schemas/scene.py` dan migrasi PostGIS `supabase/seed.sql` terlebih dahulu sebelum merakit graf LangGraph atau integrasi Clerk middleware).
* Jangan menggabungkan batas sistem yang tidak berkaitan dalam satu langkah implementasi (pisahkan dengan tegas: Next.js/UI, Clerk/middleware, peta Leaflet 2D, generator 3D R3F, template `@react-pdf/renderer`, migrasi Supabase PostGIS, serta *backend* FastAPI/LangGraph).
* Pertahankan arsitektur ***Zero-GDAL* di produksi**: jangan menambahkan `GDAL`, `Rasterio`, atau `GeoPandas` ke dalam container Docker/FastAPI produksi.

## Kapan Harus Memecah Pekerjaan (*When to Split Work*)

Pecah satu langkah implementasi apabila menggabungkan:

* **Auth (Clerk) & Database (Supabase PostGIS) dengan Fitur UI/3D:** Jangan mencampur perubahan `frontend/middleware.ts`, verifikasi JWT Clerk, atau migrasi SQL `supabase/` dengan komponen 3D R3F maupun prompt LangGraph dalam satu langkah.
* **3D/UI Frontend dengan Backend Agen AI:** Pastikan kontrak JSON (`backend/schemas/scene.py` ↔ `frontend/types/scene.ts`) selaras terlebih dahulu, baru implementasikan dan verifikasi masing-masing sisi secara terpisah.
* **Dua Graf LangGraph atau Fitur Besar Berbeda:** Jangan mengimplementasikan `backend/agent/analyze_graph.py`, `backend/agent/what_if_graph.py` (PANDU + cache L1/L2 + Guardrail 3 lapis), endpoint CRUD `farms`, dan integrasi Clerk sekaligus dalam satu perubahan.
* **Perilaku di Luar Spesifikasi File Konteks:** Setiap perilaku yang belum ditetapkan (mis. komoditas di luar 4 enum resmi, poligon cekung/berlubang, blok tanda tangan di PDF, atau API SoilGrids *live*) wajib diklarifikasi dan dicatat di file konteks terlebih dahulu sebelum *coding*.

Jika suatu perubahan tidak dapat diverifikasi *end-to-end* dengan cepat, berarti cakupannya terlalu luas—pecah menjadi unit yang lebih kecil.

## Menangani Kebutuhan yang Belum Jelas

* Jangan mengarang perilaku produk yang tidak tertulis di file konteks.
* Jika ada ketergantungan lintas tim (misalnya optimasi ukuran `cabai_rawit.glb` `< 1 MB` atau integrasi loader `.glb` di `CropInstances.tsx`), tetap gunakan *placeholder* prosedural `THREE.InstancedMesh` tanpa memblokir jalur utama.
* Jika ada kebutuhan yang hilang atau ambigu, catat sebagai *Open Question* di `context/progress_tracker.md` sebelum melanjutkan implementasi.

## File yang Dilindungi (*Protected Files*)

Jangan mengubah file berikut tanpa instruksi eksplisit:

* `frontend/types/scene.ts` `[EXIST]` & `backend/schemas/scene.py` `[PLANNED]` — kontrak tunggal TypeScript ↔ Pydantic (ubah hanya bila kedua sisi diperbarui bersamaan atas persetujuan eksplisit).
* `frontend/lib/fallback/demoFallbacks.ts` (serta seluruh `frontend/lib/fallback/*`) `[EXIST]` — 3 snapshot *fallback* JSON tervalidasi untuk ketahanan demo.
* `frontend/middleware.ts` `[PLANNED]` — *middleware* proteksi rute Clerk (memproteksi `/dashboard`, `/dashboard/lahan`, `/dashboard/[farmId]`; membiarkan `/` & `/sign-up` publik).
* `frontend/components/ui/*` `[PLANNED]` — komponen primitif hasil *generate* `shadcn/ui` (jika diinisialisasi).
* `supabase/migrations/*`, `supabase/seed.sql`, & `supabase/reset_seed.sql` `[PLANNED]` — skema PostGIS, *composite FK*, indeks GiST, dan data dasar demo.
* File internal pustaka pihak ketiga (`frontend/node_modules/`, Python `site-packages`, dll.).

## Menjaga Sinkronisasi Dokumen

Perbarui file konteks yang relevan serta `./SWIFT.md` setiap kali implementasi berubah:

* **Struktur folder, modul baru/pindah, atau perubahan status `[PLANNED]` → `[EXIST]`** → perbarui `./SWIFT.md`.
* **Arsitektur sistem, auth, GIS, batas modul, atau kontrak REST/SSE/Pydantic** → perbarui `context/architecture.md`.
* **Konvensi kode, store Zustand, guardrail, atau env vars** → perbarui `context/code_standards.md`.
* **Token visual, tipografi, atau pola tata letak UI** → perbarui `context/ui_context.md`.
* **Cakupan fitur, status milestone, atau open questions** → perbarui `context/project_overview.md` dan `context/progress_tracker.md`.

## Daftar Periksa Sebelum Lanjut ke Unit Berikutnya

1. Unit saat ini berjalan *end-to-end* sesuai cakupannya (mis. *build* frontend lulus, endpoint backend lulus validasi Pydantic, atau stream SSE menghasilkan patch valid sesuai target latensi).
2. Tidak ada invarian di `context/architecture.md` yang dilanggar:
   * Isolasi ketat `WHERE clerk_user_id` dan *composite FK* `(farm_id, clerk_user_id)` diterapkan di semua query Supabase dan cache *What-If* L0/L1/L2.
   * Tabel master (`soil_reference_grid`, `agronomy_rules`, `market_trends`) tetap *read-only* saat runtime.
   * Tidak ada prediksi finansial (Rupiah, modal, profit, estimasi panen, jadwal tanam/HST, atau BEP) yang bocor ke *prompt*, skema, UI, maupun **Decision Brief PDF**.
   * `suitability_score`, `risk_score`, dan ambang `warning_pin` (`45–69` medium, `70–100` high) dikunci secara deterministik.
   * Tidak ada dependensi berat `GDAL`/`Rasterio`/`GeoPandas` di dalam *container* produksi FastAPI.
3. `context/progress_tracker.md` sudah diperbarui dengan progres terbaru, keputusan arsitektur baru, dan langkah berikutnya.
4. `npm run build` lulus pada `frontend/` (dan `backend/` lulus pemeriksaan impor Python, *type hints*, serta validasi skema Pydantic tanpa error).
