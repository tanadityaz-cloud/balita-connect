'use client';

import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Database,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { auth, googleAuthProvider } from '@/lib/firebase';
import {
  PERMISSION_SPECS,
  ROLE_ORDER,
  ROLE_PERMISSIONS,
  ROLE_SPECS,
  TOTAL_ROLE_PERMISSION_MAPPINGS,
} from '@/lib/rbac';
import { cn } from '@/lib/utils';
import type { DemoRole } from '@/lib/types';

interface LoginScreenProps {
  selectedRole: DemoRole;
  onSelectRole: (role: DemoRole) => void;
}

export function LoginScreen({ selectedRole, onSelectRole }: LoginScreenProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const activeSpec = ROLE_SPECS[selectedRole];
  const activePermCount = ROLE_PERMISSIONS[selectedRole].length;

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setError('Jendela login Google ditutup sebelum selesai. Klik tombol di bawah untuk mencoba lagi.');
      } else if (code === 'auth/popup-blocked') {
        setError('Browser memblokir jendela login Google. Izinkan pop-up untuk situs ini lalu coba lagi.');
      } else if (code === 'auth/unauthorized-domain') {
        setError('Domain pratinjau ini belum diotorisasi di Firebase Authentication. Hubungi pengelola sistem.');
      } else {
        setError('Gagal masuk dengan Google. Periksa koneksi internet Anda lalu coba kembali.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF9F0] px-4 py-8 sm:px-6 lg:flex lg:items-center lg:justify-center lg:py-12">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto grid w-full max-w-6xl grid-cols-1 overflow-hidden rounded-[24px] border border-[#E6EAF2] bg-white shadow-[0_18px_48px_rgba(22,35,63,0.08)] lg:grid-cols-12"
      >
        {/* Brand & RBAC Summary Column */}
        <div className="flex flex-col justify-between bg-[#102C7A] p-8 text-white sm:p-10 lg:col-span-5">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#BCE9D7] font-display text-lg font-extrabold text-[#102C7A]">
                B
              </span>
              <div>
                <p className="font-display text-xl font-bold tracking-tight">
                  Balita Center
                </p>
                <p className="text-xs text-[#BCE9D7]">
                  Montessori &amp; Childcare Operating System
                </p>
              </div>
            </div>

            <h1 className="mt-8 font-display text-2xl font-bold leading-snug sm:text-3xl">
              Sistem operasional terpadu dengan penegakan RBAC 10 peran.
            </h1>

            <p className="mt-4 text-sm leading-relaxed text-[#D6E1FA]">
              Setiap peran hanya melihat modul yang diizinkan dan setiap aksi diperiksa langsung pada handler menggunakan {PERMISSION_SPECS.length} konstanta izin dan {TOTAL_ROLE_PERMISSION_MAPPINGS} pemetaan peran-izin.
            </p>
          </div>

          <div className="mt-8 space-y-3 border-t border-white/15 pt-6 text-xs text-[#D6E1FA]">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#BCE9D7]" />
              <span>
                Autentikasi Google OAuth 2.0 + penegakan RBAC 10 peran di navigasi dan handler aksi.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#BCE9D7]" />
              <span>
                Peran Orang Tua terkunci ketat hanya ke Balita Connect untuk data anaknya sendiri.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#BCE9D7]" />
              <span>
                Semua perubahan tersimpan nyata di Cloud Firestore dan terekam pada Jejak Audit.
              </span>
            </div>
          </div>
        </div>

        {/* Role Selector + Google OAuth Sign-In Column */}
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
                  Masuk ke Ruang Kerja · 10 Peran PRD
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#16233F] sm:text-2xl">
                  Pilih peran lalu masuk dengan Google
                </h2>
              </div>
              <span className="rounded-lg border border-[#E6EAF2] bg-[#FFF9F0] px-2.5 py-1 font-mono text-xs font-semibold text-[#173FAD]">
                {ROLE_ORDER.length} Peran · {PERMISSION_SPECS.length} Izin · {TOTAL_ROLE_PERMISSION_MAPPINGS} Pemetaan
              </span>
            </div>

            <p className="mt-2 text-sm text-[#5A6B8A]">
              Pilih salah satu dari 10 peran di bawah untuk memulai sesi sesuai hak aksesnya. Anda juga tetap dapat berpindah peran dari bilah samping setelah masuk.
            </p>

            {/* 10-Role Picker Grid */}
            <fieldset className="mt-5">
              <legend className="sr-only">Pilih peran masuk Balita Center</legend>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {ROLE_ORDER.map((roleKey) => {
                  const spec = ROLE_SPECS[roleKey];
                  const permCount = ROLE_PERMISSIONS[roleKey].length;
                  const isSelected = selectedRole === roleKey;
                  return (
                    <button
                      key={roleKey}
                      type="button"
                      onClick={() => onSelectRole(roleKey)}
                      aria-pressed={isSelected}
                      className={cn(
                        'btn-press flex min-h-[56px] items-start justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors',
                        isSelected
                          ? 'border-[#173FAD] bg-[#F4F8FD]'
                          : 'border-[#E6EAF2] bg-white hover:border-[#173FAD]/40 hover:bg-[#FFF9F0]/60'
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-[#16233F]">
                            {spec.label}
                          </span>
                          {spec.isParentLocked && (
                            <Lock
                              className="h-3.5 w-3.5 shrink-0 text-[#008F83]"
                              aria-label="Terkunci ke anak sendiri"
                            />
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#5A6B8A]">
                          {spec.who}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span
                          className={cn(
                            'rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold',
                            isSelected
                              ? 'bg-[#173FAD] text-white'
                              : 'bg-[#FFF9F0] text-[#5A6B8A]'
                          )}
                        >
                          {permCount} izin
                        </span>
                        {isSelected && (
                          <Check
                            className="h-3.5 w-3.5 text-[#173FAD]"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Selected Role Detail Box */}
            <div className="mt-4 rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/80 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#16233F]">
                  Peran terpilih: <span className="text-[#173FAD]">{activeSpec.label}</span> ({activeSpec.userName})
                </p>
                <span className="font-mono text-[11px] font-semibold text-[#008F83]">
                  {activePermCount}/{PERMISSION_SPECS.length} izin aktif
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#5A6B8A]">
                {activeSpec.coreAccess}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#F3B7B2] bg-[#FDECEA] px-3.5 py-3 text-xs font-medium text-[#8C1D18]"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="btn-press inline-flex min-h-[48px] w-full items-center justify-center gap-3 rounded-xl bg-[#173FAD] px-5 text-sm font-semibold text-white hover:bg-[#102C7A] disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menghubungkan ke Google...
                </>
              ) : (
                <>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-extrabold text-[#173FAD]">
                    G
                  </span>
                  <span>Masuk dengan Google sebagai {activeSpec.label}</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <p className="mt-3 text-center text-xs text-[#5A6B8A]">
              Akun <span className="font-mono font-semibold text-[#16233F]">tanadityaz@gmail.com</span> otomatis ditetapkan sebagai Super Admin terverifikasi. Ruang kerja operasional dimulai bersih di Cloud Firestore.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
