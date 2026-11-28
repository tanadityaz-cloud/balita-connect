'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  Database,
  Filter,
  KeyRound,
  Loader2,
  Lock,
  Minus,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { StatusChip } from '@/components/ui-primitives';
import {
  LLM_PROVIDER_ORDER,
  LLM_PROVIDER_PRESETS,
} from '@/lib/llm-presets';
import {
  hasPermission,
  PERMISSION_SPECS,
  PERMISSIONS,
  ROLE_ORDER,
  ROLE_PERMISSIONS,
  ROLE_SPECS,
  TOTAL_ROLE_PERMISSION_MAPPINGS,
  type PermissionDomain,
  type PermissionKey,
} from '@/lib/rbac';
import { cn } from '@/lib/utils';
import type { LlmProviderName } from '@/lib/firestore-store';
import type { Branch, DemoRole, SchoolLlmConfigPublic } from '@/lib/types';

export type LlmProviderOption = LlmProviderName;

export interface SaveLlmConfigInput {
  provider: LlmProviderOption;
  baseUrl: string;
  model: string;
  apiKey?: string;
  clearKey?: boolean;
}

interface SettingsViewProps {
  demoMode: boolean;
  onToggleDemoMode: (next: boolean) => void;
  demoRole: DemoRole;
  branches: Branch[];
  llmConfig: SchoolLlmConfigPublic;
  serverGeminiEnvAvailable: boolean;
  userEmail: string;
  onSaveLlmConfig: (input: SaveLlmConfigInput) => Promise<{ ok: boolean; error?: string }>;
  onResetWorkspaceData: () => Promise<void>;
  onTestPermissionEnforcement: (permission: PermissionKey) => {
    allowed: boolean;
    message: string;
  };
}

const DOMAIN_FILTERS: ('Semua' | PermissionDomain)[] = [
  'Semua',
  'Sistem & Tata Kelola',
  'Eksekutif & Pelaporan',
  'Anak & Operasional',
  'Akademik & Montessori',
  'Keuangan & SDM',
  'Komunikasi & Portal Wali',
];

