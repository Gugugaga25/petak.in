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
  Info,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "beranda", href: "#", label: "Beranda" },
  { id: "cara-kerja", href: "#cara-kerja", label: "Cara Kerja" },
  { id: "fitur", href: "#fitur", label: "Keunggulan" },
  { id: "zona-3d", href: "#zona-3d", label: "Peta Lahan" },
  { id: "pengguna", href: "#pengguna", label: "Untuk Siapa" },
  { id: "kontak", href: "#kontak", label: "Kontak" },
] as const;

function SectionDivider() {
  return (
    <div className="max-w-5xl mx-auto px-6">
      <div className="flex items-center gap-4">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[var(--outline)] to-[var(--outline)]" />
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--outline)]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--primary)]/20 border border-[var(--primary)]/40" />
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--outline)]" />
        </span>
        <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[var(--outline)] to-[var(--outline)]" />
      </div>
    </div>
  );
}

export default function LandingPage() {
  const [activeSection, setActiveSection] = useState<string>("beranda");
  const [isScrolled, setIsScrolled] = useState<boolean>(false);

  const lenis = useLenis(({ scroll }) => {
    setIsScrolled(scroll > 24);

    const sections = ["cara-kerja", "fitur", "zona-3d", "pengguna", "kontak"];
    let current = "beranda";

    for (const id of sections) {
      const el = document.getElementById(id);
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.35) {
          current = id;
        }
      }
    }

    if (
      window.innerHeight + Math.round(window.scrollY) >=
      document.documentElement.scrollHeight - 40
    ) {
      current = "kontak";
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
      lenis.scrollTo(target, { offset: -88, duration: 1.15 });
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

        {/* Navbar Fixed */}
        <header
          className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
            isScrolled ? "py-3" : "pt-6 pb-2"
          }`}
        >
          <div className="relative max-w-6xl mx-auto px-6 flex items-center justify-between">
            <Link
              href="/"
              onClick={(e) => handleSmoothScroll(e, "#", "beranda")}
              className={`inline-flex items-center px-4 py-2 rounded-full border border-[var(--outline)] transition-all duration-300 hover:scale-[1.03] ${
                isScrolled
                  ? "bg-[var(--surface)]/95 backdrop-blur-lg shadow-md"
                  : "bg-[var(--surface)]/90 backdrop-blur-md shadow-sm"
              }`}
            >
              <PetakLogo iconClassName="h-6 w-auto" textClassName="text-[17px]" />
            </Link>

            <nav
              className={`hidden md:flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-[var(--outline)] text-xs font-medium md:absolute md:left-1/2 md:-translate-x-1/2 transition-all duration-300 ${
                isScrolled
                  ? "bg-[var(--surface)]/95 backdrop-blur-lg shadow-md"
                  : "bg-[var(--surface)]/90 backdrop-blur-md shadow-sm"
              }`}
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={(e) => handleSmoothScroll(e, item.href, item.id)}
                    className={`px-3.5 py-1.5 rounded-full transition-all duration-200 ${
                      isActive
                        ? "bg-[var(--primary)] text-[var(--on-primary)] shadow-sm"
                        : "text-[var(--on-surface)]/80 hover:text-[var(--on-surface)] hover:bg-[var(--surface-elevated)]"
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>
          </div>
        </header>

        {/* Hero Text */}
        <div className="relative z-10 max-w-3xl mx-auto px-6 pt-32 md:pt-36 text-center">
          <p className="text-xs md:text-sm font-semibold tracking-widest uppercase text-[var(--primary)] mb-3">
            Perencanaan Lahan Berbasis 3D
          </p>

          <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-[var(--on-surface)] leading-tight mb-4">
            KENALI LAHANMU SEBELUM MULAI MENANAM
          </h1>

          <p className="text-sm md:text-base text-[var(--on-surface)]/85 max-w-xl mx-auto leading-relaxed mb-8">
            Petak.in membantu kamu memetakan kondisi tiap petak lahan dalam
            bentuk 3D, memantau tren harga pasar, dan mencoba berbagai rencana
            tanam sebelum turun ke lapangan.
          </p>

          <Link
            href="/sign-in?redirect=/dashboard"
            className="group inline-flex items-center gap-2 bg-[var(--primary)] hover:bg-[var(--primary)]/90 text-[var(--on-primary)] text-xs md:text-sm font-semibold px-6 py-3 rounded-full shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
          >
            <span>MULAI PETAKAN LAHAN</span>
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
            Cara kerja petak.in
          </h2>
          <p className="text-xs md:text-sm text-[var(--text-muted)] leading-relaxed">
            Tiga langkah sederhana untuk menyusun rencana tanam yang lebih
            terukur dari rumah atau kantor.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Step 1 */}
          <div className="group flex flex-col items-center text-center">
            <div className="relative mb-5 transition-transform duration-300 group-hover:-translate-y-1.5">
              <div className="w-28 h-24 rounded-[58%_42%_55%_45%/48%_56%_44%_52%] bg-[var(--surface-elevated)] border border-[var(--outline)] overflow-hidden flex items-center justify-center p-1.5 shadow-sm group-hover:shadow-md transition-shadow">
                <img
                  src="https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=400&q=80"
                  alt="Petakan Bentuk Lahan"
                  className="w-full h-full object-cover rounded-[58%_42%_55%_45%/48%_56%_44%_52%] group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[var(--primary)] text-[var(--on-primary)] text-xs font-mono font-bold flex items-center justify-center shadow-sm">
                1
              </span>
            </div>
            <h3 className="text-sm font-bold mb-1.5">Lihat Bentuk Lahan 3D</h3>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed max-w-[230px]">
              Gambar batas lahanmu di peta dan lihat kemiringan tanah, aliran
              air, serta tingkat kelembapan di tiap zona.
            </p>
          </div>

          {/* Step 2 */}
          <div className="group flex flex-col items-center text-center">
            <div className="relative mb-5 transition-transform duration-300 group-hover:-translate-y-1.5">
              <div className="w-28 h-24 rounded-[42%_58%_46%_54%/55%_44%_56%_45%] bg-[var(--surface-elevated)] border border-[var(--outline)] overflow-hidden flex items-center justify-center p-1.5 shadow-sm group-hover:shadow-md transition-shadow">
                <img
                  src="https://images.unsplash.com/photo-1586771107445-d3ca888129ff?auto=format&fit=crop&w=400&q=80"
                  alt="Cek Kecocokan dan Pasar"
                  className="w-full h-full object-cover rounded-[42%_58%_46%_54%/55%_44%_56%_45%] group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[var(--primary)] text-[var(--on-primary)] text-xs font-mono font-bold flex items-center justify-center shadow-sm">
                2
              </span>
            </div>
            <h3 className="text-sm font-bold mb-1.5">
              Cek Kecocokan &amp; Pasar
            </h3>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed max-w-[230px]">
              Dapatkan gambaran komoditas apa yang cocok dengan kondisi tanah,
              lengkap dengan info cuaca dan tren harga terbaru.
            </p>
          </div>

          {/* Step 3 */}
          <div className="group flex flex-col items-center text-center">
            <div className="relative mb-5 transition-transform duration-300 group-hover:-translate-y-1.5">
              <div className="w-28 h-24 rounded-[52%_48%_60%_40%/46%_58%_42%_54%] bg-[var(--surface-elevated)] border border-[var(--outline)] overflow-hidden flex items-center justify-center p-1.5 shadow-sm group-hover:shadow-md transition-shadow">
                <img
                  src="https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=400&q=80"
                  alt="Simpan Ringkasan PDF"
                  className="w-full h-full object-cover rounded-[52%_48%_60%_40%/46%_58%_42%_54%] group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[var(--primary)] text-[var(--on-primary)] text-xs font-mono font-bold flex items-center justify-center shadow-sm">
                3
              </span>
            </div>
            <h3 className="text-sm font-bold mb-1.5">
              Uji Skenario &amp; Simpan PDF
            </h3>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed max-w-[230px]">
              Bandingkan beberapa pilihan tanaman, lalu unduh ringkasannya
              dalam bentuk PDF untuk dibagikan ke tim lapangan.
            </p>
          </div>
        </div>
      </section>

      <SectionDivider />

      {/* ================= FITUR ALTERNATING ================= */}
      <section id="fitur" className="max-w-5xl mx-auto px-6 py-16 space-y-20">
        {/* Feature Row 1 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
          <div className="relative group flex items-center justify-center py-4">
            <div
              aria-hidden="true"
              className="absolute inset-x-2 inset-y-0 -rotate-3 scale-105 bg-[var(--bg-base)] rounded-[58%_42%_55%_45%/48%_56%_44%_52%] transition-transform duration-500 group-hover:rotate-0"
            />
            <div className="relative z-10 w-full overflow-hidden rounded-[44%_56%_46%_54%/55%_45%_55%_45%] shadow-sm group-hover:shadow-md transition-shadow duration-300">
              <img
                src="https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=800&q=80"
                alt="Pantau Lahan dan Pasar"
                className="w-full h-56 md:h-64 object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
          </div>
          <div>
            <h3 className="text-lg md:text-xl font-bold mb-3">
              Semua pertimbangan tanam kumpul di satu tempat.
            </h3>
            <p className="text-xs md:text-sm text-[var(--text-muted)] leading-relaxed mb-5">
              Tidak perlu lagi bolak-balik membuka catatan cuaca, peta lahan,
              dan info harga pasar secara terpisah. Di petak.in, semuanya
              ditampilkan bersebelahan agar lebih mudah dibandingkan sebelum
              musim tanam dimulai.
            </p>
            <Link
              href="/sign-in?redirect=/dashboard"
              className="group inline-flex items-center gap-1.5 bg-[var(--primary)] hover:bg-[var(--primary)]/90 text-[var(--on-primary)] text-xs font-semibold px-4 py-2 rounded-full transition-all duration-200 hover:-translate-y-0.5 shadow-sm"
            >
              <span>COBA SEKARANG</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-200" />
            </Link>
          </div>
        </div>

        {/* Feature Row 2 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
          <div className="order-2 md:order-1">
            <h3 className="text-lg md:text-xl font-bold mb-3">
              Coba ganti tanaman tanpa mengubah data asli.
            </h3>
            <p className="text-xs md:text-sm text-[var(--text-muted)] leading-relaxed mb-5">
              Klik salah satu petak (Zona A sampai D) untuk melihat alasan
              kecocokan, potensi risiko, dan arah harga pasarnya. Kamu juga bisa
              mencoba skenario lain—misalnya mengganti Padi ke Jagung—untuk
              melihat perbandingannya secara langsung.
            </p>
            <Link
              href="/sign-in?redirect=/dashboard"
              className="group inline-flex items-center gap-1.5 bg-[var(--primary)] hover:bg-[var(--primary)]/90 text-[var(--on-primary)] text-xs font-semibold px-4 py-2 rounded-full transition-all duration-200 hover:-translate-y-0.5 shadow-sm"
            >
              <span>BUKA SIMULASI</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-200" />
            </Link>
          </div>
          <div className="order-1 md:order-2 relative group flex items-center justify-center py-4">
            <div
              aria-hidden="true"
              className="absolute inset-x-2 inset-y-0 rotate-3 scale-105 bg-[var(--surface-elevated)] rounded-[42%_58%_48%_52%/52%_44%_56%_48%] transition-transform duration-500 group-hover:rotate-0"
            />
            <div className="relative z-10 w-full overflow-hidden rounded-[54%_46%_42%_58%/46%_55%_45%_54%] shadow-sm group-hover:shadow-md transition-shadow duration-300">
              <img
                src="https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=800&q=80"
                alt="Diskusi Rencana Tanam"
                className="w-full h-56 md:h-64 object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ================= HIGHLIGHT BANNER (VIBRANT & MODERN) ================= */}
      <section className="relative my-8 bg-gradient-to-br from-[#E4EFD5] via-[#EEF5E4] to-[#D8E7C5] overflow-hidden">
        {/* Lengkungan Atas */}
        <div className="w-full overflow-hidden leading-none bg-[var(--surface)]">
          <svg
            viewBox="0 0 1440 60"
            className="w-full h-8 md:h-12"
            preserveAspectRatio="none"
          >
            <path d="M0,40 Q720,0 1440,40 L1440,60 L0,60 Z" fill="#E4EFD5" />
          </svg>
        </div>

        {/* Dekorasi Blur Glow Halus */}
        <div
          aria-hidden="true"
          className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[var(--crop-padi)]/20 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-[var(--primary)]/15 blur-3xl pointer-events-none"
        />

        <div className="relative z-10 max-w-5xl mx-auto px-6 py-14 md:py-20 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          {/* Kolom Kiri: Visual + Floating Badges */}
          <div className="flex justify-center">
            <div className="relative group w-full max-w-sm">
              <div
                aria-hidden="true"
                className="absolute inset-0 -rotate-3 scale-[1.03] rounded-[36px] bg-gradient-to-tr from-[var(--primary)]/20 via-[#B7D394]/50 to-[var(--crop-jagung)]/30 transition-transform duration-500 group-hover:rotate-0"
              />

              <div className="relative rounded-[32px] bg-[var(--surface)] p-2.5 shadow-xl border border-white/80 overflow-hidden">
                <div className="relative h-60 md:h-68 w-full rounded-[24px] overflow-hidden">
                  <img
                    src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80"
                    alt="Tampilan Lahan Petak.in"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />

                  <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 bg-[var(--surface)]/95 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-semibold text-[var(--primary)] shadow-sm">
                      <span className="w-2 h-2 rounded-full bg-[var(--crop-padi)]" />
                      Peta 3D · Zona A sampai D
                    </span>
                  </div>
                </div>
              </div>

              {/* Floating Badge Kanan Atas */}
              <div className="hidden sm:flex items-center gap-2 absolute -top-4 -right-4 bg-white/95 backdrop-blur-md border border-[var(--outline)] px-3.5 py-2 rounded-2xl shadow-lg">
                <span className="w-7 h-7 rounded-xl bg-[#E8F3DC] flex items-center justify-center text-[var(--primary)] text-xs font-bold">
                  3D
                </span>
                <div className="leading-tight">
                  <p className="text-[10px] font-bold text-[var(--on-surface)]">
                    Visual Jelas
                  </p>
                  <p className="text-[9px] text-[var(--text-muted)]">
                    Elevasi &amp; drainase
                  </p>
                </div>
              </div>

              {/* Floating Badge Kiri Bawah */}
              <div className="hidden sm:flex items-center gap-2 absolute -bottom-4 -left-4 bg-[var(--primary)] text-[var(--on-primary)] px-3.5 py-2 rounded-2xl shadow-lg">
                <span className="w-2 h-2 rounded-full bg-[var(--crop-jagung)]" />
                <div className="leading-tight">
                  <p className="text-[10px] font-bold">Kendali Penuh</p>
                  <p className="text-[9px] opacity-80">Keputusan di tanganmu</p>
                </div>
              </div>
            </div>
          </div>

          {/* Kolom Kanan: Copy + Highlight Pills */}
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 border border-[var(--outline)] text-[10px] font-semibold uppercase tracking-wider text-[var(--primary)] mb-4 shadow-sm">
              Alat Bantu Keputusan
            </div>

            <h2 className="text-2xl md:text-3xl font-bold mb-3.5 leading-snug text-[var(--on-surface)]">
              Membantu menimbang,{" "}
              <span className="text-[var(--primary)]">bukan menggantikan</span>{" "}
              keputusanmu.
            </h2>

            <p className="text-xs md:text-sm text-[var(--on-surface)]/75 leading-relaxed mb-3">
              Pengalaman di lapangan tetap yang utama. petak.in hadir sebagai
              teman diskusi yang merangkum kondisi fisik lahan, risiko cuaca,
              dan sinyal harga agar rencana tanam lebih matang.
            </p>
            <p className="text-xs md:text-sm text-[var(--on-surface)]/75 leading-relaxed mb-5">
              Setiap rekomendasi disertai alasan yang mudah dibaca, sehingga
              keputusan akhir tetap sepenuhnya berada di tanganmu.
            </p>

            {/* Pill Poin Keunggulan */}
            <div className="flex flex-wrap gap-2 mb-7">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 border border-[var(--outline)] text-[11px] font-medium text-[var(--on-surface)] shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--crop-padi)]" />
                Alasan Mudah Dipahami
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 border border-[var(--outline)] text-[11px] font-medium text-[var(--on-surface)] shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--crop-jagung)]" />
                Data Lahan &amp; Pasar
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 border border-[var(--outline)] text-[11px] font-medium text-[var(--on-surface)] shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--crop-cabai)]" />
                Ekspor Ringkasan PDF
              </span>
            </div>

            <Link
              href="/sign-in?redirect=/dashboard"
              className="group inline-flex items-center gap-2 bg-[var(--primary)] hover:bg-[var(--primary)]/90 text-[var(--on-primary)] text-xs font-semibold px-6 py-3 rounded-full transition-all duration-200 hover:-translate-y-0.5 shadow-md hover:shadow-lg"
            >
              <span>MASUK KE RUANG KERJA</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-200" />
            </Link>
          </div>
        </div>

        {/* Lengkungan Bawah */}
        <div className="w-full overflow-hidden leading-none bg-[var(--surface)]">
          <svg
            viewBox="0 0 1440 60"
            className="w-full h-8 md:h-12"
            preserveAspectRatio="none"
          >
            <path d="M0,20 Q720,60 1440,20 L1440,0 L0,0 Z" fill="#D8E7C5" />
          </svg>
        </div>
      </section>

      {/* ================= PEMETAAN ZONA LAHAN 3D ================= */}
      <section id="zona-3d" className="max-w-5xl mx-auto px-6 py-16">
        <div className="text-center max-w-md mx-auto mb-10">
          <h2 className="text-xl md:text-2xl font-bold mb-2">
            Pembagian Zona Lahan
          </h2>
          <p className="text-xs md:text-sm text-[var(--text-muted)]">
            Setiap blok lahan dinilai dari kondisi tanah, aliran air, dan
            peluang pasarnya masing-masing.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {/* Card Padi */}
          <div className="group relative rounded-3xl overflow-hidden border border-[var(--outline)] h-64 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
            <img
              src="/padi.jpg"
              alt="Zona A Padi"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--crop-padi)]" />
                <span className="text-xs font-semibold">Zona A · Padi</span>
              </div>
              <span className="text-[11px] font-mono opacity-90">
                Lahan Basah
              </span>
            </div>
          </div>
          
          {/* Card Cabai */}
          <div className="group relative rounded-3xl overflow-hidden border border-[var(--outline)] h-64 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
            <img
              src="https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=600&q=80"
              alt="Zona B Cabai"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--crop-cabai)]" />
                <span className="text-xs font-semibold">Zona B · Cabai</span>
              </div>
              <span className="text-[11px] font-mono opacity-90">
                Minat Tinggi
              </span>
            </div>
          </div>

          {/* Card Jagung */}
          <div className="group relative rounded-3xl overflow-hidden border border-[var(--outline)] h-64 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
            <img
              src="https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=600&q=80"
              alt="Zona C Jagung"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--crop-jagung)]" />
                <span className="text-xs font-semibold">Zona C · Jagung</span>
              </div>
              <span className="text-[11px] font-mono opacity-90">
                Harga Stabil
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Preview Row */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--primary)] mb-2">
              <Rotate3d className="w-4 h-4" />
              <span>Coba Putar Model Lahan 3D</span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mb-3">
              Tampilan 4 Zona · Bisa dilihat dari atas atau samping
            </p>
            <h3 className="text-lg md:text-xl font-bold leading-snug mb-3">
              Lihat tinggi-rendah permukaan tanah dan titik rawan genangan
              secara langsung sebelum menentukan pembagian petak tanam.
            </h3>
            <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>Geser pratinjau di samping untuk mencoba sudut pandang</span>
            </p>
          </div>

          <InteractiveLandPreview />
        </div>
      </section>

      <SectionDivider />

      {/* ================= PENGGUNA PLATFORM ================= */}
      <section id="pengguna" className="max-w-5xl mx-auto px-6 py-16">
        <div className="text-center max-w-md mx-auto mb-10">
          <h2 className="text-xl md:text-2xl font-bold mb-2">
            Cocok Digunakan Oleh
          </h2>
          <p className="text-xs md:text-sm text-[var(--text-muted)]">
            Dibuat agar mudah dipahami baik oleh pengelola usaha tani maupun tim
            yang bekerja langsung di lapangan.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="group rounded-2xl bg-[var(--surface)] border border-[var(--outline)] overflow-hidden hover:shadow-md hover:-translate-y-1 transition-all duration-300">
            <div className="overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=600&q=80"
                alt="Pengelola Lahan"
                className="w-full h-40 object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className="p-4">
              <h3 className="text-sm font-bold mb-1">
                Pengelola Lahan &amp; Agribisnis
              </h3>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Membandingkan risiko lahan dan peluang pasar dengan lebih cepat
                sebelum menentukan komoditas tiap musim.
              </p>
            </div>
          </div>

          <div className="group rounded-2xl bg-[var(--surface)] border border-[var(--outline)] overflow-hidden hover:shadow-md hover:-translate-y-1 transition-all duration-300">
            <div className="overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=600&q=80"
                alt="Koperasi Tani"
                className="w-full h-40 object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className="p-4">
              <h3 className="text-sm font-bold mb-1">
                Pengurus Koperasi Tani
              </h3>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Menyelaraskan pembagian tanaman di lahan anggota agar hasil
                panen lebih seimbang dan tidak menumpuk di satu komoditas.
              </p>
            </div>
          </div>

          <div className="group rounded-2xl bg-[var(--surface)] border border-[var(--outline)] overflow-hidden hover:shadow-md hover:-translate-y-1 transition-all duration-300">
            <div className="overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=600&q=80"
                alt="Tim Lapangan"
                className="w-full h-40 object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
            <div className="p-4">
              <h3 className="text-sm font-bold mb-1">Petani &amp; Tim Lapangan</h3>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Menerima ringkasan peta pembagian zona dalam bentuk PDF yang
                jelas dan mudah dibaca di lokasi lahan.
              </p>
            </div>
          </div>
        </div>
      </section>

      <SectionDivider />

      {/* ================= CATATAN TRANSPARANSI ================= */}
      <div className="max-w-5xl mx-auto px-6 py-10">
        <div className="flex items-start gap-2.5 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--outline)] px-4 py-3 text-[11px] text-[var(--text-muted)]">
          <Info className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
          <p>
            <strong className="text-[var(--on-surface)]">Catatan:</strong>{" "}
            petak.in dibuat sebagai alat bantu pertimbangan perencanaan tanam
            dan tidak menjanjikan angka keuntungan, biaya modal, atau jadwal
            panen pasti. Keputusan akhir tetap berada di tangan pengguna.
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
              Bantu petakan lahan 3D dan pertimbangkan rencana tanam dengan
              lebih tenang.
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

          {/* Menu */}
          <div className="space-y-2">
            <h4 className="font-bold text-[var(--on-surface)]">Navigasi</h4>
            <ul className="space-y-1.5 text-[var(--text-muted)]">
              <li>
                <a
                  href="#cara-kerja"
                  onClick={(e) =>
                    handleSmoothScroll(e, "#cara-kerja", "cara-kerja")
                  }
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Cara Kerja
                </a>
              </li>
              <li>
                <Link
                  href="/sign-in?redirect=/dashboard"
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Masuk Ruang Kerja
                </Link>
              </li>
              <li>
                <a
                  href="#zona-3d"
                  onClick={(e) => handleSmoothScroll(e, "#zona-3d", "zona-3d")}
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Peta Lahan
                </a>
              </li>
              <li>
                <a
                  href="#pengguna"
                  onClick={(e) =>
                    handleSmoothScroll(e, "#pengguna", "pengguna")
                  }
                  className="hover:text-[var(--primary)] transition-colors"
                >
                  Untuk Siapa
                </a>
              </li>
            </ul>
          </div>

          {/* Fitur */}
          <div className="space-y-2">
            <h4 className="font-bold text-[var(--on-surface)]">Fitur Utama</h4>
            <ul className="space-y-1.5 text-[var(--text-muted)]">
              <li>Peta Lahan 3D</li>
              <li>Info Cuaca &amp; Pasar</li>
              <li>Uji Skenario Tanam</li>
              <li>Ringkasan PDF</li>
            </ul>
          </div>
        </div>

        <div className="relative z-10 max-w-5xl mx-auto px-6 mt-12 pt-6 border-t border-[var(--outline)]/60 text-center text-[11px] text-[var(--text-muted)]">
          © 2026 petak.in · Perencanaan Lahan Berbasis 3D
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
          <polygon
            points="124.5,38 140,74 109,74"
            fill="#4A8614"
            opacity="0.65"
          />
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
          <polygon
            points="1299,36 1315,74 1283,74"
            fill="#4A8614"
            opacity="0.65"
          />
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