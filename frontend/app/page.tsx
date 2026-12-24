"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useLenis } from "lenis/react";
import InteractiveLandPreview from "@/components/InteractiveLandPreview";
import PetakLogo from "@/components/PetakLogo";
import {
  ArrowRight,
  Layers,
  Rotate3d,
  Mail,
  Phone,
  MapPin,
  Globe,
  Share2,
  MessageCircle,
  AlertTriangle,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "beranda", href: "#", label: "Beranda" },
  { id: "cara-kerja", href: "#cara-kerja", label: "Cara Kerja" },
  { id: "fitur", href: "#fitur", label: "Fitur" },
  { id: "zona-3d", href: "#zona-3d", label: "Zona 3D" },
  { id: "pengguna", href: "#pengguna", label: "Pengguna" },
  { id: "kontak", href: "#kontak", label: "Kontak" },
] as const;

export default function LandingPage() {
  const [activeSection, setActiveSection] = useState<string>("beranda");

  const lenis = useLenis(({ scroll }) => {
    const sections = ["cara-kerja", "fitur", "zona-3d", "pengguna", "kontak"];
    let current = "beranda";

    for (const id of sections) {
      const el = document.getElementById(id);
      if (el && scroll >= el.offsetTop - 160) {
        current = id;
      }
    }

    setActiveSection((prev) => (prev === current ? prev : current));
  });

  const handleSmoothScroll = (
    e: React.MouseEvent<HTMLAnchorElement>,
    target: string,
    sectionId?: string
  ) => {
    e.preventDefault();
    e.stopPropagation();

    if (sectionId) {
      setActiveSection(sectionId);
    }

    if (target === "#") {
      if (lenis) {
        lenis.scrollTo(0, { duration: 1.15 });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }

    if (lenis) {
      lenis.scrollTo(target, { offset: -24, duration: 1.15 });
    } else {
      const el = document.querySelector(target);
      el?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
      <div className="min-h-screen bg-[var(--surface)] text-[var(--on-surface)] overflow-x-clip">
        {/* ================= HERO SECTION & NAVBAR ================= */}
        <div className="relative bg-[var(--bg-base)] pb-28 md:pb-36">
          {/* Background Aerial Rice Field Image */}
          <div
            className="absolute inset-0 bg-cover bg-center opacity-55 mix-blend-multiply"
            style={{
              backgroundImage:
                "url('https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1920&q=80')",
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[var(--surface)]/70 via-[var(--bg-base)]/40 to-[var(--bg-base)]/90" />

          {/* Navbar */}
          <header className="relative z-20 max-w-6xl mx-auto px-6 pt-6 flex items-center justify-between">
            <Link
              href="/"
              onClick={(e) => handleSmoothScroll(e, "#", "beranda")}
              className="inline-flex items-center bg-[var(--surface)]/95 backdrop-blur-md px-4 py-2 rounded-full border border-[var(--outline)] shadow-sm transition-transform duration-200 hover:scale-[1.03]"
            >
              <PetakLogo iconClassName="h-6 w-auto" textClassName="text-[17px]" />
            </Link>

            <nav className="hidden md:flex items-center gap-1 bg-[var(--surface)]/95 backdrop-blur-md px-3 py-1.5 rounded-full border border-[var(--outline)] shadow-sm text-xs font-medium md:absolute md:left-1/2 md:-translate-x-1/2">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={(e) => handleSmoothScroll(e, item.href, item.id)}
                    className={`px-3.5 py-1.5 rounded-full transition-colors ${isActive
                        ? "bg-[var(--primary)] text-[var(--on-primary)]"
                        : "hover:bg-[var(--surface-elevated)]"
                      }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>
          </header>

          {/* Hero Text */}
          <div className="relative z-10 max-w-3xl mx-auto px-6 pt-16 md:pt-20 text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[var(--surface)]/90 border border-[var(--outline)] text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] mb-5 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-[var(--crop-padi)] animate-pulse" />
              <span>Skenario Validasi/Simulasi · Decision Support</span>
            </div>

            <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-[var(--on-surface)] leading-tight mb-4">
              SATUKAN DATA LAHAN 3D &amp; SINYAL PASAR
            </h1>

            <p className="text-sm md:text-base text-[var(--on-surface)]/85 max-w-xl mx-auto leading-relaxed mb-8">
              Platform Spatial Decision Intelligence berbasis 3D Digital Twin
              &amp; Agentic AI Orchestrator untuk membantu menimbang trade-off
              data fisik lahan dan tren harga grosir sebelum keputusan tanam
              ditetapkan secara mandiri.
            </p>

            <Link
              href="/sign-in?redirect=/workspace"
              className="group inline-flex items-center gap-2 bg-[var(--primary)] hover:bg-[var(--primary)]/90 text-[var(--on-primary)] text-xs md:text-sm font-semibold px-6 py-3 rounded-full shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
            >
              <span>MASUK KE WORKSPACE</span>
              <ArrowRight
                className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-200"
                strokeWidth={2}
              />
            </Link>
          </div>

          {/* Bottom Curved SVG Divider */}
          <div className="absolute bottom-0 left-0 right-0 overflow-hidden leading-none">
            <svg
              viewBox="0 0 1440 120"
              className="w-full h-14 md:h-24"
              preserveAspectRatio="none"
            >
              <path
                d="M0,40 Q720,130 1440,40 L1440,120 L0,120 Z"
                fill="var(--surface)"
              />
            </svg>
          </div>
        </div>

        {/* ================= CARA KERJA (3 STEPS) ================= */}
        <section id="cara-kerja" className="max-w-5xl mx-auto px-6 py-16 md:py-20">
          <div className="max-w-md mb-12">
            <h2 className="text-xl md:text-2xl font-bold tracking-tight mb-2">
              Ingin memahami cara kerja petak.in?
            </h2>
            <p className="text-xs md:text-sm text-[var(--text-muted)] leading-relaxed">
              Dari eksplorasi topografi lahan 3D hingga simulasi What-If dalam
              tiga langkah terstruktur.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {/* Step 1 - Bentuk Organik Kiri */}
            <div className="group flex flex-col items-center text-center">
              <div className="relative mb-5 transition-transform duration-300 group-hover:-translate-y-1.5">
                <div className="w-28 h-24 rounded-[58%_42%_55%_45%/48%_56%_44%_52%] bg-[var(--surface-elevated)] border border-[var(--outline)] overflow-hidden flex items-center justify-center p-1.5 shadow-sm group-hover:shadow-md transition-shadow">
                  <img
                    src="https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=400&q=80"
                    alt="Eksplorasi Lahan 3D"
                    className="w-full h-full object-cover rounded-[58%_42%_55%_45%/48%_56%_44%_52%] group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[var(--primary)] text-[var(--on-primary)] text-xs font-mono font-bold flex items-center justify-center shadow-sm">
                  1
                </span>
              </div>
              <h3 className="text-sm font-bold mb-1.5">Eksplorasi Lahan 3D</h3>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed max-w-[230px]">
                Telusuri layer elevasi, kelembapan tanah, dan drainase pada model
                topografi 3D zona Z-A hingga Z-D.
              </p>
            </div>

            {/* Step 2 - Bentuk Organik Tengah */}
            <div className="group flex flex-col items-center text-center">
              <div className="relative mb-5 transition-transform duration-300 group-hover:-translate-y-1.5">
                <div className="w-28 h-24 rounded-[42%_58%_46%_54%/55%_44%_56%_45%] bg-[var(--surface-elevated)] border border-[var(--outline)] overflow-hidden flex items-center justify-center p-1.5 shadow-sm group-hover:shadow-md transition-shadow">
                  <img
                    src="https://images.unsplash.com/photo-1586771107445-d3ca888129ff?auto=format&fit=crop&w=400&q=80"
                    alt="Analyze & Plan AI"
                    className="w-full h-full object-cover rounded-[42%_58%_46%_54%/55%_44%_56%_45%] group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[var(--primary)] text-[var(--on-primary)] text-xs font-mono font-bold flex items-center justify-center shadow-sm">
                  2
                </span>
              </div>
              <h3 className="text-sm font-bold mb-1.5">Analyze &amp; Plan</h3>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed max-w-[230px]">
                Agentic AI Orchestrator menyintesis data cuaca, aturan agronomi,
                tren harga grosir, dan tingkat permintaan secara streaming (SSE).
              </p>
            </div>

            {/* Step 3 - Bentuk Organik Kanan */}
            <div className="group flex flex-col items-center text-center">
              <div className="relative mb-5 transition-transform duration-300 group-hover:-translate-y-1.5">
                <div className="w-28 h-24 rounded-[52%_48%_60%_40%/46%_58%_42%_54%] bg-[var(--surface-elevated)] border border-[var(--outline)] overflow-hidden flex items-center justify-center p-1.5 shadow-sm group-hover:shadow-md transition-shadow">
                  <img
                    src="https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=400&q=80"
                    alt="Simulasi What-If"
                    className="w-full h-full object-cover rounded-[52%_48%_60%_40%/46%_58%_42%_54%] group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[var(--primary)] text-[var(--on-primary)] text-xs font-mono font-bold flex items-center justify-center shadow-sm">
                  3
                </span>
              </div>
              <h3 className="text-sm font-bold mb-1.5">
                Simulasi What-If &amp; Ekspor PDF
              </h3>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed max-w-[230px]">
                Uji skenario lewat Quick Prompts dan ekspor Decision Brief PDF A4
                sebagai bahan pertimbangan mandiri.
              </p>
            </div>
          </div>
        </section>

        {/* ================= FITUR ALTERNATING ================= */}
        <section id="fitur" className="max-w-5xl mx-auto px-6 py-10 space-y-20">
          {/* Feature Row 1 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
            <div className="relative group flex items-center justify-center py-4">
              {/* Layer Blob Hijau Muda di Belakang */}
              <div
                aria-hidden="true"
                className="absolute inset-x-2 inset-y-0 -rotate-3 scale-105 bg-[var(--bg-base)] rounded-[58%_42%_55%_45%/48%_56%_44%_52%] transition-transform duration-500 group-hover:rotate-0"
              />
              {/* Gambar dengan Potongan Organik */}
              <div className="relative z-10 w-full overflow-hidden rounded-[44%_56%_46%_54%/55%_45%_55%_45%] shadow-sm group-hover:shadow-md transition-shadow duration-300">
                <img
                  src="https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=800&q=80"
                  alt="Sensor Kelembapan Tanah"
                  className="w-full h-56 md:h-64 object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
            </div>
            <div>
              <h3 className="text-lg md:text-xl font-bold mb-3">
                Kurangi cognitive overload &amp; risiko oversupply.
              </h3>
              <p className="text-xs md:text-sm text-[var(--text-muted)] leading-relaxed mb-5">
                Selama ini sinyal fisik lahan dan sinyal pasar berada di tempat
                terpisah. petak.in menyatukan elevasi, kelembapan, drainase, serta
                tren harga grosir ke dalam satu tampilan spasial 3D yang jernih.
              </p>
              <Link
                href="/workspace"
                className="group inline-flex items-center gap-1.5 bg-[var(--primary)] hover:bg-[var(--primary)]/90 text-[var(--on-primary)] text-xs font-semibold px-4 py-2 rounded-full transition-all duration-200 hover:-translate-y-0.5 shadow-sm"
              >
                <span>BUKA WORKSPACE</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-200" />
              </Link>
            </div>
          </div>

          {/* Feature Row 2 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
            <div className="order-2 md:order-1">
              <h3 className="text-lg md:text-xl font-bold mb-3">
                Inspeksi &ldquo;Kenapa Zona Ini?&rdquo; &amp; What-If
              </h3>
              <p className="text-xs md:text-sm text-[var(--text-muted)] leading-relaxed mb-5">
                Klik zona mana pun (Z-A s/d Z-D) di peta 3D untuk membaca narasi
                alasan, tren harga pasar (naik/stabil/turun), tingkat permintaan,
                skor kesesuaian (0–100), skor risiko (0–100), dan detail
                warning_pin tanpa menimpa data master lahan.
              </p>
              <Link
                href="/workspace"
                className="group inline-flex items-center gap-1.5 bg-[var(--primary)] hover:bg-[var(--primary)]/90 text-[var(--on-primary)] text-xs font-semibold px-4 py-2 rounded-full transition-all duration-200 hover:-translate-y-0.5 shadow-sm"
              >
                <span>UJI SIMULASI</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-200" />
              </Link>
            </div>
            <div className="order-1 md:order-2 relative group flex items-center justify-center py-4">
              {/* Layer Blob Krem/Hijau Muda di Belakang */}
              <div
                aria-hidden="true"
                className="absolute inset-x-2 inset-y-0 rotate-3 scale-105 bg-[var(--surface-elevated)] rounded-[42%_58%_48%_52%/52%_44%_56%_48%] transition-transform duration-500 group-hover:rotate-0"
              />
              {/* Gambar dengan Potongan Organik */}
              <div className="relative z-10 w-full overflow-hidden rounded-[54%_46%_42%_58%/46%_55%_45%_54%] shadow-sm group-hover:shadow-md transition-shadow duration-300">
                <img
                  src="https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=800&q=80"
                  alt="Pengurus Koperasi Tani"
                  className="w-full h-56 md:h-64 object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
            </div>
          </div>
        </section>

        {/* ================= HIGHLIGHT BANNER (LIGHT GREEN) ================= */}
        <section className="my-16 bg-[var(--surface-elevated)] border-y border-[var(--outline)] py-16">
          <div className="max-w-5xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
            <div className="flex justify-center">
              <div className="group relative w-72 h-60 md:w-80 md:h-64 rounded-3xl bg-[var(--surface)] border border-[var(--outline)] shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden flex items-center justify-center p-4">
                <img
                  src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=700&q=80"
                  alt="3D Isometric Terrain Preview"
                  className="w-full h-full object-cover rounded-2xl group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute bottom-3 left-3 bg-[var(--surface)]/90 backdrop-blur-md px-3 py-1 rounded-full border border-[var(--outline)] text-[10px] font-mono font-semibold text-[var(--primary)]">
                  3D Digital Twin · Z-A s/d Z-D
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-xl md:text-2xl font-bold mb-3 leading-snug">
                Pendukung keputusan (Decision Support), bukan penentu keputusan.
              </h2>
              <p className="text-xs md:text-sm text-[var(--text-muted)] leading-relaxed mb-3">
                petak.in memadukan lahan 3D interaktif dengan penalaran agen AI
                multi-langkah (LangGraph + Gemini API). Setiap pembaruan zona
                tervalidasi ketat melalui kontrak Pydantic ↔ TypeScript.
              </p>
              <p className="text-xs md:text-sm text-[var(--text-muted)] leading-relaxed mb-6">
                Skoring kesesuaian, risiko, dan ambang peringatan dihitung secara
                deterministik di Python. Keputusan akhir tetap sepenuhnya berada
                di tangan Anda.
              </p>
              <Link
                href="/workspace"
                className="group inline-flex items-center gap-2 bg-[var(--primary)] hover:bg-[var(--primary)]/90 text-[var(--on-primary)] text-xs font-semibold px-5 py-2.5 rounded-full transition-all duration-200 hover:-translate-y-0.5 shadow-sm"
              >
                <span>MASUK WORKSPACE</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-200" />
              </Link>
            </div>
          </div>
        </section>

        {/* ================= PEMETAAN ZONA LAHAN 3D ================= */}
        <section id="zona-3d" className="max-w-5xl mx-auto px-6 py-12">
          <div className="text-center max-w-md mx-auto mb-10">
            <h2 className="text-xl md:text-2xl font-bold mb-2">
              Pemetaan Zona Lahan 3D
            </h2>
            <p className="text-xs md:text-sm text-[var(--text-muted)]">
              Setiap blok lahan (Z-A s/d Z-D) dinilai menggunakan skor kesesuaian
              dan indikator risiko secara deterministik.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {/* Card Padi */}
            <div className="group relative rounded-3xl overflow-hidden border border-[var(--outline)] h-64 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
              <img
                src="https://images.unsplash.com/photo-1536617621972-0c0fc0c2e0a5?auto=format&fit=crop&w=600&q=80"
                alt="Zona Z-A Padi"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--crop-padi)]" />
                  <span className="text-xs font-semibold">Zona Z-A · Padi</span>
                </div>
                <span className="text-[11px] font-mono opacity-90">
                  Drainase 72
                </span>
              </div>
            </div>

            {/* Card Cabai */}
            <div className="group relative rounded-3xl overflow-hidden border border-[var(--outline)] h-64 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
              <img
                src="https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=600&q=80"
                alt="Zona Z-B Cabai"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--crop-cabai)]" />
                  <span className="text-xs font-semibold">Zona Z-B · Cabai</span>
                </div>
                <span className="text-[11px] font-mono opacity-90">
                  Permintaan Tinggi
                </span>
              </div>
            </div>

            {/* Card Jagung */}
            <div className="group relative rounded-3xl overflow-hidden border border-[var(--outline)] h-64 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
              <img
                src="https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=600&q=80"
                alt="Zona Z-C Jagung"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--crop-jagung)]" />
                  <span className="text-xs font-semibold">Zona Z-C · Jagung</span>
                </div>
                <span className="text-[11px] font-mono opacity-90">
                  Tren Stabil
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Preview Row */}
          <div className="mt-14 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--primary)] mb-2">
                <Rotate3d className="w-4 h-4" />
                <span>Preview Digital Twin Lahan 3D</span>
              </div>
              <p className="text-xs font-mono text-[var(--text-muted)] mb-3">
                Grid 10 × 10 · 4 Zona (Z-A hingga Z-D) · Preset Kamera 2D/3D
              </p>
              <h3 className="text-lg md:text-xl font-bold leading-snug mb-3">
                Putar model lahan 3D untuk melihat kontur elevasi, aliran air,
                serta pin peringatan risiko (Sedang / Tinggi) secara utuh sebelum
                menetapkan rencana tanam.
              </h3>
              <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>
                  Buka workspace 3D interaktif untuk Reset Kamera &amp; Tampilan
                  Atas
                </span>
              </p>
            </div>

            <InteractiveLandPreview />
          </div>
        </section>

        {/* ================= PENGGUNA PLATFORM ================= */}
        <section id="pengguna" className="max-w-5xl mx-auto px-6 py-16">
          <div className="text-center max-w-md mx-auto mb-10">
            <h2 className="text-xl md:text-2xl font-bold mb-2">
              Pengguna Platform petak.in
            </h2>
            <p className="text-xs md:text-sm text-[var(--text-muted)]">
              Dirancang untuk menyatukan pertimbangan antara pengambil keputusan
              agribisnis hingga tim operasional di lapangan.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="group rounded-2xl bg-[var(--surface)] border border-[var(--outline)] overflow-hidden hover:shadow-md hover:-translate-y-1 transition-all duration-300">
              <div className="overflow-hidden">
                <img
                  src="https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=600&q=80"
                  alt="Pengusaha Agribisnis"
                  className="w-full h-40 object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-4">
                <h3 className="text-sm font-bold mb-1">
                  Pengusaha Agribisnis &amp; Farm Manager
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Menimbang trade-off risiko spasial, tren harga grosir, dan
                  tingkat permintaan pasar sebelum menetapkan rencana tanam.
                </p>
              </div>
            </div>

            <div className="group rounded-2xl bg-[var(--surface)] border border-[var(--outline)] overflow-hidden hover:shadow-md hover:-translate-y-1 transition-all duration-300">
              <div className="overflow-hidden">
                <img
                  src="https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=600&q=80"
                  alt="Pengurus Koperasi Tani"
                  className="w-full h-40 object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-4">
                <h3 className="text-sm font-bold mb-1">
                  Pengurus Koperasi Tani &amp; Analis
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Menyelaraskan pembagian blok lahan anggota berdasarkan sinyal
                  permintaan pasar dan aturan agronomi.
                </p>
              </div>
            </div>

            <div className="group rounded-2xl bg-[var(--surface)] border border-[var(--outline)] overflow-hidden hover:shadow-md hover:-translate-y-1 transition-all duration-300">
              <div className="overflow-hidden">
                <img
                  src="https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=600&q=80"
                  alt="Petani Lapangan"
                  className="w-full h-40 object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-4">
                <h3 className="text-sm font-bold mb-1">
                  Petani Lapangan (Penerima Manfaat)
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Menerima ringkasan Decision Brief yang jelas, visual, dan mudah
                  dipahami di lokasi lahan.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================= DISCLAIMER DECISION SUPPORT ================= */}
        <div className="max-w-5xl mx-auto px-6 pb-10">
          <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--outline)] px-4 py-3 text-[11px] text-[var(--text-muted)]">
            <AlertTriangle className="w-4 h-4 text-[var(--warning)] shrink-0 mt-0.5" />
            <p>
              <strong className="text-[var(--on-surface)]">
                Label Transparansi · Skenario Validasi/Simulasi:
              </strong>{" "}
              petak.in berfungsi sebagai alat bantu pendukung keputusan (
              <em>Decision Support</em>). Aplikasi ini tidak memberikan prediksi
              biaya Rupiah, profit, hasil panen, jadwal tanam, maupun titik impas
              (BEP). Keputusan akhir tetap sepenuhnya berada di tangan pengguna.
            </p>
          </div>
        </div>

        {/* ================= FOOTER ================= */}
        <footer
          id="kontak"
          className="border-t border-[var(--outline)] bg-[var(--surface)] pt-14 pb-28 md:pb-32 relative overflow-hidden"
        >
          <div className="relative z-10 max-w-5xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8 text-xs">
            {/* Brand */}
            <div className="space-y-3">
                <Link
                  href="/"
                  onClick={(e) => handleSmoothScroll(e, "#", "beranda")}
                  className="inline-flex items-center"
                >
                  <PetakLogo iconClassName="h-7 w-auto" textClassName="text-lg" />
                </Link>
                <p className="text-[var(--text-muted)] leading-relaxed">
                  Spatial Decision Intelligence berbasis 3D Digital Twin &amp;
                  Agentic AI Orchestrator.
                </p>
                <div className="flex items-center gap-3 text-[var(--primary)] pt-1">
                  <Globe className="w-4 h-4 hover:scale-110 transition-transform cursor-pointer" />
                  <Share2 className="w-4 h-4 hover:scale-110 transition-transform cursor-pointer" />
                  <MessageCircle className="w-4 h-4 hover:scale-110 transition-transform cursor-pointer" />
                </div>
            </div>

            {/* Kontak */}
            <div className="space-y-2.5">
              <h4 className="font-bold text-[var(--on-surface)]">Kontak</h4>
              <p className="text-[var(--text-muted)] flex items-center gap-2">
                <Phone className="w-3.5 h-3.5" />
                <span>+62 812-3456-7890</span>
              </p>
              <p className="text-[var(--text-muted)] flex items-center gap-2">
                <Mail className="w-3.5 h-3.5" />
                <span>halo@petak.in</span>
              </p>
              <p className="text-[var(--text-muted)] flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>Jl. Ganesha No. 10, Bandung, Jawa Barat</span>
              </p>
            </div>

            {/* Platform */}
            <div className="space-y-2">
              <h4 className="font-bold text-[var(--on-surface)]">Platform</h4>
              <ul className="space-y-1.5 text-[var(--text-muted)]">
                <li>
                  <a
                    href="#cara-kerja"
                    onClick={(e) => handleSmoothScroll(e, "#cara-kerja", "cara-kerja")}
                    className="hover:text-[var(--primary)] transition-colors"
                  >
                    Cara Kerja
                  </a>
                </li>
                <li>
                  <Link
                    href="/workspace"
                    className="hover:text-[var(--primary)] transition-colors"
                  >
                    Workspace 3D
                  </Link>
                </li>
                <li>
                  <a
                    href="#zona-3d"
                    onClick={(e) => handleSmoothScroll(e, "#zona-3d", "zona-3d")}
                    className="hover:text-[var(--primary)] transition-colors"
                  >
                    Zona 3D
                  </a>
                </li>
                <li>
                  <a
                    href="#pengguna"
                    onClick={(e) => handleSmoothScroll(e, "#pengguna", "pengguna")}
                    className="hover:text-[var(--primary)] transition-colors"
                  >
                    Pengguna
                  </a>
                </li>
              </ul>
            </div>

            {/* Fitur */}
            <div className="space-y-2">
              <h4 className="font-bold text-[var(--on-surface)]">Fitur</h4>
              <ul className="space-y-1.5 text-[var(--text-muted)]">
                <li>Digital Twin 3D</li>
                <li>Agent Reasoning Log</li>
                <li>Simulasi What-If</li>
                <li>Decision Brief PDF</li>
              </ul>
            </div>
          </div>

          <div className="relative z-10 max-w-5xl mx-auto px-6 mt-12 pt-6 border-t border-[var(--outline)]/60 text-center text-[11px] text-[var(--text-muted)]">
            © 2026 petak.in · Skenario Validasi/Simulasi · Decision Support
          </div>

          {/* ===== HIASAN PERBUKITAN & POHON FULL-WIDTH (SVG) ===== */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 130"
            preserveAspectRatio="none"
            className="w-full h-24 md:h-28 absolute bottom-0 left-0 right-0 pointer-events-none select-none"
          >
            {/* Bukit lapis 1 */}
            <path
              d="M0,78 Q220,58 480,68 T980,55 T1440,50 L1440,130 L0,130 Z"
              fill="#EFF4E6"
            />

            {/* Bukit lapis 2 */}
            <path
              d="M0,88 Q260,72 560,84 T1100,66 T1440,70 L1440,130 L0,130 Z"
              fill="#DCE8C8"
            />

            {/* Kelompok Pohon Kiri */}
            <rect x="44" y="88" width="4" height="22" fill="#3B5312" />
            <circle cx="46" cy="80" r="13" fill="#2F5A0E" />

            <rect x="74" y="68" width="5" height="38" fill="#5D4B1C" />
            <circle cx="76.5" cy="58" r="18" fill="#7FB13E" />
            <circle cx="62" cy="68" r="10" fill="#2E5814" opacity="0.75" />

            <rect x="122" y="72" width="5" height="36" fill="#4A5111" />
            <polygon points="124.5,24 146,74 103,74" fill="#2D5A0B" />
            <polygon points="124.5,38 140,74 109,74" fill="#4A8614" opacity="0.65" />

            <rect x="100" y="82" width="4" height="24" fill="#4A5111" />
            <circle cx="102" cy="74" r="14" fill="#5B9A1A" />
            <circle cx="110" cy="82" r="8" fill="#A0B11A" />

            <rect x="172" y="66" width="4" height="34" fill="#5C6214" />
            <circle cx="174" cy="58" r="15" fill="#9BB01C" />

            <polygon points="218,74 232,104 204,104" fill="#2B590C" />

            {/* Kelompok Pohon Kanan */}
            <rect x="1242" y="68" width="4" height="32" fill="#5C6214" />
            <circle cx="1244" cy="58" r="15" fill="#9BB01C" />

            <polygon points="1266,76 1278,104 1254,104" fill="#2B590C" />

            <rect x="1296" y="68" width="6" height="40" fill="#4A5111" />
            <polygon points="1299,22 1322,74 1276,74" fill="#2D5A0B" />
            <polygon points="1299,36 1315,74 1283,74" fill="#4A8614" opacity="0.65" />

            <rect x="1348" y="62" width="5" height="42" fill="#5D4B1C" />
            <circle cx="1350.5" cy="52" r="18" fill="#6AA820" />
            <circle cx="1364" cy="64" r="10" fill="#2E5814" opacity="0.75" />

            <rect x="1322" y="80" width="4" height="24" fill="#4A5111" />
            <circle cx="1324" cy="72" r="13" fill="#5B9A1A" />
            <circle cx="1316" cy="80" r="8" fill="#A0B11A" />

            <rect x="1392" y="84" width="4" height="22" fill="#3B5312" />
            <circle cx="1394" cy="76" r="12" fill="#2F5A0E" />

            {/* Bukit lapis 3 & pita bawah */}
            <path
              d="M0,100 Q340,86 720,96 T1440,94 L1440,130 L0,130 Z"
              fill="#C7D9AE"
            />
            <path
              d="M0,112 Q420,104 860,110 T1440,108 L1440,130 L0,130 Z"
              fill="#A1C27A"
            />
          </svg>
        </footer>
      </div>
      );
}
