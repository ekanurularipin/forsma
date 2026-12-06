'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import ForsmaIntro from '@/components/ForsmaIntro';

export default function ForsmaProfilePage() {
  const [isEmailConfirmed] = useState(() => {
    if (typeof window === 'undefined') return false;
    const search = window.location.search;
    const hash = window.location.hash;
    return (
      search.includes('code=') ||
      search.includes('confirmed=true') ||
      hash.includes('access_token=') ||
      hash.includes('type=signup')
    );
  });

  return (
    <div className="min-h-screen bg-white text-[#141414] flex flex-col">
      <ForsmaIntro isEmailConfirmed={isEmailConfirmed} />

      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b-2 border-[#141414]/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Image
              src="/logo-forsma.png"
              alt="Logo FORSMA"
              width={48}
              height={48}
              className="h-12 w-12 object-contain"
              priority
            />
            <div>
              <div className="font-black text-xl tracking-tight leading-none">
                <span className="text-[#E11D2A]">FOR</span>
                <span className="text-[#009FE3]">SMA</span>
              </div>
              <p className="text-[11px] font-semibold text-gray-600 uppercase tracking-wider">
                Kec. Mangkubumi • Kota Tasikmalaya
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-gray-700">
            <a href="#tentang" className="hover:text-[#E11D2A] transition-colors">
              Tentang Kami
            </a>
            <a href="#layanan" className="hover:text-[#009FE3] transition-colors">
              Layanan Digital
            </a>
            <a href="#panduan" className="hover:text-[#E11D2A] transition-colors">
              Alur Gateway
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/users"
              className="rounded-xl bg-[#E11D2A] hover:bg-[#c41622] text-white font-bold text-sm px-5 py-2.5 shadow-md shadow-[#E11D2A]/25 transition-all"
            >
              Portal Operator
            </Link>
          </div>
        </div>
      </header>

      {isEmailConfirmed && (
        <div className="bg-[#009FE3] text-white py-3 px-4 text-center text-sm font-semibold flex flex-wrap items-center justify-center gap-3">
          <span>✅ Email Anda berhasil dikonfirmasi! Silakan masuk ke Dashboard Operator.</span>
          <Link
            href="/users"
            className="rounded-lg bg-[#141414] px-3.5 py-1 text-xs font-bold text-white hover:bg-black"
          >
            Masuk Sekarang →
          </Link>
        </div>
      )}

      <section className="relative overflow-hidden bg-linear-to-br from-[#141414] via-[#1c1c1c] to-[#141414] text-white py-20 lg:py-28">
        <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#E11D2A]/20 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#009FE3]/25 blur-3xl" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-[#009FE3]">
              <span className="h-2 w-2 rounded-full bg-[#E11D2A] animate-ping" />
              Sinergi Data Pendidikan Mangkubumi
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black leading-tight tracking-tight">
              Forum Operator Dapodik SD{' '}
              <span className="text-[#E11D2A]">Kecamatan</span>{' '}
              <span className="text-[#009FE3]">Mangkubumi</span>
            </h1>

            <p className="text-base sm:text-lg text-gray-300 leading-relaxed max-w-2xl">
              Wadah kolaborasi, integrasi data pendidikan, dan layanan akses{' '}
              <strong className="text-white">e-Rapor SD Online</strong> bagi seluruh
              Sekolah Dasar di wilayah Kecamatan Mangkubumi, Kota Tasikmalaya.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/users"
                className="rounded-xl bg-linear-to-r from-[#E11D2A] to-[#c81622] px-7 py-3.5 text-sm sm:text-base font-extrabold text-white shadow-lg shadow-[#E11D2A]/30 hover:scale-[1.02] transition-transform"
              >
                Masuk / Daftar Operator →
              </Link>
              <a
                href="#layanan"
                className="rounded-xl border-2 border-[#009FE3] px-7 py-3.5 text-sm sm:text-base font-bold text-[#009FE3] hover:bg-[#009FE3] hover:text-white transition-colors"
              >
                Pelajari Layanan
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <div className="relative p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-sm shadow-2xl">
              <div className="bg-white rounded-2xl p-6 shadow-inner">
                <Image
                  src="/logo-forsma.png"
                  alt="Lambang Resmi FORSMA Mangkubumi Kota Tasikmalaya"
                  width={288}
                  height={288}
                  className="w-64 h-64 sm:w-72 sm:h-72 object-contain mx-auto"
                  priority
                />
              </div>
              <div className="mt-4 text-center">
                <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
                  Kota Tasikmalaya • Jawa Barat
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section id="tentang" className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#E11D2A]">
              Profil Organisasi
            </span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-black text-[#141414]">
              Solid dalam Data, Cepat dalam Pelayanan
            </h2>
            <p className="mt-4 text-gray-600 leading-relaxed">
              FORSMA (Forum Operator Dapodik Sekolah Dasar Kecamatan Mangkubumi) hadir
              menyatukan seluruh tenaga operator sekolah dasar di Kota Tasikmalaya untuk
              saling mendukung akurasi Dapodik, sinkronisasi e-Rapor, dan digitalisasi
              administrasi sekolah.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="rounded-2xl border-2 border-gray-100 p-7 shadow-sm hover:border-[#E11D2A] transition-colors">
              <div className="h-12 w-12 rounded-xl bg-[#E11D2A]/10 text-[#E11D2A] flex items-center justify-center font-black text-xl mb-5">
                01
              </div>
              <h3 className="text-xl font-extrabold mb-2">Integrasi Dapodik & e-Rapor</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Memastikan sinkronisasi data peserta didik, rombel, dan penilaian antar
                aplikasi sekolah berjalan akurat sesuai standar Kemendikdasmen.
              </p>
            </div>

            <div className="rounded-2xl border-2 border-gray-100 p-7 shadow-sm hover:border-[#009FE3] transition-colors">
              <div className="h-12 w-12 rounded-xl bg-[#009FE3]/10 text-[#009FE3] flex items-center justify-center font-black text-xl mb-5">
                02
              </div>
              <h3 className="text-xl font-extrabold mb-2">Gateway Akses e-Rapor Online</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Teknologi subdomain HTTPS khusus tiap sekolah agar guru dapat mengisi nilai
                dari rumah atau HP tanpa perlu instalasi VPN rumit.
              </p>
            </div>

            <div className="rounded-2xl border-2 border-gray-100 p-7 shadow-sm hover:border-[#141414] transition-colors">
              <div className="h-12 w-12 rounded-xl bg-[#141414]/10 text-[#141414] flex items-center justify-center font-black text-xl mb-5">
                03
              </div>
              <h3 className="text-xl font-extrabold mb-2">Solidaritas Operator</h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Pendampingan teknis bersama dan berbagi solusi cepat untuk seluruh operator
                SD negeri maupun swasta di Kecamatan Mangkubumi.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="layanan" className="py-20 bg-gray-50 border-t border-gray-200/80">
        <div id="panduan" className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#009FE3]">
                Layanan Unggulan FORSMA
              </span>
              <h2 className="mt-2 text-3xl font-black text-[#141414]">
                3 Langkah Mengaktifkan e-Rapor Online Sekolah
              </h2>
            </div>
            <Link
              href="/users"
              className="inline-flex items-center justify-center rounded-xl bg-[#141414] hover:bg-black text-white font-bold text-sm px-6 py-3"
            >
              Buat Subdomain Sekolah →
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl p-6 border-l-4 border-[#E11D2A] shadow-sm">
              <p className="text-xs font-bold text-[#E11D2A] uppercase mb-1">Langkah 1</p>
              <h4 className="font-extrabold text-lg mb-2">Daftar & Pilih Subdomain</h4>
              <p className="text-sm text-gray-600">
                Operator mendaftar menggunakan email aktif dan menentukan nama subdomain
                sekolah (contoh: <code>sdnmangkubumi.forsma.dpdns.org</code>).
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border-l-4 border-[#009FE3] shadow-sm">
              <p className="text-xs font-bold text-[#009FE3] uppercase mb-1">Langkah 2</p>
              <h4 className="font-extrabold text-lg mb-2">Jalankan 1x Klik Installer</h4>
              <p className="text-sm text-gray-600">
                Unduh file <code>install-sekolah.bat</code> lalu klik kanan{' '}
                <strong>Run as administrator</strong> pada laptop server e-Rapor.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border-l-4 border-[#141414] shadow-sm">
              <p className="text-xs font-bold text-[#141414] uppercase mb-1">Langkah 3</p>
              <h4 className="font-extrabold text-lg mb-2">Bagikan Link ke Guru</h4>
              <p className="text-sm text-gray-600">
                Guru langsung bisa membuka link HTTPS sekolah dari HP maupun laptop di rumah
                untuk pengisian nilai rapor secara online.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="mt-auto bg-[#141414] text-gray-400 py-10 border-t-4 border-[#E11D2A]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Image
              src="/logo-forsma.png"
              alt="Logo FORSMA"
              width={36}
              height={36}
              className="h-9 w-9 object-contain bg-white rounded-full p-0.5"
            />
            <span className="text-sm font-semibold text-white">
              FORSMA Kecamatan Mangkubumi — Kota Tasikmalaya
            </span>
          </div>
          <p className="text-xs">
            © 2026 Forum Operator Dapodik SD Kec. Mangkubumi.
          </p>

        </div>
      </footer>
    </div>
  );
}
