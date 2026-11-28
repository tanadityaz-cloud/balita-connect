'use client';

import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Database,
  Loader2,
  RotateCcw,
  Server,
  Shield,
} from 'lucide-react';
import { StatusChip } from '@/components/ui-primitives';
import { INITIAL_ORGANIZATION, RBAC_ROLES_PRD } from '@/lib/seed-data';
import type { Branch } from '@/lib/types';

export type LlmProviderOption =
  | 'Gemini'
  | 'DeepSeek'
  | 'Claude'
  | 'OpenAI'
  | 'Kustom';

interface SettingsViewProps {
  branches: Branch[];
  activeProvider: LlmProviderOption;
  userEmail: string;
  onChangeProvider: (provider: LlmProviderOption) => void;
  onResetWorkspaceData: () => Promise<void>;
}

const PROVIDERS: { id: LlmProviderOption; note: string }[] = [
  { id: 'Gemini', note: 'Google Gemini (gemini-4-hydrogen, pesan system & konteks digabung di server)' },
  { id: 'DeepSeek', note: 'DeepSeek OpenAI-compatible (dikonfigurasi lewat Secrets server)' },
  { id: 'Claude', note: 'Anthropic Claude API (dikonfigurasi lewat Secrets server)' },
  { id: 'OpenAI', note: 'OpenAI Chat Completions API (dikonfigurasi lewat Secrets server)' },
  { id: 'Kustom', note: 'Endpoint OpenAI-compatible milik sekolah' },
];