export function SettingsView({
  demoMode,
  onToggleDemoMode,
  demoRole,
  branches,
  llmConfig,
  serverGeminiEnvAvailable,
  userEmail,
  onSaveLlmConfig,
  onResetWorkspaceData,
  onTestPermissionEnforcement,
}: SettingsViewProps) {
  const [selectedProvider, setSelectedProvider] =
    useState<LlmProviderOption>(llmConfig.provider);
  const [baseUrlInput, setBaseUrlInput] = useState<string>(
    llmConfig.baseUrl || LLM_PROVIDER_PRESETS[llmConfig.provider].defaultBaseUrl
  );
  const [modelInput, setModelInput] = useState<string>(
    llmConfig.model || LLM_PROVIDER_PRESETS[llmConfig.provider].defaultModel
  );
  const [apiKeyDraft, setApiKeyDraft] = useState<string>('');
  const [savingLlm, setSavingLlm] = useState(false);
  const [llmError, setLlmError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [resetting, setResetting] = useState(false);
  const [confirmClearReal, setConfirmClearReal] = useState(false);

  const syncedKey = `${llmConfig.provider}|${llmConfig.baseUrl}|${llmConfig.model}`;
  const [lastSyncedKey, setLastSyncedKey] = useState(syncedKey);
  if (syncedKey !== lastSyncedKey) {
    setLastSyncedKey(syncedKey);
    setSelectedProvider(llmConfig.provider);
    setBaseUrlInput(
      llmConfig.baseUrl || LLM_PROVIDER_PRESETS[llmConfig.provider].defaultBaseUrl
    );
    setModelInput(
      llmConfig.model || LLM_PROVIDER_PRESETS[llmConfig.provider].defaultModel
    );
  }

  const [domainFilter, setDomainFilter] =
    useState<'Semua' | PermissionDomain>('Semua');
  const [searchPerm, setSearchPerm] = useState('');
  const [focusRole, setFocusRole] = useState<'all' | DemoRole>('all');
  const [testPermission, setTestPermission] = useState<PermissionKey>(
    PERMISSIONS.SYSTEM_SETTINGS
  );
  const [lastTestResult, setLastTestResult] = useState<{
    allowed: boolean;
    message: string;
    permission: PermissionKey;
  } | null>(null);

  const canManageSystem = hasPermission(demoRole, PERMISSIONS.SYSTEM_SETTINGS);
  const activeRoleSpec = ROLE_SPECS[demoRole];
  const activePreset = LLM_PROVIDER_PRESETS[selectedProvider];

  const displayedRoles = useMemo(
    () => (focusRole === 'all' ? ROLE_ORDER : [focusRole]),
    [focusRole]
  );

  const filteredPermissions = useMemo(() => {
    const q = searchPerm.trim().toLowerCase();
    return PERMISSION_SPECS.filter((spec) => {
      if (domainFilter !== 'Semua' && spec.domain !== domainFilter) return false;
      if (!q) return true;
      return (
        spec.label.toLowerCase().includes(q) ||
        spec.key.toLowerCase().includes(q) ||
        spec.description.toLowerCase().includes(q) ||
        spec.domain.toLowerCase().includes(q)
      );
    });
  }, [domainFilter, searchPerm]);

  const handleSelectProviderPreset = (prov: LlmProviderOption) => {
    const preset = LLM_PROVIDER_PRESETS[prov];
    setSelectedProvider(prov);
    setBaseUrlInput(preset.defaultBaseUrl);
    setModelInput(preset.defaultModel);
    setLlmError('');
    setSavedNotice('');
  };

  const handleSaveLlmForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setLlmError('');
    setSavedNotice('');
    setSavingLlm(true);
    try {
      const result = await onSaveLlmConfig({
        provider: selectedProvider,
        baseUrl: baseUrlInput.trim(),
        model: modelInput.trim(),
        apiKey: apiKeyDraft.trim() || undefined,
      });
      if (!result.ok) {
        setLlmError(result.error || 'Gagal menyimpan konfigurasi kunci LLM.');
        return;
      }
      setApiKeyDraft('');
      setSavedNotice(
        `Konfigurasi ${activePreset.label} (${modelInput.trim() || activePreset.defaultModel}) tersimpan.`
      );
    } finally {
      setSavingLlm(false);
    }
  };

  const handleClearSavedKey = async () => {
    setLlmError('');
    setSavedNotice('');
    setSavingLlm(true);
    try {
      const result = await onSaveLlmConfig({
        provider: selectedProvider,
        baseUrl: baseUrlInput.trim(),
        model: modelInput.trim(),
        clearKey: true,
      });
      if (!result.ok) {
        setLlmError(result.error || 'Gagal menghapus kunci API sekolah.');
        return;
      }
      setApiKeyDraft('');
      setSavedNotice('Kunci API sekolah telah dihapus dari penyimpanan server.');
    } finally {
      setSavingLlm(false);
    }
  };

  const handleReset = async () => {
    if (!demoMode && !confirmClearReal) {
      setConfirmClearReal(true);
      return;
    }
    setResetting(true);
    setConfirmClearReal(false);
    try {
      await onResetWorkspaceData();
    } finally {
      setResetting(false);
    }
  };

  const handleRunHandlerTest = () => {
    const result = onTestPermissionEnforcement(testPermission);
    setLastTestResult({ ...result, permission: testPermission });
  };

  return (
    <div className="space-y-6">
      {/* Mode Demo Switch Card (Data Honesty: Strictly Separates Demo Seed Data from Operational Data) */}
      <section
        aria-label="Pengaturan Mode Demo dan Kejujuran Data"
        className={cn(
          'rounded-[20px] border p-6 transition-colors',
          demoMode
            ? 'border-[#E5B84B] bg-[#FFF9E6]'
            : 'border-[#BCE9D7] bg-[#F1FBF7]'
        )}
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5">
            <span
              className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white shadow-xs',
                demoMode ? 'text-[#B45309]' : 'text-[#008F83]'
              )}
            >
              {demoMode ? (
                <AlertTriangle className="h-5 w-5" />
              ) : (
                <Database className="h-5 w-5" />
              )}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-bold text-[#16233F]">
                  Mode Demo (Data Contoh Terpisah)
                </h2>
                <StatusChip
                  label={
                    demoMode
                      ? 'Mode Demo Aktif · Data Contoh'
                      : 'Mode Asli · Data Operasional'
                  }
                  tone={demoMode ? 'amber' : 'teal'}
                />
                <StatusChip
                  label={`Peran: ${activeRoleSpec.label} (${ROLE_PERMISSIONS[demoRole].length}/23 izin)`}
                  tone="blue"
                />
              </div>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#16233F]/85">
                {demoMode ? (
                  <>
                    Saat ini aplikasi menampilkan <strong>data contoh</strong> untuk keperluan uji coba dan presentasi. Data operasional asli di Cloud Firestore untuk akun{' '}
                    <strong className="font-mono text-xs">{userEmail || 'Pengguna Google'}</strong>{' '}
                    tetap terpisah dan tidak tercampur.
                  </>
                ) : (
                  <>
                    Saat Mode Demo mati, aplikasi menggunakan data operasional nyata di Cloud Firestore untuk akun{' '}
                    <strong className="font-mono text-xs">{userEmail || 'Pengguna Google'}</strong>. Ruang kerja baru dimulai bersih tanpa data anak, tagihan, lead, atau percakapan contoh.
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Accessible Toggle Switch + Reset Control */}
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end">
            <div className="flex items-center gap-3 rounded-2xl border border-[#E6EAF2] bg-white px-4 py-2.5">
              <div className="text-left">
                <p className="text-xs font-bold text-[#16233F]">Mode Demo</p>
                <p className="text-[11px] text-[#5A6B8A]">
                  {demoMode ? 'Aktif (Data Contoh)' : 'Mati (Data Asli)'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={demoMode}
                aria-label="Saklar Mode Demo"
                onClick={() => {
                  setConfirmClearReal(false);
                  onToggleDemoMode(!demoMode);
                }}
                className={cn(
                  'relative inline-flex h-11 w-16 shrink-0 items-center rounded-xl p-1 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173FAD]',
                  demoMode ? 'bg-[#D97706]' : 'bg-[#CBD5E1]'
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'inline-block h-9 w-7 rounded-lg bg-white shadow-xs transition-transform duration-200',
                    demoMode ? 'translate-x-7' : 'translate-x-0'
                  )}
                />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {confirmClearReal && !demoMode && (
                <button
                  type="button"
                  onClick={() => setConfirmClearReal(false)}
                  className="btn-press inline-flex min-h-[44px] items-center rounded-xl border border-[#E6EAF2] bg-white px-3 text-xs font-semibold text-[#5A6B8A] hover:text-[#16233F]"
                >
                  Batal
                </button>
              )}
              <button
                type="button"
                onClick={handleReset}
                disabled={resetting}
                className={cn(
                  'btn-press inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border bg-white px-4 text-xs font-semibold disabled:opacity-60',
                  demoMode
                    ? 'border-[#D97706] text-[#92400E] hover:bg-[#D97706] hover:text-white'
                    : confirmClearReal
                    ? 'border-[#B3261E] bg-[#B3261E] text-white hover:bg-[#8C1D18]'
                    : canManageSystem
                    ? 'border-[#173FAD] text-[#173FAD] hover:bg-[#173FAD] hover:text-white'
                    : 'border-[#E6EAF2] text-[#5A6B8A] hover:border-[#B3261E] hover:text-[#B3261E]'
                )}
              >
                <RotateCcw className="h-4 w-4" />
                {resetting
                  ? 'Memproses...'
                  : demoMode
                  ? 'Atur Ulang Data Demo'
                  : confirmClearReal
                  ? 'Konfirmasi Kosongkan Data Asli'
                  : 'Kosongkan Data Operasional'}
              </button>
            </div>

            {!demoMode && !canManageSystem && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#92400E]">
                <Lock className="h-3 w-3" />
                Kosongkan data operasional butuh izin <code className="font-mono">system.settings</code>
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Role-Permission Matrix (10 Roles x 23 Permissions = 105 Mappings) */}
      <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F4F8FD] text-[#173FAD]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-lg font-bold text-[#16233F]">
                Matriks Peran &amp; Izin RBAC (Siapa Boleh Apa)
              </h3>
              <p className="mt-1 text-sm text-[#5A6B8A]">
                Sumber kebenaran tunggal untuk menu navigasi dan pemeriksaan izin di setiap handler aksi. Kolom peran yang sedang Anda gunakan disorot biru lembut.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusChip label={`${ROLE_ORDER.length} Peran`} tone="blue" />
            <StatusChip label={`${PERMISSION_SPECS.length} Izin`} tone="teal" />
            <StatusChip
              label={`${TOTAL_ROLE_PERMISSION_MAPPINGS} Pemetaan Aktif`}
              tone="sage"
            />
          </div>
        </div>

        {/* Matrix Controls: Search, Role Focus, Domain Filters */}
        <div className="mt-5 space-y-3 rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-7">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6B8A]" />
              <input
                type="search"
                value={searchPerm}
                onChange={(e) => setSearchPerm(e.target.value)}
                aria-label="Cari konstanta atau deskripsi izin"
                placeholder="Cari izin (mis. daily_reports.approve, finance.manage, rapor)..."
                className="h-11 w-full rounded-xl border border-[#E6EAF2] bg-white pl-9 pr-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 md:col-span-5">
              <Filter className="h-4 w-4 shrink-0 text-[#5A6B8A]" />
              <label htmlFor="rbac-role-focus" className="sr-only">
                Fokus peran pada matriks
              </label>
              <select
                id="rbac-role-focus"
                value={focusRole}
                onChange={(e) =>
                  setFocusRole(e.target.value as 'all' | DemoRole)
                }
                className="h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-xs font-semibold text-[#16233F] focus:border-[#173FAD] focus:outline-none"
              >
                <option value="all">
                  Tampilkan Semua 10 Peran (Matriks Penuh)
                </option>
                {ROLE_ORDER.map((r) => (
                  <option key={r} value={r}>
                    Fokus Peran: {ROLE_SPECS[r].label} ({ROLE_PERMISSIONS[r].length} izin)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {DOMAIN_FILTERS.map((domain) => (
              <button
                key={domain}
                type="button"
                onClick={() => setDomainFilter(domain)}
                className={cn(
                  'min-h-[38px] rounded-xl border px-3 text-xs font-semibold transition-colors',
                  domainFilter === domain
                    ? 'border-[#173FAD] bg-[#173FAD] text-white'
                    : 'border-[#E6EAF2] bg-white text-[#16233F] hover:border-[#173FAD]/40'
                )}
              >
                {domain}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable 23 x 10 Matrix Table */}
        <div className="mt-4 overflow-x-auto rounded-2xl border border-[#E6EAF2]">
          <table className="w-full min-w-[960px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E6EAF2] bg-[#FFF9F0]">
                <th className="sticky left-0 z-10 min-w-[270px] border-r border-[#E6EAF2] bg-[#FFF9F0] px-4 py-3 font-semibold text-[#16233F]">
                  Izin (Konstanta &amp; Cakupan)
                </th>
                {displayedRoles.map((roleKey) => {
                  const spec = ROLE_SPECS[roleKey];
                  const isCurrent = roleKey === demoRole;
                  return (
                    <th
                      key={roleKey}
                      className={cn(
                        'min-w-[88px] px-2.5 py-3 text-center align-bottom',
                        isCurrent && 'bg-[#EBF2FF]'
                      )}
                    >
                      <div className="flex flex-col items-center gap-1">
                        <span
                          className={cn(
                            'font-semibold leading-tight',
                            isCurrent ? 'text-[#173FAD]' : 'text-[#16233F]'
                          )}
                        >
                          {spec.shortLabel}
                        </span>
                        <span
                          className={cn(
                            'rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                            isCurrent
                              ? 'bg-[#173FAD] text-white'
                              : 'bg-white text-[#5A6B8A] border border-[#E6EAF2]'
                          )}
                        >
                          {ROLE_PERMISSIONS[roleKey].length}/23
                        </span>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EAF2]">
              {filteredPermissions.length === 0 ? (
                <tr>
                  <td
                    colSpan={displayedRoles.length + 1}
                    className="px-4 py-8 text-center text-sm text-[#5A6B8A]"
                  >
                    Tidak ada izin yang cocok dengan filter pencarian Anda.
                  </td>
                </tr>
              ) : (
                filteredPermissions.map((perm) => (
                  <tr key={perm.key} className="hover:bg-[#FFF9F0]/45">
                    <td className="sticky left-0 z-10 border-r border-[#E6EAF2] bg-white px-4 py-3 align-top">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-[#16233F]">
                          {perm.label}
                        </span>
                        <span className="rounded bg-[#FFF9F0] px-1.5 py-0.5 text-[10px] font-medium text-[#5A6B8A]">
                          {perm.domain}
                        </span>
                      </div>
                      <p className="mt-0.5 font-mono text-[11px] text-[#173FAD]">
                        {perm.key}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#5A6B8A]">
                        {perm.description}
                      </p>
                    </td>

                    {displayedRoles.map((roleKey) => {
                      const granted = hasPermission(roleKey, perm.key);
                      const isCurrent = roleKey === demoRole;
                      return (
                        <td
                          key={`${perm.key}-${roleKey}`}
                          className={cn(
                            'px-2 py-3 text-center align-middle',
                            isCurrent && 'bg-[#F4F8FD]'
                          )}
                        >
                          {granted ? (
                            <span
                              title={`${ROLE_SPECS[roleKey].label}: Diizinkan (${perm.key})`}
                              aria-label={`${ROLE_SPECS[roleKey].label} diizinkan untuk ${perm.label}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#E6F7F4] text-[#007368]"
                            >
                              <Check className="h-4 w-4" strokeWidth={2.5} />
                            </span>
                          ) : (
                            <span
                              title={`${ROLE_SPECS[roleKey].label}: Ditolak (${perm.key})`}
                              aria-label={`${ROLE_SPECS[roleKey].label} ditolak untuk ${perm.label}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#F5F7FA] text-[#9AA6BC]"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[#E6EAF2] bg-[#FFF9F0] font-semibold">
                <td className="sticky left-0 z-10 border-r border-[#E6EAF2] bg-[#FFF9F0] px-4 py-3 text-[#16233F]">
                  Total Pemetaan Peran-Izin (Sesuai PRD)
                </td>
                {displayedRoles.map((roleKey) => (
                  <td
                    key={`sum-${roleKey}`}
                    className={cn(
                      'px-2 py-3 text-center font-mono text-xs font-bold tabular-nums',
                      roleKey === demoRole
                        ? 'bg-[#EBF2FF] text-[#173FAD]'
                        : 'text-[#16233F]'
                    )}
                  >
                    {ROLE_PERMISSIONS[roleKey].length}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Live Handler Enforcement Verification Box */}
        <div className="mt-5 rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/75 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex-1">
              <p className="text-xs font-semibold text-[#16233F]">
                Verifikasi Penegakan Handler Langsung (Peran Aktif: {activeRoleSpec.label})
              </p>
              <p className="mt-0.5 text-xs text-[#5A6B8A]">
                Uji izin mana pun terhadap handler autentikasi peran aktif. Percobaan yang ditolak akan langsung dicatat ke modul Jejak Audit sebagai <code className="font-mono">Ditolak RBAC</code>.
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <label htmlFor="rbac-handler-test-select" className="sr-only">
                  Pilih izin untuk diuji pada handler
                </label>
                <select
                  id="rbac-handler-test-select"
                  value={testPermission}
                  onChange={(e) =>
                    setTestPermission(e.target.value as PermissionKey)
                  }
                  className="h-11 flex-1 rounded-xl border border-[#E6EAF2] bg-white px-3 text-xs font-semibold text-[#16233F] focus:border-[#173FAD] focus:outline-none"
                >
                  {PERMISSION_SPECS.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.key}: {p.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleRunHandlerTest}
                  className="btn-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-4 text-xs font-semibold text-white hover:bg-[#102C7A]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Uji Izin di Handler
                </button>
              </div>
            </div>
          </div>

          {lastTestResult && (
            <div
              role="status"
              className={cn(
                'mt-3 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium',
                lastTestResult.allowed
                  ? 'border-[#BCE9D7] bg-[#E6F7F4] text-[#0F5132]'
                  : 'border-[#F3B7B2] bg-[#FDECEA] text-[#8C1D18]'
              )}
            >
              {lastTestResult.allowed ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#008F83]" />
              ) : (
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B3261E]" />
              )}
              <span>{lastTestResult.message}</span>
            </div>
          )}
        </div>
      </section>

      {/* Top Row: Organization & Branches + AI Provider Config */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-6 lg:col-span-6">
          <div className="flex items-center gap-2.5">
            <Building2 className="h-5 w-5 text-[#173FAD]" />
            <h3 className="font-display text-base font-bold text-[#16233F]">
              Profil Organisasi &amp; Cabang ({branches.length} Cabang)
            </h3>
          </div>
          <p className="mt-1 text-xs text-[#5A6B8A]">
            Yayasan Pendidikan Balita Center Indonesia · Multi-cabang terisolasi per cabang aktif.
          </p>

          <div className="mt-4 space-y-3">
            {branches.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#FFF9F0]/60 p-5 text-center">
                <p className="text-sm font-semibold text-[#16233F]">
                  Belum ada cabang terdaftar
                </p>
                <p className="mt-1 text-xs text-[#5A6B8A]">
                  Tambahkan cabang pertama Anda melalui menu Cabang, atau nyalakan Mode Demo di atas untuk melihat contoh 3 cabang.
                </p>
              </div>
            ) : (
              branches.map((branch) => (
                <div
                  key={branch.id}
                  className="rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/55 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-sm font-bold text-[#16233F]">
                      {branch.name}
                    </p>
                    <StatusChip label={branch.activeYear} tone="blue" />
                  </div>
                  <p className="mt-1 text-xs text-[#5A6B8A]">{branch.address}</p>
                  <p className="mt-1.5 text-xs font-medium text-[#16233F]">
                    Kepala Sekolah: {branch.principalName} · {branch.phone}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Kartu Kunci LLM (PRD Bab 08 Multi-Provider) */}
        <section
          aria-label="Kartu Kunci LLM Ailsa"
          className="rounded-[20px] border border-[#E6EAF2] bg-white p-6 lg:col-span-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-5 w-5 text-[#008F83]" />
              <h3 className="font-display text-base font-bold text-[#16233F]">
                Kartu Kunci LLM (Multi-Provider Ailsa)
              </h3>
            </div>
            {!canManageSystem ? (
              <StatusChip label="Khusus Super Admin" tone="amber" />
            ) : llmConfig.hasCustomKey ? (
              <StatusChip label="Kunci Sekolah Aktif" tone="teal" />
            ) : llmConfig.provider === 'Gemini' && serverGeminiEnvAvailable ? (
              <StatusChip label="Env Server Gemini" tone="blue" />
            ) : (
              <StatusChip label="Kunci Belum Diisi" tone="amber" />
            )}
          </div>

          <p className="mt-1 text-xs leading-relaxed text-[#5A6B8A]">
            Pilih provider LLM untuk Agen Ailsa. Preset otomatis mengisi Base URL dan model bawaan; kunci API disimpan terenkripsi per sekolah di server dan hanya ditampilkan sebagai masker.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {LLM_PROVIDER_ORDER.map((prov) => {
              const preset = LLM_PROVIDER_PRESETS[prov];
              const isSelected = selectedProvider === prov;
              return (
                <button
                  key={prov}
                  type="button"
                  onClick={() => handleSelectProviderPreset(prov)}
                  className={cn(
                    'btn-press flex min-h-[52px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors',
                    isSelected
                      ? 'border-[#173FAD] bg-[#F4F8FD] text-[#173FAD]'
                      : 'border-[#E6EAF2] bg-white text-[#16233F] hover:bg-[#FFF9F0]'
                  )}
                >
                  <span className="text-xs font-bold">{preset.label}</span>
                  <span className="mt-0.5 max-w-full truncate font-mono text-[10px] text-[#5A6B8A]">
                    {preset.defaultModel || 'Base URL & model kustom'}
                  </span>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSaveLlmForm} className="mt-4 space-y-3.5">
            <div>
              <label
                htmlFor="llm-base-url"
                className="block text-xs font-semibold text-[#16233F]"
              >
                Base URL Endpoint (HTTPS)
              </label>
              <input
                id="llm-base-url"
                type="url"
                required
                value={baseUrlInput}
                onChange={(e) => setBaseUrlInput(e.target.value)}
                placeholder="https://api.provider-anda.com/v1"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3 font-mono text-xs text-[#16233F] focus:border-[#173FAD] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="llm-model-name"
                className="block text-xs font-semibold text-[#16233F]"
              >
                Model Bawaan / Pilihan
              </label>
              <input
                id="llm-model-name"
                type="text"
                required
                value={modelInput}
                onChange={(e) => setModelInput(e.target.value)}
                placeholder="Contoh: deepseek-chat atau gemini-4-hydrogen"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3 font-mono text-xs text-[#16233F] focus:border-[#173FAD] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="llm-api-key"
                  className="block text-xs font-semibold text-[#16233F]"
                >
                  Kunci API Sekolah ({activePreset.label})
                </label>
                {llmConfig.hasCustomKey && llmConfig.apiKeyMasked && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#BCE9D7] bg-[#F2FBF7] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0E4D45]">
                    <Lock className="h-3 w-3" />
                    Tersimpan: {llmConfig.apiKeyMasked}
                  </span>
                )}
              </div>
              <input
                id="llm-api-key"
                type="password"
                autoComplete="new-password"
                value={apiKeyDraft}
                onChange={(e) => setApiKeyDraft(e.target.value)}
                placeholder={
                  llmConfig.hasCustomKey
                    ? 'Biarkan kosong untuk mempertahankan kunci tersimpan, atau isi kunci baru'
                    : activePreset.apiKeyPlaceholder
                }
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3 font-mono text-xs text-[#16233F] focus:border-[#173FAD] focus:outline-none"
              />
              <p className="mt-1 text-[11px] leading-relaxed text-[#5A6B8A]">
                {activePreset.compatibilityNote}
              </p>
            </div>

            {llmError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#F3B7B2] bg-[#FDECEA] px-3 py-2.5 text-xs text-[#8C1D18]"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B3261E]" />
                <span>{llmError}</span>
              </div>
            )}

            {savedNotice && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-[#BCE9D7] bg-[#E6F7F4] px-3 py-2.5 text-xs font-medium text-[#0E4D45]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#008F83]" />
                <span>{savedNotice}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                {llmConfig.hasCustomKey && (
                  <button
                    type="button"
                    disabled={savingLlm}
                    onClick={() => void handleClearSavedKey()}
                    className="btn-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#F3B7B2] bg-white px-3 text-xs font-semibold text-[#B3261E] hover:bg-[#FDECEA] disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus Kunci
                  </button>
                )}
                {!canManageSystem && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#5A6B8A]">
                    <AlertTriangle className="h-3.5 w-3.5 text-[#D97706]" />
                    Butuh izin <code className="font-mono">system.settings</code>
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={savingLlm}
                className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-4 text-xs font-semibold text-white hover:bg-[#102C7A] disabled:opacity-50"
              >
                {savingLlm ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <KeyRound className="h-4 w-4" />
                )}
                Simpan Kartu Kunci LLM
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
