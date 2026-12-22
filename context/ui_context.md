# UI Context

> **Catatan Penyesuaian (WIP):** Gambaran detail visual akhir (seperti proporsi pasti sidebar, gaya ilustrasi, dan nuansa tipografi final) masih dapat disesuaikan pada fase desain/M4. Gunakan blok *inline note* (`<!-- ADJUST: ... -->`) di bawah sebagai panduan titik perubahan yang aman tanpa merusak kontrak data atau performa WebGL.

## Theme

Dark-only technical spatial workspace for the main web app (no light mode toggle in MVP). Designed to maximize visual contrast for the 3D WebGL terrain mesh (`Z-A`–`Z-D`), spatial overlay layers (elevation, moisture, drainage), and floating warning pins. Uses deep slate/near-black backgrounds, softly layered surfaces, crisp hairline borders, and an agritech emerald accent.

<!-- ADJUST: Jika tim ingin mengubah palet utama atau menambah tema terang di masa depan, cukup ubah nilai CSS custom property di bawah (jangan gunakan hex hardcoded di komponen). -->

**Performance Guideline:** Keep translucent `backdrop-blur` overlays light and limited to small HUD chips so desktop laptops with integrated GPUs maintain **30–60 FPS** (NFR-01).

**PDF Print Exception:** The exported **Decision Brief** PDF (`@react-pdf/renderer`, A4 Portrait, 2 pages) intentionally uses a **light-mode print palette** (`#FFFFFF` background, `#111827` text, `#059669` accent) for ink-saving and outdoor field readability.

## Colors

All web UI components must use these CSS custom property tokens — no hardcoded hex values. The only exceptions are:
1. Dynamic `color_hex` values returned by the validated `SceneState` / `ScenePatch` contract for 3D zone materials and zone legend badges.
2. Light-mode print tokens inside `frontend/components/brief/` (`@react-pdf/renderer`).

| Role | CSS Variable | Value |
| --- | --- | --- |
| Page background | `--bg-base` | `#090D0B` |
| Surface | `--bg-surface` | `#111714` |
| Elevated surface | `--bg-elevated` | `#18211C` |
| Primary text | `--text-primary` | `#F1F5F3` |
| Muted text | `--text-muted` | `#8FA197` |
| Primary accent | `--accent-primary` | `#10B981` |
| Border | `--border-default` | `#223029` |
| Warning (`medium` pin, `45–69`) | `--state-warning` | `#F59E0B` |
| Error (`high` pin, `70–100`) | `--state-error` | `#EF4444` |
| Success (safe zone, `0–24`) | `--state-success` | `#22C55E` |

<!-- ADJUST: Sesuaikan kontras warna komoditas default (`padi`, `jagung`, `cabai_rawit`, `tomat`, `kosong`) terhadap warna warning pin (`#F59E0B` / `#EF4444`) agar tetap mudah dibedakan saat presentasi. -->

## Typography

| Role | Font | Variable |
| --- | --- | --- |
| UI text | Geist Sans | `--font-sans` |
| Code / scores / coordinates / logs | Geist Mono | `--font-mono` |

Use `--font-mono` with tabular numerals (`tabular-nums`) for `suitability_score` (`0–100`), `risk_score` (`0–100`), elevation/moisture/drainage metrics, zone coordinates, and streamed SSE agent reasoning logs. **Do not** display Rupiah/financial metrics in MVP UI copy.

<!-- ADJUST: Jika ingin mengganti font (mis. Inter / Plus Jakarta Sans), perbarui di `frontend/app/layout.tsx` dan tetap pertahankan satu font monospace untuk angka skor & log SSE. -->

## Border Radius

| Context | Class |
| --- | --- |
| Inline / small UI / badges | `rounded-md` |
| Cards / Bento panels | `rounded-xl` |
| Modals / overlays / 3D canvas frame | `rounded-2xl` |

## Component Library

`shadcn/ui` built on top of Tailwind CSS. Generated primitives live in `frontend/components/ui/` (protected directory). Use the CLI to add new primitives rather than writing from scratch.

