'use client';

import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Database,
  FlaskConical,
  Loader2,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { auth, googleAuthProvider } from '@/lib/firebase-auth-client';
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
  selectedDemoRole: DemoRole;
  onSelectDemoRole: (role: DemoRole) => void;
  onEnterDemoMode: (role: DemoRole) => void;
}

type AuthTab = 'operational' | 'demo';

export function LoginScreen({
  selectedDemoRole,
  onSelectDemoRole,
  onEnterDemoMode,
}: LoginScreenProps) {
  const [activeTab, setActiveTab] = useState<AuthTab>('operational');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const activeSpec = ROLE_SPECS[selectedDemoRole];
  const activePermCount = ROLE_PERMISSIONS[selectedDemoRole].length;

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setError(
          'Jendela login Google ditutup sebelum selesai. Klik tombol di bawah untuk mencoba lagi.'
        );
      } else if (code === 'auth/popup-blocked') {
        setError(
          'Browser memblokir jendela login Google. Izinkan pop-up untuk situs ini lalu coba lagi.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setError(
          'Domain pratinjau ini belum diotorisasi di Firebase Authentication. Hubungi pengelola sistem.'
        );
      } else {
        setError(
          'Gagal masuk dengan Google. Periksa koneksi internet Anda lalu coba kembali.'
        );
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
              Akses ruang kerja operasional sesuai peran resmi dari admin sekolah.
            </h1>

            <p className="mt-4 text-sm leading-relaxed text-[#D6E1FA]">
              Pada Mode Operasional, peran tidak dipilih di layar masuk. Setelah autentikasi Google, sistem membaca penetapan peran, cabang, dan kelas ampu dari dokumen pengguna workspace yang dibuat oleh Super Admin atau Owner.
            </p>
          </div>

          <div className="mt-8 space-y-3 border-t border-white/15 pt-6 text-xs text-[#D6E1FA]">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#BCE9D7]" />
              <span>
                Penegakan RBAC {ROLE_ORDER.length} peran, {PERMISSION_SPECS.length} konstanta izin, dan {TOTAL_ROLE_PERMISSION_MAPPINGS} pemetaan peran-izin di sisi navigasi, handler, dan Firestore Rules.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#BCE9D7]" />
              <span>
                Akun Google yang belum diundang atau belum diberi peran oleh admin sekolah otomatis ditolak masuk ke modul mana pun.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#BCE9D7]" />
              <span>
                Pemilih 10 peran contoh terpisah penuh di Mode Demo (sandbox terisolasi, tidak pernah menulis ke data operasional).
              </span>
            </div>
          </div>
        </div>

        {/* Auth Column: Operational Mode vs Demo Mode */}
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
          <div>
            {/* Mode Switcher Tabs */}
            <div
              role="tablist"
              aria-label="Pilih mode masuk Balita Center"
              className="grid grid-cols-1 gap-2 rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0] p-1.5 sm:grid-cols-2"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'operational'}
                onClick={() => {
                  setActiveTab('operational');
                  setError('');
                }}
                className={cn(
                  'btn-press flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors',
                  activeTab === 'operational'
                    ? 'bg-[#173FAD] text-white'
                    : 'text-[#5A6B8A] hover:text-[#16233F]'
                )}
              >
                <UserCheck className="h-4 w-4 shrink-0" />
                <span>Masuk Akun Sekolah (Operasional)</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'demo'}
                onClick={() => {
                  setActiveTab('demo');
                  setError('');
                }}
                className={cn(
                  'btn-press flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors',
                  activeTab === 'demo'
                    ? 'bg-[#B45309] text-white'
                    : 'text-[#5A6B8A] hover:text-[#16233F]'
                )}
              >
                <FlaskConical className="h-4 w-4 shrink-0" />
                <span>Masuk sebagai peran contoh (Mode Demo)</span>
              </button>
            </div>

            {activeTab === 'operational' ? (
              <div className="mt-6 space-y-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
                    Mode Operasional · Peran Berbasis Akun Asli
                  </p>
                  <h2 className="mt-1 font-display text-xl font-bold text-[#16233F] sm:text-2xl">
                    Masuk dengan akun Google sekolah Anda
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#5A6B8A]">
                    Tidak ada pemilihan peran di halaman ini. Setelah Anda masuk dengan Google, Balita Center langsung mencocokkan email Anda dengan daftar pengguna resmi di Cloud Firestore.
                  </p>
                </div>

                <div className="space-y-3 rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/75 p-4 text-xs text-[#16233F]">
                  <p className="font-semibold text-[#102C7A]">
                    Bagaimana hak akses akun operasional ditentukan:
                  </p>
                  <ul className="space-y-2 text-[#5A6B8A]">
                    <li className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008F83]" />
                      <span>
                        Akun staf yang telah diundang lewat modul <strong className="text-[#16233F]">Pengguna</strong> otomatis masuk dengan peran, cabang, dan kelas ampu yang ditetapkan.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008F83]" />
                      <span>
                        Akun <span className="font-mono font-semibold text-[#16233F]">tanadityaz@gmail.com</span> terverifikasi sebagai Super Admin utama workspace.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B3261E]" />
                      <span>
                        Akun Google tanpa penetapan peran atau berstatus nonaktif tidak dapat membuka modul apa pun.
                      </span>
                    </li>
                  </ul>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-[#F3B7B2] bg-[#FDECEA] px-3.5 py-3 text-xs font-medium text-[#8C1D18]"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-6">
                <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#E5B84B] bg-[#FFF4D6] px-3.5 py-3 text-xs text-[#5C3A00]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                  <div>
                    <p className="font-semibold">
                      Masuk sebagai peran contoh (Mode Demo)
                    </p>
                    <p className="mt-0.5 leading-relaxed">
                      Semua data di Mode Demo adalah data contoh di memori lokal. Perubahan di Mode Demo tidak tersimpan ke Cloud Firestore dan tidak memengaruhi akun operasional.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#B45309]">
                      Mode Demo · Pemilih 10 Peran Contoh
                    </p>
                    <h2 className="mt-0.5 font-display text-xl font-bold text-[#16233F]">
                      Masuk sebagai peran contoh (Mode Demo)
                    </h2>
                  </div>
                  <span className="rounded-lg border border-[#E6EAF2] bg-[#FFF9F0] px-2.5 py-1 font-mono text-xs font-semibold text-[#173FAD]">
                    {ROLE_ORDER.length} Peran · {PERMISSION_SPECS.length} Izin
                  </span>
                </div>

                {/* 10-Role Picker Grid (DEMO MODE ONLY) */}
                <fieldset className="mt-4">
                  <legend className="sr-only">
                    Pilih peran contoh untuk Mode Demo Balita Center
                  </legend>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {ROLE_ORDER.map((roleKey) => {
                      const spec = ROLE_SPECS[roleKey];
                      const permCount = ROLE_PERMISSIONS[roleKey].length;
                      const isSelected = selectedDemoRole === roleKey;
                      return (
                        <button
                          key={roleKey}
                          type="button"
                          onClick={() => onSelectDemoRole(roleKey)}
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

                {/* Selected Demo Role Detail Box */}
                <div className="mt-4 rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/80 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#16233F]">
                      Peran contoh terpilih:{' '}
                      <span className="text-[#173FAD]">{activeSpec.label}</span> (
                      {activeSpec.userName})
                    </p>
                    <span className="font-mono text-[11px] font-semibold text-[#008F83]">
                      {activePermCount}/{PERMISSION_SPECS.length} izin aktif
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#5A6B8A]">
                    {activeSpec.coreAccess}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6">
            {activeTab === 'operational' ? (
              <>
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
                      <span>Masuk dengan Google (Akun Sekolah)</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
                <p className="mt-3 text-center text-xs text-[#5A6B8A]">
                  Ingin mencoba simulasi 10 peran dengan data contoh? Buka tab{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('demo')}
                    className="font-semibold text-[#173FAD] underline-offset-2 hover:underline"
                  >
                    Masuk sebagai peran contoh (Mode Demo)
                  </button>
                  .
                </p>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onEnterDemoMode(selectedDemoRole)}
                  className="btn-press inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#B45309] px-5 text-sm font-semibold text-white hover:bg-[#92400E]"
                >
                  <FlaskConical className="h-4 w-4" />
                  <span>
                    Masuk sebagai {activeSpec.label} (Mode Demo)
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <p className="mt-3 text-center text-xs text-[#5A6B8A]">
                  Sesi Mode Demo bersifat sementara dengan banner kuning permanen dan dapat keluar kapan saja ke layar login operasional.
                </p>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
