'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import Lenis from 'lenis';
import { useLenis } from 'lenis/react';
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  Layers,
  TrendingUp,
  CloudSun,
  Check,
  ShieldCheck,
} from 'lucide-react';

interface AuthSplitLayoutProps {
  initialMode?: 'login' | 'register';
}

export default function AuthSplitLayout({ initialMode = 'register' }: AuthSplitLayoutProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(true);
  const [rememberMe, setRememberMe] = useState(true);
  const rightPanelRef = useRef<HTMLDivElement>(null);
  const rootLenis = useLenis();

  const isRegister = mode === 'register';

  const handleModeChange = (nextMode: 'login' | 'register') => {
    if (nextMode === mode) return;
    setMode(nextMode);

    const panel = rightPanelRef.current;
    if (panel && panel.scrollTop > 0) {
      const nestedLenis = Lenis.get(panel);
      if (nestedLenis) {
        nestedLenis.scrollTo(0, { duration: 0.65 });
      } else {
        panel.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else if (typeof window !== 'undefined' && window.scrollY > 0) {
      if (rootLenis) {
        rootLenis.scrollTo(0, { duration: 0.65 });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Hubungkan ke Clerk (useSignIn / useSignUp) atau API auth kamu di sini
    console.log('Form submitted:', mode);
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:h-screen lg:grid-cols-2 lg:overflow-hidden bg-[#F8F8F4] text-[#1F241D]">
      {/* ================= PANEL KIRI (Visual & Value Prop) ================= */}
      <div className="relative hidden lg:sticky lg:top-0 lg:flex lg:h-screen flex-col justify-between p-10 xl:p-12 overflow-hidden bg-[#E7F0DF]">
        {/* Background Grid + Garis Kontur Halus */}
        <div
          className="absolute inset-0 opacity-40 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #C5D5B8 1px, transparent 1px), linear-gradient(to bottom, #C5D5B8 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        {/* Brand & Copy */}
        <div className="relative z-10 max-w-lg shrink-0">
          <div className="flex items-center gap-2.5 mb-8 xl:mb-10">
            <img
              src="/logo%20petak.in.svg"
              alt="Logo Petak.in"
              className="h-10 w-auto shrink-0 object-contain"
            />
            <div>
              <h1 className="text-xl font-bold leading-none text-[#1F241D]">Petak.in</h1>
              <p className="text-xs text-[#55644C] mt-0.5">Spatial Decision Twin</p>
            </div>
          </div>

          <h2 className="text-[28px] font-bold tracking-tight leading-snug text-[#1F241D]">
            Perencanaan Tanam Presisi Berbasis Spasial 3D
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#4E5B46]">
            Kolaborasi koperasi tani dan AI untuk keputusan tanam yang terukur. Uji kecocokan
            kontur lahan, baca peluang pasar, dan mitigasi risiko cuaca sebelum musim tanam
            dimulai.
          </p>

          <ul className="mt-6 space-y-3 text-sm font-medium text-[#2C3A24]">
            <li className="flex items-center gap-3">
              <Layers className="w-4 h-4 text-[#325711]" />
              <span>Pemodelan Topografi Lahan 3D</span>
            </li>
            <li className="flex items-center gap-3">
              <TrendingUp className="w-4 h-4 text-[#325711]" />
              <span>Rekomendasi Komoditas &amp; Tren Pasar AI</span>
            </li>
            <li className="flex items-center gap-3">
              <CloudSun className="w-4 h-4 text-[#325711]" />
              <span>Simulasi Risiko Cuaca &amp; Skenario What-If</span>
            </li>
          </ul>
        </div>

        {/* Ilustrasi Lahan 3D & Badge Zona */}
        <div className="relative z-10 mt-6 xl:mt-8 flex-1 min-h-0 flex items-center justify-center">
          <div className="relative h-full w-full max-w-md flex items-center justify-center">
            {/* Ganti src dengan path gambar ilustrasi lahan 3D di folder public/ */}
            <img
              src="/terrain-isometric.png"
              alt="Ilustrasi 3D Lahan Petak.in"
              className="max-h-full max-w-full w-auto h-auto object-contain drop-shadow-xl"
            />
          </div>
        </div>
      </div>

      {/* ================= PANEL KANAN (Form Auth) ================= */}
        <div
          ref={rightPanelRef}
          className="w-full min-h-screen lg:min-h-0 lg:h-screen lg:overflow-y-auto bg-[#F8F8F4]"
        >
          <div className="min-h-screen lg:min-h-full flex items-center justify-center px-6 py-10 sm:px-10 sm:py-12">
            <div className="w-full max-w-[440px]">
              {/* Tombol Kembali ke Beranda */}
              <div className="mb-6">
                <Link
                  href="/"
                  className="group inline-flex items-center gap-1.5 rounded-full bg-[#EAEFE4]/80 hover:bg-[#DFE7D6] border border-[#DCE2D7] px-3.5 py-1.5 text-xs font-medium text-[#3B4A33] hover:text-[#1F241D] transition-all duration-200 active:scale-[0.98]"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-[#325711] transition-transform duration-200 group-hover:-translate-x-0.5" />
                  <span>Kembali ke Beranda</span>
                </Link>
              </div>

              {/* Header Mini */}
              <div className="flex items-center gap-2 text-sm mb-3">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#1F241D]">
                  <img
                    src="/logo%20petak.in.svg"
                    alt="Logo Petak.in"
                    className="h-5 w-auto shrink-0 object-contain"
                  />
                  Petak.in
                </span>
                <span className="text-[#8E9887]">•</span>
                  <span key={`badge-${mode}`} className="font-medium text-[#4B5445] animate-auth-fade-slide">
                    {isRegister ? 'Registrasi Akun' : 'Masuk ke Workspace'}
                  </span>
              </div>

              <h2 className="text-[26px] font-bold tracking-tight text-[#1F241D]">
                Selamat Datang di Petak.in
              </h2>
                <p
                  key={`subtitle-${mode}`}
                  className="mt-1.5 text-sm text-[#5F6859] leading-relaxed animate-auth-fade-slide"
                >
                  {isRegister
                    ? 'Mulai petakan lahan, pantau tren pasar, dan optimalkan rencana tanam Anda.'
                    : 'Masuk ke workspace Anda untuk melanjutkan pemantauan lahan dan simulasi pasar'}
                </p>

                {/* Toggle Tab Daftar / Masuk */}
                  <div className="mt-7 p-1 rounded-xl bg-[#EAEFE4] relative grid grid-cols-2">
                    <div
                      aria-hidden="true"
                      className={`absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-[#325711] shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${isRegister ? 'translate-x-0' : 'translate-x-full'
                        }`}
                    />
                    <button
                      type="button"
                onClick={() => handleModeChange('register')}
                      aria-pressed={isRegister}
                      className={`relative z-10 py-2.5 text-sm font-semibold rounded-lg transition-colors duration-300 cursor-pointer ${isRegister ? 'text-white' : 'text-[#4E5A47] hover:text-[#1F241D]'
                        }`}
                    >
                      Daftar Akun Baru
                    </button>
                    <button
                      type="button"
                onClick={() => handleModeChange('login')}
                      aria-pressed={!isRegister}
                      className={`relative z-10 py-2.5 text-sm font-semibold rounded-lg transition-colors duration-300 cursor-pointer ${!isRegister ? 'text-white' : 'text-[#4E5A47] hover:text-[#1F241D]'
                        }`}
                    >
                      Masuk
                    </button>
                  </div>

                  {/* Form */}
                          <form onSubmit={handleSubmit} className="mt-6">
                            {/* Field khusus Register: Nama Lengkap / Nama Koperasi */}
                            <div
                              aria-hidden={!isRegister}
                              className={`grid transition-[grid-template-rows,opacity,transform] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${isRegister
                                  ? 'grid-rows-[1fr] opacity-100 translate-y-0'
                                  : 'grid-rows-[0fr] opacity-0 -translate-y-2 pointer-events-none'
                                }`}
                            >
                              <div className="overflow-hidden">
                                <div className="px-0.5 pt-0.5 pb-4">
                                  <label className="block text-xs font-semibold text-[#2E3629] mb-1.5">
                                    Nama Lengkap / Nama Koperasi
                                  </label>
                                  <div className="relative">
                                    <User className="w-4 h-4 text-[#7F8978] absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    <input
                                      type="text"
                                      required={isRegister}
                                      disabled={!isRegister}
                                      tabIndex={isRegister ? 0 : -1}
                                      placeholder="cth: Koperasi Tani Mekar Jaya / Ahmad Setiawan"
                                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#DCE2D7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#325711]/30 focus:border-[#325711] placeholder:text-[#98A192] transition-colors"
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>

                              {/* Field Alamat Email */}
                              <div className="px-0.5 pb-4">
                                <label className="block text-xs font-semibold text-[#2E3629] mb-1.5">
                                  Alamat Email
                                </label>
                                <div className="relative">
                                  <Mail className="w-4 h-4 text-[#7F8978] absolute left-3.5 top-1/2 -translate-y-1/2" />
                                  <input
                                    type="email"
                                    required
                                    placeholder={
                                      isRegister ? 'cth: mekarjaya@gmail.com' : 'budisantoso@gmail.com'
                                    }
                                    className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#DCE2D7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#325711]/30 focus:border-[#325711] placeholder:text-[#98A192] transition-colors"
                                  />
                                </div>
                              </div>

                                      {/* Field khusus Register: Nomor WhatsApp / Telepon */}
                                      <div
                                        aria-hidden={!isRegister}
                                        className={`grid transition-[grid-template-rows,opacity,transform] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${isRegister
                                            ? 'grid-rows-[1fr] opacity-100 translate-y-0'
                                            : 'grid-rows-[0fr] opacity-0 -translate-y-2 pointer-events-none'
                                          }`}
                                      >
                                        <div className="overflow-hidden">
                                          <div className="px-0.5 pt-0.5 pb-4">
                                            <label className="block text-xs font-semibold text-[#2E3629] mb-1.5">
                                              Nomor WhatsApp / Telepon
                                            </label>
                                            <div className="flex rounded-lg border border-[#DCE2D7] bg-white overflow-hidden focus-within:ring-2 focus-within:ring-[#325711]/30 focus-within:border-[#325711] transition-colors">
                                              <div className="flex items-center gap-1.5 px-3 bg-[#F6F8F3] border-r border-[#DCE2D7] text-sm font-medium text-[#2E3629]">
                                                <Phone className="w-3.5 h-3.5 text-[#7F8978]" />
                                                <span>+62</span>
                                              </div>
                                              <input
                                                type="tel"
                                                required={isRegister}
                                                disabled={!isRegister}
                                                tabIndex={isRegister ? 0 : -1}
                                                placeholder="cth: 81234567890"
                                                className="w-full px-3.5 py-2.5 text-sm focus:outline-none placeholder:text-[#98A192]"
                                              />
                                            </div>
                                          </div>
                                        </div>
                                      </div>

                                        {/* Field Kata Sandi */}
                                        <div className="px-0.5 pb-4">
                                          <label className="block text-xs font-semibold text-[#2E3629] mb-1.5">
                                            Kata Sandi
                                          </label>
                                          <div className="relative">
                                            <Lock className="w-4 h-4 text-[#7F8978] absolute left-3.5 top-1/2 -translate-y-1/2" />
                                            <input
                                              type={showPassword ? 'text' : 'password'}
                                              required
                                              minLength={isRegister ? 8 : undefined}
                                              placeholder="••••••••••••"
                                              className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-[#DCE2D7] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#325711]/30 focus:border-[#325711] placeholder:text-[#98A192] transition-colors"
                                            />
                                            <button
                                              type="button"
                                              onClick={() => setShowPassword(!showPassword)}
                                              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7F8978] hover:text-[#2E3629] transition-colors cursor-pointer"
                                              aria-label="Toggle password visibility"
                                            >
                                              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                            </button>
                                          </div>
                                          <div
                                            aria-hidden={!isRegister}
                                            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${isRegister ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                                              }`}
                                          >
                                            <div className="overflow-hidden">
                                              <p className="pt-1.5 text-[11px] text-[#6A7463]">
                                                Minimal 8 karakter, kombinasi huruf dan angka
                                              </p>
                                            </div>
                                          </div>
                                        </div>

                                        {/* Checkbox Terms / Remember Me */}
                                              <div key={`checkbox-${mode}`} className="px-0.5 pb-4 animate-auth-fade-slide">
                                                {isRegister ? (
                  <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
                    <button
                      type="button"
                      onClick={() => setAgreed(!agreed)}
                      className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 cursor-pointer ${
                        agreed
                          ? 'bg-[#325711] border-[#325711] text-white'
                          : 'bg-white border-[#C7CFC1]'
                      }`}
                    >
                      {agreed && <Check className="w-3 h-3 stroke-[3]" />}
                    </button>
                    <span className="text-xs text-[#4F5949] leading-relaxed">
                      Saya menyetujui Ketentuan Layanan, Kebijakan Privasi, dan Pemrosesan Data Lahan
                      Petak.in
                    </span>
                  </label>
                                              ) : (
                                              <div className="flex items-center justify-between pt-1">
                                                <label className="flex items-center gap-2 cursor-pointer select-none">
                                                  <button
                                                    type="button"
                                                    onClick={() => setRememberMe(!rememberMe)}
                                                    className={`w-4 h-4 rounded flex items-center justify-center border transition-colors cursor-pointer ${rememberMe
                                                        ? 'bg-[#325711] border-[#325711] text-white'
                                                        : 'bg-white border-[#C7CFC1]'
                                                      }`}
                                                  >
                                                    {rememberMe && <Check className="w-3 h-3 stroke-[3]" />}
                                                  </button>
                                                  <span className="text-xs font-medium text-[#4F5949]">Ingat Saya</span>
                                                </label>
                                                <a
                                                  href="/forgot-password"
                                                  className="text-xs font-medium text-[#325711] underline underline-offset-2 hover:text-[#24400B]"
                                                >
                                                  Lupa kata sandi?
                                                </a>
                                              </div>
                )}
                                          </div>

              {/* Submit Button */}
                                        <button
                                          type="submit"
                                          disabled={isRegister && !agreed}
                                          className="group w-full py-3 px-4 rounded-lg bg-[#325711] hover:bg-[#27460D] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.99] shadow-sm cursor-pointer"
                                        >
                                          <span key={`submit-${mode}`} className="animate-auth-fade-slide">
                                            {isRegister ? 'Buat Akun & Masuk Workspace' : 'Masuk ke Workspace'}
                                          </span>
                                          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                                        </button>
                                      </form>

                                      {/* Divider */}
                                      <div className="my-5 flex items-center gap-3 text-xs text-[#7E8778]">
                                        <div className="h-px flex-1 bg-[#DCE2D7]" />
                                        <span key={`divider-${mode}`} className="animate-auth-fade-slide">
                                          {isRegister ? 'atau daftar dengan' : 'atau masuk dengan'}
                                        </span>
                                        <div className="h-px flex-1 bg-[#DCE2D7]" />
                                      </div>

                                      {/* Google Button */}
                                      <button
                                        type="button"
                                        className="w-full py-2.5 px-4 rounded-lg bg-white hover:bg-[#F4F6F1] border border-[#DCE2D7] text-sm font-semibold text-[#1F241D] flex items-center justify-center gap-2.5 transition-all duration-200 active:scale-[0.99] cursor-pointer"
                                      >
                                        <svg className="w-4 h-4" viewBox="0 0 24 24">
                                          <path
                                            fill="#4285F4"
                                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                          />
                                          <path
                                            fill="#34A853"
                                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                          />
                                          <path
                                            fill="#FBBC05"
                                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                          />
                                          <path
                                            fill="#EA4335"
                                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                          />
                                        </svg>
                                        <span key={`google-${mode}`} className="animate-auth-fade-slide">
                                          {isRegister ? 'Daftar dengan Google' : 'Masuk dengan Google'}
                                        </span>
                                      </button>

                                      {/* Footer Link & Security Note */}
                                        <p
                                          key={`footer-${mode}`}
                                          className="mt-6 text-center text-xs text-[#5F6859] animate-auth-fade-slide"
                                        >
                                          {isRegister ? 'Sudah memiliki akun? ' : 'Belum memiliki akun? '}
                                          <button
                                            type="button"
                                            onClick={() => handleModeChange(isRegister ? 'login' : 'register')}
                                            className="font-semibold text-[#325711] underline underline-offset-2 hover:text-[#24400B] cursor-pointer"
                                          >
                                            {isRegister ? 'Masuk di sini' : 'Daftar di sini'}
                                          </button>
                                        </p>

                                          <p
                                            key={`security-${mode}`}
                                            className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#7D8677] animate-auth-fade-slide"
                                          >
                                            <ShieldCheck className="w-3.5 h-3.5" />
                                            <span>
                                              {isRegister
                                                ? 'Data dan enkripsi dilindungi standar keamanan agribisnis Indonesia'
                                                : 'Sesi masuk dilindungi standar keamanan agribisnis Indonesia'}
                                            </span>
                                          </p>
                                        </div>
                                    </div>
                                  </div>
                                </div>
                              );
}