export function SettingsView({
  branches,
  activeProvider,
  userEmail,
  onChangeProvider,
  onResetWorkspaceData,
}: SettingsViewProps) {
  const [savedNotice, setSavedNotice] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  const handleSaveProvider = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(
      `Preferensi provider ${activeProvider} tersimpan ke Cloud Firestore ruang kerja Anda.`
    );
  };

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      await onResetWorkspaceData();
      setConfirmReset(false);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Persistent Cloud Workspace & Seed Data Info */}
      <section className="flex flex-col gap-4 rounded-[20px] border border-[#BCE9D7] bg-[#F2FBF7] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusChip label="Cloud Firestore Aktif" tone="teal" />
            <StatusChip label="Data Contoh Awal" tone="neutral" />
          </div>
          <p className="text-sm leading-relaxed text-[#16233F]">
            Ruang kerja akun <strong>{userEmail || 'terverifikasi'}</strong> kini tersimpan persisten di Cloud Firestore. Data awal memakai <strong>Data Contoh</strong> Cabang Malang, Batu, dan Surabaya, dan setiap perubahan Anda akan bertahan meski halaman dimuat ulang.
          </p>
        </div>

        <div className="shrink-0">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#008F83]/30 bg-white px-4 py-2 text-xs font-semibold text-[#0E4D45] hover:bg-[#FFF9F0]"
            >
              <RotateCcw className="h-4 w-4" />
              Atur Ulang Data Contoh
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={resetting}
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] rounded-xl border border-[#E6EAF2] bg-white px-3 text-xs font-semibold text-[#5A6B8A]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={() => void handleConfirmReset()}
                className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#B3261E] px-3.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                {resetting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="h-3.5 w-3.5" />
                )}
                Ya, Reset ke Data Awal
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Organization & Branches */}
      <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Building2 className="h-5 w-5 text-[#173FAD]" />
            <h2 className="font-display text-lg font-bold text-[#16233F]">
              Organisasi Induk &amp; Jaringan Cabang
            </h2>
          </div>
          <StatusChip label="3 Cabang Aktif" tone="neutral" />
        </div>

        <div className="mt-4 rounded-2xl bg-[#FFF9F0] p-4 text-sm">
          <p className="font-display font-bold text-[#16233F]">
            {INITIAL_ORGANIZATION.name}
          </p>
          <p className="mt-0.5 text-xs text-[#5A6B8A]">
            {INITIAL_ORGANIZATION.academicYear} · {branches.length} cabang aktif
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {branches.map((b) => (
            <div
              key={b.id}
              className="rounded-2xl border border-[#E6EAF2] p-4 text-xs"
            >
              <p className="font-display text-sm font-bold text-[#16233F]">
                {b.name}
              </p>
              <p className="mt-1 text-[#5A6B8A]">{b.address}</p>
              <p className="mt-2 text-[#16233F]">
                Kepala Cabang: <strong>{b.principalName}</strong>
              </p>
              <p className="mt-0.5 tabular-nums text-[#5A6B8A]">
                Telp: {b.phone}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Server-Managed Integrations & Ailsa LLM Routing (No API Key Input UI) */}
      <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-6">
        <div className="flex items-center gap-2.5">
          <Server className="h-5 w-5 text-[#173FAD]" />
          <div>
            <h2 className="font-display text-lg font-bold text-[#16233F]">
              Integrasi Server: Ailsa LLM, OpenWA &amp; Pembayaran Online
            </h2>
            <p className="text-xs text-[#5A6B8A]">
              Seluruh kredensial (GEMINI_API_KEY, OPENWA_WEBHOOK_SECRET, PAYMENT_WEBHOOK_SECRET) dikelola aman di variabel lingkungan server dan tidak pernah diminta melalui antarmuka browser.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveProvider} className="mt-5 space-y-4">
          <div>
            <p className="text-sm font-semibold text-[#16233F]">
              Profil Provider LLM Ailsa
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              {PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onChangeProvider(p.id);
                    setSavedNotice('');
                  }}
                  className={`btn-press min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    activeProvider === p.id
                      ? 'border-[#173FAD] bg-[#E8EEFC] text-[#173FAD]'
                      : 'border-[#E6EAF2] bg-white text-[#5A6B8A] hover:text-[#16233F]'
                  }`}
                >
                  {p.id}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-[#5A6B8A]">
              {PROVIDERS.find((p) => p.id === activeProvider)?.note}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-4 text-xs">
              <div className="flex items-center gap-2 font-semibold text-[#16233F]">
                <Database className="h-4 w-4 text-[#008F83]" />
                <span>Endpoint Chat Ailsa</span>
              </div>
              <p className="mt-1.5 font-mono text-[11px] text-[#173FAD]">
                POST /api/ailsa/chat
              </p>
              <p className="mt-1 text-[#5A6B8A]">
                Model server: gemini-4-hydrogen dengan skema sitasi wajib.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-4 text-xs">
              <div className="flex items-center gap-2 font-semibold text-[#16233F]">
                <Server className="h-4 w-4 text-[#008F83]" />
                <span>Webhook OpenWA</span>
              </div>
              <p className="mt-1.5 font-mono text-[11px] text-[#173FAD]">
                POST /api/ailsa/webhook
              </p>
              <p className="mt-1 text-[#5A6B8A]">
                Siap dihubungkan ke OPENWA_API_URL &amp; OPENWA_WEBHOOK_SECRET.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-4 text-xs">
              <div className="flex items-center gap-2 font-semibold text-[#16233F]">
                <Shield className="h-4 w-4 text-[#008F83]" />
                <span>Media &amp; Pembayaran SPP</span>
              </div>
              <p className="mt-1.5 font-mono text-[11px] text-[#173FAD]">
                /api/media/upload · /api/payments/webhook
              </p>
              <p className="mt-1 text-[#5A6B8A]">
                Unggah foto persisten &amp; pelunasan SPP terverifikasi HMAC-SHA256.
              </p>
            </div>
          </div>

          {savedNotice && (
            <div className="flex items-center gap-2 rounded-xl bg-[#F2FBF7] px-3.5 py-2.5 text-xs font-medium text-[#0E4D45]">
              <CheckCircle2 className="h-4 w-4 text-[#008F83]" />
              <span>{savedNotice}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="btn-press min-h-[44px] rounded-xl bg-[#173FAD] px-5 py-2 text-sm font-semibold text-white hover:bg-[#102C7A]"
            >
              Simpan Profil Provider
            </button>
          </div>
        </form>
      </section>

      {/* 10-Role RBAC Table per PRD */}
      <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Shield className="h-5 w-5 text-[#173FAD]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#16233F]">
                Matriks 10 Peran RBAC (PRD Bab 03)
              </h2>
              <p className="text-xs text-[#5A6B8A]">
                10 peran, 23 izin sistem, dan 105 pemetaan peran–izin untuk kontrol akses minimum per cabang.
              </p>
            </div>
          </div>
          <StatusChip label="10 Peran Resmi" tone="blue" />
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E6EAF2] bg-[#FFF9F0]/70 text-xs font-semibold text-[#5A6B8A]">
                <th className="px-4 py-3">Kode Peran</th>
                <th className="px-4 py-3">Pengguna</th>
                <th className="px-4 py-3">Akses Inti</th>
                <th className="px-4 py-3 text-right">Izin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EAF2]">
              {RBAC_ROLES_PRD.map((r) => (
                <tr key={r.key} className="hover:bg-[#FFF9F0]/40">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#173FAD]">
                    {r.key}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-[#16233F]">
                    {r.who}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#5A6B8A]">
                    {r.coreAccess}
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-bold tabular-nums text-[#16233F]">
                    {r.permissionCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
