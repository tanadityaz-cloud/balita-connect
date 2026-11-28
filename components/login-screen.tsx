'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { signInWithPopup } from 'firebase/auth';
import {
  AlertCircle,
  BookOpenCheck,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { auth, googleAuthProvider } from '@/lib/firebase';

interface LoginScreenProps {
  externalError?: string;
}

function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: string }).code)
      : '';

  if (code === 'auth/popup-closed-by-user') {
    return 'Jendela masuk Google ditutup sebelum selesai. Klik tombol di bawah untuk mencoba lagi.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Peramban memblokir jendela masuk Google. Izinkan pop-up untuk situs ini lalu coba kembali.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Koneksi internet terputus saat menghubungi layanan autentikasi Google.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Domain aplikasi belum terdaftar di Firebase Auth. Hubungi administrator proyek.';
  }
  return 'Gagal masuk dengan akun Google. Silakan coba kembali beberapa saat lagi.';
}

export function LoginScreen({ externalError }: LoginScreenProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const visibleError = error || externalError || '';

  return (
    <div className="min-h-screen w-full bg-[#FFF9F0] lg:grid lg:grid-cols-12">
      {/* Left Brand Panel */}
      <div className="relative flex flex-col justify-between overflow-hidden bg-[#102C7A] px-6 py-10 text-white sm:px-10 lg:col-span-6 lg:px-14 lg:py-14">
        {/* Purposeful soft Montessori geometric circles echoing brand palette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-20 h-72 w-72 rounded-full bg-[#008F83]/22"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 right-12 h-80 w-80 rounded-full bg-[#BCE9D7]/12"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#BCE9D7] font-display text-lg font-extrabold text-[#102C7A]">
            B
          </div>
          <span className="font-display text-xl font-bold tracking-tight text-white">
            Balita Center
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 my-10 max-w-lg lg:my-0"
        >
          <p className="text-sm font-medium text-[#BCE9D7]">
            Sistem Operasi Montessori &amp; Childcare
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight text-white [text-wrap:balance] sm:text-4xl">
            Satu ruang kerja operasional untuk seluruh cabang, dengan laporan harian sebagai inti.
          </h1>

          <div className="mt-8 space-y-4">
            <div className="flex items-start gap-3.5 rounded-2xl bg-white/8 p-4">
              <BookOpenCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#BCE9D7]" />
              <div>
                <p className="text-sm font-semibold text-white">
                  Alur review laporan harian yang terjaga hingga lapisan database
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-[#DCE6FA]">
                  Laporan baru bisa terbit ke Balita Connect setelah fasilitator, aktivitas apparatus berbintang, dan foto dokumentasi lengkap.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 rounded-2xl bg-white/8 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#BCE9D7]" />
              <div>
                <p className="text-sm font-semibold text-white">
                  Kurikulum Montessori, SPP online, dan Buku Kas tersimpan persisten
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-[#DCE6FA]">
                  Perubahan laporan, status kehadiran, tagihan SPP, dan Bank Pengetahuan Ailsa langsung tersimpan ke Cloud Firestore ruang kerja Anda.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 rounded-2xl bg-white/8 p-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#BCE9D7]" />
              <div>
                <p className="text-sm font-semibold text-white">
                  Autentikasi Google OAuth 2.0 dan perlindungan data anak
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-[#DCE6FA]">
                  Setiap ruang kerja terisolasi per akun Google terverifikasi, sementara Ailsa menolak permintaan data pribadi anak melalui pra-pengawal server.
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        <div className="relative z-10 text-xs text-[#C7D6F5]">
          Balita Center · Cloud Firestore &amp; Google OAuth 2.0 Aktif
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="flex items-center justify-center px-6 py-12 sm:px-10 lg:col-span-6 lg:px-16">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md rounded-[20px] border border-[#E6EAF2] bg-white p-7 sm:p-9"
        >
          <h2 className="font-display text-2xl font-bold text-[#16233F]">
            Masuk ke Balita Center
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#5A6B8A]">
            Gunakan akun Google Anda untuk membuka ruang kerja Balita Center yang tersimpan persisten di Cloud Firestore.
          </p>

          <div className="mt-7 space-y-4">
            {visibleError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[#F6C5C0] bg-[#FDECEA] px-3.5 py-3 text-sm text-[#B3261E]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{visibleError}</span>
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="btn-press flex w-full min-h-[50px] items-center justify-center gap-3 rounded-xl bg-[#173FAD] px-5 py-3 text-sm font-semibold text-white hover:bg-[#102C7A] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Memverifikasi akun Google...</span>
                </>
              ) : (
                <>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white">
                    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                      />
                    </svg>
                  </span>
                  <span>Masuk dengan Google</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-6 rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0] p-4 text-xs leading-relaxed text-[#5A6B8A]">
            <p className="font-semibold text-[#16233F]">
              Apa yang disiapkan saat pertama masuk:
            </p>
            <p className="mt-1">
              Sistem otomatis menyiapkan ruang kerja pribadi di Cloud Firestore dengan data awal Cabang Malang, Batu, dan Surabaya yang dapat Anda ubah, simpan, atau atur ulang kapan saja di menu Pengaturan.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
