'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  Database,
  FileCheck2,
  Filter,
  KeyRound,
  Loader2,
  Lock,
  Minus,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import { StatusChip } from '@/components/ui-primitives';
import {
  canManageBranchFeatureToggles,
  canManageBranchStampConfig,
  EXTRA_FEATURE_DISCLAIMER,
  resolveBranchFeatureToggles,
  resolveBranchStampConfig,
} from '@/lib/branch-features';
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
import type {
  Branch,
  BranchDocumentStampConfig,
  BranchExtraFeatureToggles,
  DemoRole,
  ExtraFeatureToggleKey,
  SchoolLlmConfigPublic,
} from '@/lib/types';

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
  branchFeatureToggles: BranchExtraFeatureToggles[];
  branchStampConfigs: BranchDocumentStampConfig[];
  llmConfig: SchoolLlmConfigPublic;
  serverGeminiEnvAvailable: boolean;
  userEmail: string;
  onToggleBranchExtraFeature: (
    branchId: string,
    key: ExtraFeatureToggleKey,
    nextValue: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  onSaveManualPaymentInstruction: (
    branchId: string,
    instruction: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onSaveBranchStampConfig: (
    config: BranchDocumentStampConfig
  ) => Promise<{ ok: boolean; error?: string }>;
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
  branchFeatureToggles,
  branchStampConfigs,
  llmConfig,
  serverGeminiEnvAvailable,
  userEmail,
  onToggleBranchExtraFeature,
  onSaveManualPaymentInstruction,
  onSaveBranchStampConfig,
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

  // Per-branch extra feature toggle & PDF stamp state
  const [selectedToggleBranchId, setSelectedToggleBranchId] = useState<string>(
    branches[0]?.id || ''
  );
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [toggleFeedback, setToggleFeedback] = useState<{
    tone: 'ok' | 'error';
    message: string;
  } | null>(null);
  const [manualNoteDraft, setManualNoteDraft] = useState<string>('');
  const [savingManualNote, setSavingManualNote] = useState(false);
  const [stampDraftEnabled, setStampDraftEnabled] = useState<boolean>(false);
  const [stampDraftSignerName, setStampDraftSignerName] = useState<string>('');
  const [stampDraftSignerTitle, setStampDraftSignerTitle] =
    useState<string>('Kepala Sekolah');
  const [stampDraftLabel, setStampDraftLabel] = useState<string>('');
  const [savingStamp, setSavingStamp] = useState(false);
  const [stampNotice, setStampNotice] = useState<{
    tone: 'ok' | 'error';
    message: string;
  } | null>(null);

  const effectiveToggleBranch =
    branches.find((b) => b.id === selectedToggleBranchId) || branches[0] || null;
  const activeBranchToggles = resolveBranchFeatureToggles(
    effectiveToggleBranch?.id,
    branchFeatureToggles
  );
  const activeBranchStamp = resolveBranchStampConfig(
    effectiveToggleBranch,
    branchStampConfigs
  );

  const branchSyncKey = `${effectiveToggleBranch?.id || ''}|${
    activeBranchToggles.manualPaymentInstruction || ''
  }|${activeBranchStamp.enabled}|${activeBranchStamp.signerName}|${
    activeBranchStamp.signerTitle
  }|${activeBranchStamp.stampLabel}`;
  const [lastBranchSyncKey, setLastBranchSyncKey] = useState('');
  if (branchSyncKey !== lastBranchSyncKey) {
    setLastBranchSyncKey(branchSyncKey);
    if (effectiveToggleBranch && effectiveToggleBranch.id !== selectedToggleBranchId) {
      setSelectedToggleBranchId(effectiveToggleBranch.id);
    }
    setManualNoteDraft(activeBranchToggles.manualPaymentInstruction || '');
    setStampDraftEnabled(activeBranchStamp.enabled);
    setStampDraftSignerName(activeBranchStamp.signerName);
    setStampDraftSignerTitle(activeBranchStamp.signerTitle);
    setStampDraftLabel(activeBranchStamp.stampLabel);
  }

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
  const canToggleExtraFeatures = canManageBranchFeatureToggles(demoRole);
  const canEditStamp = canManageBranchStampConfig(demoRole);
  const activeRoleSpec = ROLE_SPECS[demoRole];
  const activePreset = LLM_PROVIDER_PRESETS[selectedProvider];

  const handleToggleExtraFeatureClick = async (
    key: ExtraFeatureToggleKey,
    nextVal: boolean
  ) => {
    if (!effectiveToggleBranch) return;
    setToggleFeedback(null);
    setTogglingKey(`${effectiveToggleBranch.id}:${key}`);
    try {
      const res = await onToggleBranchExtraFeature(
        effectiveToggleBranch.id,
        key,
        nextVal
      );
      if (!res.ok) {
        setToggleFeedback({
          tone: 'error',
          message:
            res.error ||
            'Perubahan saklar ditolak. Hanya Owner atau Branch Manager yang berwenang.',
        });
      } else {
        const label =
          key === 'onlinePaymentEnabled'
            ? 'Pembayaran Online'
            : 'Unggah Media Langsung';
        setToggleFeedback({
          tone: 'ok',
          message: `${label} untuk ${effectiveToggleBranch.name} sekarang ${
            nextVal ? 'MENYALA' : 'MATI'
          } dan tercatat di Jejak Audit.`,
        });
      }
    } finally {
      setTogglingKey(null);
    }
  };

  const handleSaveManualInstructionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveToggleBranch) return;
    setToggleFeedback(null);
    setSavingManualNote(true);
    try {
      const res = await onSaveManualPaymentInstruction(
        effectiveToggleBranch.id,
        manualNoteDraft.trim()
      );
      if (!res.ok) {
        setToggleFeedback({
          tone: 'error',
          message: res.error || 'Gagal menyimpan instruksi pembayaran manual.',
        });
      } else {
        setToggleFeedback({
          tone: 'ok',
          message: `Instruksi pembayaran manual untuk ${effectiveToggleBranch.name} tersimpan.`,
        });
      }
    } finally {
      setSavingManualNote(false);
    }
  };

  const handleSaveStampSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveToggleBranch) return;
    setStampNotice(null);
    setSavingStamp(true);
    try {
      const res = await onSaveBranchStampConfig({
        branchId: effectiveToggleBranch.id,
        enabled: stampDraftEnabled,
        signerName: stampDraftSignerName.trim(),
        signerTitle: stampDraftSignerTitle.trim() || 'Kepala Sekolah',
        stampLabel:
          stampDraftLabel.trim() ||
          effectiveToggleBranch.shortName ||
          effectiveToggleBranch.name,
        updatedAt: new Date().toISOString(),
      });
      if (!res.ok) {
        setStampNotice({
          tone: 'error',
          message: res.error || 'Gagal menyimpan pengaturan stempel digital.',
        });
      } else {
        setStampNotice({
          tone: 'ok',
          message: `Pengaturan stempel dan penandatangan PDF untuk ${effectiveToggleBranch.name} tersimpan.`,
        });
      }
    } finally {
      setSavingStamp(false);
    }
  };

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

      {/* Per-Branch Extra Feature Toggles (Outside PRD Balita Center v2.0) */}
      <section
        aria-label="Saklar Fitur Tambahan per Cabang"
        className="rounded-[20px] border border-[#E6EAF2] bg-white p-6"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF9F0] text-[#173FAD]">
              <SlidersHorizontal className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-lg font-bold text-[#16233F]">
                Saklar Fitur Tambahan per Cabang
              </h3>
              <p className="mt-1 max-w-2xl text-sm text-[#5A6B8A]">
                Kendalikan fitur ekstra secara terpisah per cabang. Keduanya bawaan <strong>MATI</strong> agar perilaku aplikasi tetap persis mengikuti PRD Balita Center v2.0 sampai diaktifkan secara sadar.
              </p>
              <p className="mt-1.5 text-xs font-semibold text-[#92400E]">
                {EXTRA_FEATURE_DISCLAIMER} · Perubahan hanya boleh oleh Owner atau Branch Manager dan otomatis dicatat ke Jejak Audit.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6B8A]">
            {canToggleExtraFeatures ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0E4D45]">
                <CheckCircle2 className="h-4 w-4 text-[#008F83]" />
                Peran Anda ({activeRoleSpec.label}) berwenang mengubah saklar
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#92400E]">
                <Lock className="h-4 w-4 text-[#D97706]" />
                Terkunci untuk peran {activeRoleSpec.label} (khusus Owner / Branch Manager)
              </span>
            )}
          </div>
        </div>

        {branches.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-[#CBD5E1] bg-[#FFF9F0]/60 p-6 text-center">
            <p className="text-sm font-semibold text-[#16233F]">
              Belum ada cabang untuk dikonfigurasi
            </p>
            <p className="mt-1 text-xs text-[#5A6B8A]">
              Tambahkan cabang pertama melalui Penyiapan Awal atau menu Cabang terlebih dahulu.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Branch selector tabs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-[#E6EAF2] pb-3">
              {branches.map((br) => {
                const brToggles = resolveBranchFeatureToggles(
                  br.id,
                  branchFeatureToggles
                );
                const isSelected = effectiveToggleBranch?.id === br.id;
                const activeCount =
                  Number(brToggles.onlinePaymentEnabled) +
                  Number(brToggles.directMediaUploadEnabled);
                return (
                  <button
                    key={br.id}
                    type="button"
                    onClick={() => {
                      setSelectedToggleBranchId(br.id);
                      setToggleFeedback(null);
                      setStampNotice(null);
                    }}
                    className={cn(
                      'btn-press inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors',
                      isSelected
                        ? 'border-[#173FAD] bg-[#173FAD] text-white'
                        : 'border-[#E6EAF2] bg-white text-[#16233F] hover:border-[#173FAD]/40'
                    )}
                  >
                    <span>{br.shortName || br.name}</span>
                    <span
                      className={cn(
                        'font-mono text-[11px]',
                        isSelected ? 'text-white/85' : 'text-[#5A6B8A]'
                      )}
                    >
                      ({activeCount}/2 aktif)
                    </span>
                  </button>
                );
              })}
            </div>

            {effectiveToggleBranch && (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {/* Toggle 1: Pembayaran Online */}
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/45 p-5">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-[#173FAD]" />
                        <div>
                          <h4 className="font-display text-sm font-bold text-[#16233F]">
                            Pembayaran Online
                          </h4>
                          <p className="mt-0.5 text-xs font-semibold text-[#92400E]">
                            {EXTRA_FEATURE_DISCLAIMER}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={activeBranchToggles.onlinePaymentEnabled}
                        aria-label={`Saklar Pembayaran Online untuk ${effectiveToggleBranch.name}`}
                        disabled={
                          togglingKey ===
                          `${effectiveToggleBranch.id}:onlinePaymentEnabled`
                        }
                        onClick={() =>
                          void handleToggleExtraFeatureClick(
                            'onlinePaymentEnabled',
                            !activeBranchToggles.onlinePaymentEnabled
                          )
                        }
                        className={cn(
                          'relative inline-flex h-11 w-16 shrink-0 items-center rounded-xl p-1 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173FAD]',
                          activeBranchToggles.onlinePaymentEnabled
                            ? 'bg-[#008F83]'
                            : 'bg-[#CBD5E1]',
                          !canToggleExtraFeatures && 'opacity-70'
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'inline-block h-9 w-7 rounded-lg bg-white shadow-xs transition-transform duration-200',
                            activeBranchToggles.onlinePaymentEnabled
                              ? 'translate-x-7'
                              : 'translate-x-0'
                          )}
                        />
                      </button>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-[#5A6B8A]">
                      Status untuk <strong>{effectiveToggleBranch.name}</strong>:{' '}
                      <strong className="text-[#16233F]">
                        {activeBranchToggles.onlinePaymentEnabled
                          ? 'MENYALA (Tombol bayar dan modal checkout tampil)'
                          : 'MATI (Bawaan PRD: tagihan, instruksi manual, dan status konfirmasi staf)'}
                      </strong>
                      .
                    </p>
                  </div>

                  {/* Optional Manual Payment Instruction */}
                  <form
                    onSubmit={(e) => void handleSaveManualInstructionSubmit(e)}
                    className="space-y-2 border-t border-[#E6EAF2] pt-3"
                  >
                    <label
                      htmlFor="manual-payment-instruction"
                      className="block text-xs font-semibold text-[#16233F]"
                    >
                      Instruksi Pembayaran Manual Cabang (tampil saat saklar MATI)
                    </label>
                    <textarea
                      id="manual-payment-instruction"
                      rows={2}
                      value={manualNoteDraft}
                      onChange={(e) => setManualNoteDraft(e.target.value)}
                      disabled={!canToggleExtraFeatures || savingManualNote}
                      placeholder="Contoh: Transfer ke Rekening Sekolah atau bayar langsung di loket cabang, lalu kirim bukti ke WhatsApp staf keuangan."
                      className="w-full rounded-xl border border-[#D4DCEB] bg-white p-2.5 text-xs text-[#16233F] focus:border-[#173FAD] focus:outline-none disabled:bg-[#F8FAFC] disabled:text-[#5A6B8A]"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={!canToggleExtraFeatures || savingManualNote}
                        className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#173FAD] bg-white px-3 text-xs font-semibold text-[#173FAD] hover:bg-[#EEF4FF] disabled:opacity-50"
                      >
                        {savingManualNote ? 'Menyimpan...' : 'Simpan Instruksi Manual'}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Toggle 2: Unggah Media Langsung */}
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/45 p-5">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <Upload className="mt-0.5 h-5 w-5 shrink-0 text-[#008F83]" />
                        <div>
                          <h4 className="font-display text-sm font-bold text-[#16233F]">
                            Unggah Media Langsung
                          </h4>
                          <p className="mt-0.5 text-xs font-semibold text-[#92400E]">
                            {EXTRA_FEATURE_DISCLAIMER}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={activeBranchToggles.directMediaUploadEnabled}
                        aria-label={`Saklar Unggah Media Langsung untuk ${effectiveToggleBranch.name}`}
                        disabled={
                          togglingKey ===
                          `${effectiveToggleBranch.id}:directMediaUploadEnabled`
                        }
                        onClick={() =>
                          void handleToggleExtraFeatureClick(
                            'directMediaUploadEnabled',
                            !activeBranchToggles.directMediaUploadEnabled
                          )
                        }
                        className={cn(
                          'relative inline-flex h-11 w-16 shrink-0 items-center rounded-xl p-1 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173FAD]',
                          activeBranchToggles.directMediaUploadEnabled
                            ? 'bg-[#008F83]'
                            : 'bg-[#CBD5E1]',
                          !canToggleExtraFeatures && 'opacity-70'
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'inline-block h-9 w-7 rounded-lg bg-white shadow-xs transition-transform duration-200',
                            activeBranchToggles.directMediaUploadEnabled
                              ? 'translate-x-7'
                              : 'translate-x-0'
                          )}
                        />
                      </button>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-[#5A6B8A]">
                      Status untuk <strong>{effectiveToggleBranch.name}</strong>:{' '}
                      <strong className="text-[#16233F]">
                        {activeBranchToggles.directMediaUploadEnabled
                          ? 'MENYALA (Unggah berkas foto JPG/PNG/WebP langsung ke server aktif)'
                          : 'MATI (Bawaan PRD: foto dokumentasi laporan harian dimasukkan melalui URL)'}
                      </strong>
                      .
                    </p>
                  </div>

                  {/* PDF Digital Signature & Stamp Config for Selected Branch */}
                  <form
                    onSubmit={(e) => void handleSaveStampSubmit(e)}
                    className="space-y-3 border-t border-[#E6EAF2] pt-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <FileCheck2 className="h-4 w-4 text-[#173FAD]" />
                        <span className="text-xs font-bold text-[#16233F]">
                          Tanda Tangan &amp; Stempel Digital PDF ({effectiveToggleBranch.shortName})
                        </span>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#16233F]">
                        <input
                          type="checkbox"
                          checked={stampDraftEnabled}
                          disabled={!canEditStamp || savingStamp}
                          onChange={(e) => setStampDraftEnabled(e.target.checked)}
                          className="h-4 w-4 rounded border-[#CBD5E1] accent-[#173FAD]"
                        />
                        Tampilkan di PDF
                      </label>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        aria-label="Nama penandatangan PDF"
                        value={stampDraftSignerName}
                        disabled={!canEditStamp || savingStamp}
                        onChange={(e) => setStampDraftSignerName(e.target.value)}
                        placeholder="Nama penandatangan"
                        className="min-h-[40px] rounded-xl border border-[#D4DCEB] bg-white px-2.5 text-xs text-[#16233F]"
                      />
                      <input
                        type="text"
                        aria-label="Jabatan penandatangan PDF"
                        value={stampDraftSignerTitle}
                        disabled={!canEditStamp || savingStamp}
                        onChange={(e) => setStampDraftSignerTitle(e.target.value)}
                        placeholder="Jabatan (mis. Kepala Sekolah)"
                        className="min-h-[40px] rounded-xl border border-[#D4DCEB] bg-white px-2.5 text-xs text-[#16233F]"
                      />
                      <input
                        type="text"
                        aria-label="Teks stempel digital"
                        value={stampDraftLabel}
                        disabled={!canEditStamp || savingStamp}
                        onChange={(e) => setStampDraftLabel(e.target.value)}
                        placeholder="Teks stempel cabang"
                        className="min-h-[40px] rounded-xl border border-[#D4DCEB] bg-white px-2.5 text-xs text-[#16233F]"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#5A6B8A]">
                        Dipakai pada ekspor PDF satu halaman Kwitansi SPP &amp; Rapor resmi.
                      </span>
                      <button
                        type="submit"
                        disabled={!canEditStamp || savingStamp}
                        className="btn-press inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-[#173FAD] px-3 text-xs font-semibold text-white hover:bg-[#102C7A] disabled:opacity-50"
                      >
                        {savingStamp ? 'Menyimpan...' : 'Simpan Stempel PDF'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {toggleFeedback && (
              <div
                role={toggleFeedback.tone === 'error' ? 'alert' : 'status'}
                className={cn(
                  'flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium',
                  toggleFeedback.tone === 'ok'
                    ? 'border-[#BCE9D7] bg-[#E6F7F4] text-[#0E4D45]'
                    : 'border-[#F3B7B2] bg-[#FDECEA] text-[#8C1D18]'
                )}
              >
                {toggleFeedback.tone === 'ok' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#008F83]" />
                ) : (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B3261E]" />
                )}
                <span>{toggleFeedback.message}</span>
              </div>
            )}

            {stampNotice && (
              <div
                role={stampNotice.tone === 'error' ? 'alert' : 'status'}
                className={cn(
                  'flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium',
                  stampNotice.tone === 'ok'
                    ? 'border-[#BCE9D7] bg-[#E6F7F4] text-[#0E4D45]'
                    : 'border-[#F3B7B2] bg-[#FDECEA] text-[#8C1D18]'
                )}
              >
                {stampNotice.tone === 'ok' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#008F83]" />
                ) : (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B3261E]" />
                )}
                <span>{stampNotice.message}</span>
              </div>
            )}
          </div>
        )}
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