Required feedback states:
- **Skeleton Loaders:** Initial farm data / 3D terrain loading.
- **Step Loaders:** Active **SSE** streaming progress inside the **Agent Reasoning Log** (`event: step`).
- **Cache Badge:** Compact neutral/emerald badge on cached *What-If* responses (`Dari Riwayat • 0 Token` for L0/L1, `Riwayat Intent • Hemat Sintesis` for L2) paired with a **`Regenerate`** button (`force_refresh: true`).
- **Guardrail Rejection Card:** Calm, informative inline message when `event: rejected` is returned (no harsh red error styling for valid out-of-scope rejections).
- **Fallback Banner:** Explicit banner when `event: error` offers a locked fallback JSON simulation snapshot.

## Layout Patterns

<!-- ADJUST: Rasio kolom Bento Grid (65–70% / 30–35%) dan posisi panel kanan bisa di-tweak saat prototyping UI selama 3D viewport tetap dominan dan progressive disclosure terjaga (NFR-04). -->

- **Auth Screen (`/sign-in`):** Full-viewport centered dark layout hosting Clerk's `<SignIn />` component styled with the CSS tokens above. **No guest/demo bypass button** and no public sign-up flow. Include a brief **petak.in** tagline and a subtle *"Akses khusus akun terdaftar"* note.
- **Main Workspace (Bento Grid, NFR-04):** Full-viewport desktop layout (`h-screen overflow-hidden`) with consistent `gap-3` or `gap-4` spacing around panels.
- **Top Bar (`h-12`):**
  - Left: **petak.in** title/logo + mandatory **`Skenario Validasi/Simulasi`** transparency badge.
  - Right: **`Export Decision Brief`** button (disabled until first *Analyze & Plan* completes) + Clerk **`<UserButton />`** (profile & logout).
- **Left Column (~65–70% width) — 3D WebGL Viewport (`<Canvas>`):**
  - Top-left HUD: Spatial layer toggles (elevasi, kelembapan, drainase).
  - Top-right HUD: Primary **`Analyze & Plan`** CTA + camera preset buttons (**`Reset Kamera`** and **`Tampilan Atas (2D-like)`**).
  - Bottom-left HUD: Compact commodity color legend (`color_hex`).
  - Keep HUD overlays translucent with *minimal* `backdrop-blur`.
- **Right Column (~30–35% width) — Stacked Bento Context Panels (internal scroll):**
  1. **Agent Reasoning Log:** Collapsible/live-streamed SSE *step-by-step* status panel (`elapsed_ms`, active tool calls).
  2. **Zone Inspector (*"Kenapa Zona Ini?"*):** Displays selected zone (`Z-A`–`Z-D`) synthesis narrative (`reasoning`), **tren harga pasar** (`naik`/`stabil`/`turun`), **tingkat permintaan** (`rendah`/`sedang`/`tinggi`), **skor kesesuaian (`0–100`)**, **skor risiko (`0–100`)**, `warning_pin` details, and a compact ***Decision Support* disclaimer** (no Rupiah/profit/BEP).
  3. **What-If Chat:** Row of **5 `Quick Prompts`** buttons above the input box (`qp_drought_1m`, `qp_drought_2m`, `qp_zb_cabai`, `qp_za_padi`, `qp_heavy_rain`), contextual text input, cache badge, and **`Regenerate`** action.
- **Export Modal (*Decision Brief* Preview):** Centered overlay with subtle backdrop blur showing summary metadata, optional scenario title/meeting notes input, toggles for **WebGL Snapshot** & **Riwayat *What-If***, and primary **`Download PDF`** button.
- **3D Floating Markers (`@react-three/drei` `<Html>`):** Dark high-contrast pill badges placed at quadrant centers (`Z-A`–`Z-D`) showing zone code and severity-coded warning pins (`low`, `medium` amber `#F59E0B` + triangle icon + `"Sedang"`, `high` red `#EF4444` + icon + `"Tinggi"`).

<!-- ADJUST: Saat membuat mockup di Figma/browser nanti, pastikan tinggi maksimum panel *Agent Reasoning Log* dan *What-If Chat* nyaman di layar laptop standar `1366×768` atau `1440×900` tanpa memotong tombol input. -->

## Icons

**Lucide React** (stroke-based icons only, `strokeWidth={1.75}`). Standard sizes: `h-4 w-4` for inline indicators, layer toggles, camera presets, and reasoning steps; `h-5 w-5` for primary buttons and panel headers.