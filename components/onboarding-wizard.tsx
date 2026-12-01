'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  CalendarRange,
  Check,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Lock,
  PauseCircle,
  Plus,
  Trash2,
  UserCheck,
  Wallet,
} from 'lucide-react';
import {
  buildOfficialFeesKnowledgeEntry,
  canAccessOnboardingStep,
  getCompletedCoreStepsCount,
  getOnboardingProgressPercent,
  ONBOARDING_PROGRAM_LEVELS,
  ONBOARDING_STEPS,
  validateOnboardingStep1,
  validateOnboardingStep2,
  validateOnboardingStep3,
  validateOnboardingStep4,
  validateOnboardingStep5,
} from '@/lib/onboarding-setup';
import { cn, formatRupiah } from '@/lib/utils';
import type {
  OnboardingAcademicPeriodData,
  OnboardingInitialUsersData,
  OnboardingOfficialFeesData,
  OnboardingOrgBranchData,
  OnboardingProgramConfig,
  OnboardingSetupState,
  OnboardingStepNumber,
  ProgramLevel,
} from '@/lib/types';

interface OnboardingWizardProps {
  open: boolean;
  setupState: OnboardingSetupState;
  initialStep?: OnboardingStepNumber;
  officialFeesKbStatus?: 'aktif' | 'menunggu_persetujuan' | 'belum_ada';
  onSaveStep1: (
    data: OnboardingOrgBranchData
  ) => Promise<{ ok: boolean; error?: string }>;
  onSaveStep2: (
    programs: OnboardingProgramConfig[]
  ) => Promise<{ ok: boolean; error?: string }>;
  onSaveStep3: (
    period: OnboardingAcademicPeriodData
  ) => Promise<{ ok: boolean; error?: string }>;
  onSaveStep4: (
    users: OnboardingInitialUsersData
  ) => Promise<{ ok: boolean; error?: string }>;
  onSaveStep5: (
    fees: OnboardingOfficialFeesData
  ) => Promise<{ ok: boolean; error?: string }>;
  onCompleteOnboarding: (goToAilsa?: boolean) => Promise<void>;
  onPauseForLater: (draft: OnboardingSetupState) => Promise<void>;
}

const SEMESTER_OPTIONS = ['Semester 1 (Ganjil)', 'Semester 2 (Genap)'];

function parseNumericInput(raw: string): number | null {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return null;
  const num = Number(digits);
  return Number.isFinite(num) ? num : null;
}

function resolveInitialStep(
  setupState: OnboardingSetupState,
  initialStep?: OnboardingStepNumber
): OnboardingStepNumber {
  const targetStep = initialStep || setupState.currentStep || 1;
  if (canAccessOnboardingStep(targetStep, setupState.completedSteps)) {
    return targetStep;
  }
  return (
    ([1, 2, 3, 4, 5, 6] as OnboardingStepNumber[]).find(
      (s) => !setupState.completedSteps.includes(s)
    ) || 6
  );
}

export function OnboardingWizard(props: OnboardingWizardProps) {
  if (!props.open) return null;
  return (
    <OnboardingWizardDialog
      key={props.initialStep ?? 'auto'}
      {...props}
    />
  );
}

function OnboardingWizardDialog({
  setupState,
  initialStep,
  officialFeesKbStatus = 'belum_ada',
  onSaveStep1,
  onSaveStep2,
  onSaveStep3,
  onSaveStep4,
  onSaveStep5,
  onCompleteOnboarding,
  onPauseForLater,
}: OnboardingWizardProps) {
  const [activeStep, setActiveStep] = useState<OnboardingStepNumber>(() =>
    resolveInitialStep(setupState, initialStep)
  );
  const [orgBranch, setOrgBranch] = useState<OnboardingOrgBranchData>(
    () => setupState.orgBranch
  );
  const [programs, setPrograms] = useState<OnboardingProgramConfig[]>(
    () => setupState.programs
  );
  const [academicPeriod, setAcademicPeriod] =
    useState<OnboardingAcademicPeriodData>(() => setupState.academicPeriod);
  const [initialUsers, setInitialUsers] = useState<OnboardingInitialUsersData>(
    () => setupState.initialUsers
  );
  const [officialFees, setOfficialFees] = useState<OnboardingOfficialFeesData>(
    () => setupState.officialFees
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summaryError, setSummaryError] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [pausing, setPausing] = useState(false);

  const handlePauseClick = useCallback(async () => {
    if (submitting || pausing) return;
    setPausing(true);
    try {
      await onPauseForLater({
        ...setupState,
        currentStep: activeStep,
        pausedForLater: true,
        orgBranch,
        programs,
        academicPeriod,
        initialUsers,
        officialFees,
      });
    } finally {
      setPausing(false);
    }
  }, [
    submitting,
    pausing,
    onPauseForLater,
    setupState,
    activeStep,
    orgBranch,
    programs,
    academicPeriod,
    initialUsers,
    officialFees,
  ]);

  // Escape key pauses & saves draft safely
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting && !pausing) {
        e.preventDefault();
        void handlePauseClick();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [submitting, pausing, handlePauseClick]);

  const enabledPrograms = useMemo<ProgramLevel[]>(
    () => programs.filter((p) => p.enabled).map((p) => p.program),
    [programs]
  );

  const totalClassrooms = useMemo(
    () =>
      programs
        .filter((p) => p.enabled)
        .reduce((sum, p) => sum + p.classrooms.length, 0),
    [programs]
  );

  const previewDraftState = useMemo<OnboardingSetupState>(
    () => ({
      ...setupState,
      currentStep: activeStep,
      orgBranch,
      programs,
      academicPeriod,
      initialUsers,
      officialFees,
    }),
    [
      setupState,
      activeStep,
      orgBranch,
      programs,
      academicPeriod,
      initialUsers,
      officialFees,
    ]
  );

  const kbPreview = useMemo(
    () => buildOfficialFeesKnowledgeEntry(previewDraftState),
    [previewDraftState]
  );

  const progressPct = getOnboardingProgressPercent(setupState);
  const completedCoreCount = getCompletedCoreStepsCount(setupState);

  const handleSelectStepFromRail = (step: OnboardingStepNumber) => {
    if (submitting || pausing) return;
    if (!canAccessOnboardingStep(step, setupState.completedSteps)) {
      setSummaryError(
        `Langkah ${step} masih terkunci. Selesaikan dan simpan Langkah ${
          step - 1
        } terlebih dahulu.`
      );
      return;
    }
    setErrors({});
    setSummaryError('');
    setActiveStep(step);
  };

  const handleToggleProgram = (level: ProgramLevel) => {
    setErrors((prev) => {
      const next = { ...prev };
      delete next.programs;
      delete next[`program-${level}`];
      return next;
    });
    setPrograms((prev) =>
      prev.map((item) => {
        if (item.program !== level) return item;
        const nextEnabled = !item.enabled;
        return {
          ...item,
          enabled: nextEnabled,
          // When enabled with no rows yet, provide 1 blank classroom input row (no sample name)
          classrooms:
            nextEnabled && item.classrooms.length === 0
              ? [
                  {
                    id: `kelas-${level.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
                    name: '',
                    capacity: 0,
                  },
                ]
              : item.classrooms,
        };
      })
    );
  };

  const handleAddClassroom = (level: ProgramLevel) => {
    setPrograms((prev) =>
      prev.map((item) =>
        item.program === level
          ? {
              ...item,
              enabled: true,
              classrooms: [
                ...item.classrooms,
                {
                  id: `kelas-${level.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}-${item.classrooms.length + 1}`,
                  name: '',
                  capacity: 0,
                },
              ],
            }
          : item
      )
    );
  };

  const handleUpdateClassroom = (
    level: ProgramLevel,
    roomId: string,
    patch: { name?: string; capacity?: number }
  ) => {
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`program-${level}`];
      return next;
    });
    setPrograms((prev) =>
      prev.map((item) =>
        item.program === level
          ? {
              ...item,
              classrooms: item.classrooms.map((c) =>
                c.id === roomId ? { ...c, ...patch } : c
              ),
            }
          : item
      )
    );
  };

  const handleRemoveClassroom = (level: ProgramLevel, roomId: string) => {
    setPrograms((prev) =>
      prev.map((item) =>
        item.program === level
          ? {
              ...item,
              classrooms: item.classrooms.filter((c) => c.id !== roomId),
            }
          : item
      )
    );
  };

  const handlePrimaryNext = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || pausing) return;
    setErrors({});
    setSummaryError('');

    if (activeStep === 1) {
      const check = validateOnboardingStep1(orgBranch);
      if (!check.valid) {
        setErrors(check.errors);
        setSummaryError(check.summaryError || 'Periksa kembali isian Langkah 1.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await onSaveStep1(orgBranch);
        if (!res.ok) {
          setSummaryError(res.error || 'Gagal menyimpan Langkah 1.');
          return;
        }
        setActiveStep(2);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (activeStep === 2) {
      const check = validateOnboardingStep2(programs);
      if (!check.valid) {
        setErrors(check.errors);
        setSummaryError(check.summaryError || 'Periksa kembali isian Langkah 2.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await onSaveStep2(programs);
        if (!res.ok) {
          setSummaryError(res.error || 'Gagal menyimpan Langkah 2.');
          return;
        }
        setActiveStep(3);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (activeStep === 3) {
      const check = validateOnboardingStep3(academicPeriod);
      if (!check.valid) {
        setErrors(check.errors);
        setSummaryError(check.summaryError || 'Periksa kembali isian Langkah 3.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await onSaveStep3(academicPeriod);
        if (!res.ok) {
          setSummaryError(res.error || 'Gagal menyimpan Langkah 3.');
          return;
        }
        setActiveStep(4);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (activeStep === 4) {
      const check = validateOnboardingStep4(initialUsers);
      if (!check.valid) {
        setErrors(check.errors);
        setSummaryError(check.summaryError || 'Periksa kembali isian Langkah 4.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await onSaveStep4(initialUsers);
        if (!res.ok) {
          setSummaryError(res.error || 'Gagal menyimpan Langkah 4.');
          return;
        }
        setActiveStep(5);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (activeStep === 5) {
      const check = validateOnboardingStep5(officialFees, enabledPrograms);
      if (!check.valid) {
        setErrors(check.errors);
        setSummaryError(check.summaryError || 'Periksa kembali isian Langkah 5.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await onSaveStep5(officialFees);
        if (!res.ok) {
          setSummaryError(res.error || 'Gagal menyimpan Langkah 5.');
          return;
        }
        setActiveStep(6);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (activeStep === 6) {
      setSubmitting(true);
      try {
        await onCompleteOnboarding(false);
      } finally {
        setSubmitting(false);
      }
    }
  };

  const currentStepMeta = ONBOARDING_STEPS[activeStep - 1];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#16233F]/60 p-0 backdrop-blur-[2px] sm:p-4 lg:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-wizard-title"
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
        className="flex h-[100dvh] w-full max-w-5xl flex-col overflow-hidden bg-white shadow-[0_24px_64px_rgba(22,35,63,0.24)] sm:h-auto sm:max-h-[90dvh] sm:rounded-[24px] sm:border sm:border-[#E6EAF2]"
      >
        {/* Top Bar */}
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-[#E6EAF2] bg-[#FFF9F0] px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <h2
              id="onboarding-wizard-title"
              className="truncate font-display text-lg font-bold text-[#16233F] sm:text-xl"
            >
              Penyiapan Awal Ruang Kerja
            </h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5A6B8A]">
              <span>Mode Operasional</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold tabular-nums text-[#173FAD]">
                Langkah {activeStep} dari 6
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {completedCoreCount}/5 langkah tersimpan ({progressPct}%)
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handlePauseClick()}
            disabled={submitting || pausing}
            className="btn-press inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-xs font-semibold text-[#16233F] hover:border-[#173FAD] hover:text-[#173FAD] disabled:opacity-50 sm:px-4 sm:text-sm"
          >
            {pausing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <PauseCircle className="h-4 w-4 text-[#5A6B8A]" />
            )}
            <span className="whitespace-nowrap">Simpan & Lanjutkan Nanti</span>
          </button>
        </header>

        {/* Mobile Compact Progress Bar */}
        <div className="shrink-0 border-b border-[#E6EAF2] bg-white px-5 py-3 lg:hidden">
          <div className="flex items-center justify-between text-xs font-semibold text-[#16233F]">
            <span>
              {activeStep}. {currentStepMeta.shortTitle}
            </span>
            <span className="tabular-nums text-[#008F83]">{progressPct}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E6EAF2]">
            <div
              style={{ width: `${Math.max(progressPct, 6)}%` }}
              className="h-full rounded-full bg-[#008F83] transition-all duration-300"
            />
          </div>
        </div>

        {/* Main 2-Column Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[288px_1fr]">
          {/* Desktop Sequential Step Rail */}
          <aside
            aria-label="Urutan langkah penyiapan"
            className="hidden flex-col justify-between border-r border-[#E6EAF2] bg-[#FFF9F0]/55 p-6 lg:flex"
          >
            <div>
              <div className="flex items-baseline justify-between">
                <p className="text-xs font-semibold text-[#5A6B8A]">
                  Progres Penyiapan
                </p>
                <span className="font-display text-sm font-bold tabular-nums text-[#008F83]">
                  {progressPct}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E6EAF2]">
                <div
                  style={{ width: `${Math.max(progressPct, 4)}%` }}
                  className="h-full rounded-full bg-[#008F83] transition-all duration-300"
                />
              </div>

              <ol className="mt-6 space-y-2">
                {ONBOARDING_STEPS.map((item) => {
                  const isCompleted =
                    item.step === 6
                      ? setupState.status === 'completed'
                      : setupState.completedSteps.includes(item.step);
                  const isCurrent = activeStep === item.step;
                  const isUnlocked = canAccessOnboardingStep(
                    item.step,
                    setupState.completedSteps
                  );

                  return (
                    <li key={item.step}>
                      <button
                        type="button"
                        onClick={() => handleSelectStepFromRail(item.step)}
                        disabled={!isUnlocked || submitting || pausing}
                        aria-current={isCurrent ? 'step' : undefined}
                        className={cn(
                          'flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors',
                          isCurrent
                            ? 'border-[#173FAD] bg-white text-[#16233F]'
                            : isCompleted
                            ? 'border-[#BCE9D7] bg-[#F2FBF7]/80 text-[#16233F] hover:bg-white'
                            : isUnlocked
                            ? 'border-transparent bg-transparent text-[#16233F] hover:border-[#E6EAF2] hover:bg-white'
                            : 'cursor-not-allowed border-transparent bg-transparent text-[#8A98B2] opacity-75'
                        )}
                      >
                        <span
                          className={cn(
                            'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums',
                            isCurrent
                              ? 'bg-[#173FAD] text-white'
                              : isCompleted
                              ? 'bg-[#008F83] text-white'
                              : isUnlocked
                              ? 'border border-[#CBD5E1] bg-white text-[#16233F]'
                              : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8]'
                          )}
                        >
                          {isCompleted && !isCurrent ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : !isUnlocked ? (
                            <Lock className="h-3 w-3" />
                          ) : (
                            item.step
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold">
                            {item.shortTitle}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#5A6B8A]">
                            {isCurrent
                              ? 'Sedang diisi'
                              : isCompleted
                              ? 'Tersimpan'
                              : isUnlocked
                              ? 'Siap diisi'
                              : 'Terkunci'}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>

            <p className="border-t border-[#E6EAF2] pt-4 text-xs leading-relaxed text-[#5A6B8A]">
              Langkah dijalankan berurutan dan tidak diisi data contoh. Setiap langkah yang disimpan langsung masuk ke Cloud Firestore.
            </p>
          </aside>

          {/* Right Form Container */}
          <form
            onSubmit={(e) => void handlePrimaryNext(e)}
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
            noValidate
          >
            <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
              <div className="mb-6 border-b border-[#E6EAF2] pb-4">
                <p className="text-xs font-semibold text-[#173FAD]">
                  Langkah {activeStep} dari 6
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-[#16233F]">
                  {currentStepMeta.title}
                </h3>
                <p className="mt-1 text-sm text-[#5A6B8A]">
                  {currentStepMeta.subtitle}
                </p>
              </div>

              {summaryError && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#F3B7B2] bg-[#FDECEA] px-4 py-3 text-sm text-[#8C1D18]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B3261E]" />
                  <span>{summaryError}</span>
                </div>
              )}

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeStep}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                >
                  {/* STEP 1: Organisasi & Cabang Pertama */}
                  {activeStep === 1 && (
                    <div className="space-y-5">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="wiz-org-name"
                            className="block text-sm font-semibold text-[#16233F]"
                          >
                            Nama Organisasi / Yayasan *
                          </label>
                          <input
                            id="wiz-org-name"
                            type="text"
                            value={orgBranch.organizationName}
                            onChange={(e) => {
                              setOrgBranch((p) => ({
                                ...p,
                                organizationName: e.target.value,
                              }));
                              setErrors((prev) => ({ ...prev, organizationName: '' }));
                            }}
                            placeholder="Nama organisasi atau yayasan pengelola"
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm text-[#16233F]"
                          />
                          {errors.organizationName && (
                            <p className="mt-1 text-xs font-medium text-[#B3261E]">
                              {errors.organizationName}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="wiz-branch-name"
                            className="block text-sm font-semibold text-[#16233F]"
                          >
                            Nama Cabang Pertama *
                          </label>
                          <input
                            id="wiz-branch-name"
                            type="text"
                            value={orgBranch.branchName}
                            onChange={(e) => {
                              setOrgBranch((p) => ({
                                ...p,
                                branchName: e.target.value,
                              }));
                              setErrors((prev) => ({ ...prev, branchName: '' }));
                            }}
                            placeholder="Nama lengkap sekolah cabang pertama"
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm text-[#16233F]"
                          />
                          {errors.branchName && (
                            <p className="mt-1 text-xs font-medium text-[#B3261E]">
                              {errors.branchName}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="wiz-short-name"
                            className="block text-sm font-semibold text-[#16233F]"
                          >
                            Nama Singkat Cabang (opsional)
                          </label>
                          <input
                            id="wiz-short-name"
                            type="text"
                            value={orgBranch.shortName}
                            onChange={(e) =>
                              setOrgBranch((p) => ({
                                ...p,
                                shortName: e.target.value,
                              }))
                            }
                            placeholder="Label singkat untuk menu pemilih cabang"
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm text-[#16233F]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="wiz-city"
                            className="block text-sm font-semibold text-[#16233F]"
                          >
                            Kota / Kabupaten *
                          </label>
                          <input
                            id="wiz-city"
                            type="text"
                            value={orgBranch.city}
                            onChange={(e) => {
                              setOrgBranch((p) => ({ ...p, city: e.target.value }));
                              setErrors((prev) => ({ ...prev, city: '' }));
                            }}
                            placeholder="Nama kota atau kabupaten lokasi cabang"
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm text-[#16233F]"
                          />
                          {errors.city && (
                            <p className="mt-1 text-xs font-medium text-[#B3261E]">
                              {errors.city}
                            </p>
                          )}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="wiz-address"
                          className="block text-sm font-semibold text-[#16233F]"
                        >
                          Alamat Lengkap Cabang *
                        </label>
                        <textarea
                          id="wiz-address"
                          rows={2}
                          value={orgBranch.address}
                          onChange={(e) => {
                            setOrgBranch((p) => ({ ...p, address: e.target.value }));
                            setErrors((prev) => ({ ...prev, address: '' }));
                          }}
                          placeholder="Nama jalan, nomor gedung, kecamatan, kode pos"
                          className="mt-1.5 w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 py-2.5 text-sm text-[#16233F]"
                        />
                        {errors.address && (
                          <p className="mt-1 text-xs font-medium text-[#B3261E]">
                            {errors.address}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="wiz-phone"
                            className="block text-sm font-semibold text-[#16233F]"
                          >
                            Nomor Telepon / WhatsApp Cabang *
                          </label>
                          <input
                            id="wiz-phone"
                            type="tel"
                            value={orgBranch.phone}
                            onChange={(e) => {
                              setOrgBranch((p) => ({ ...p, phone: e.target.value }));
                              setErrors((prev) => ({ ...prev, phone: '' }));
                            }}
                            placeholder="Format: 08xx-xxxx-xxxx atau (0xxx) xxxxxx"
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm tabular-nums text-[#16233F]"
                          />
                          {errors.phone && (
                            <p className="mt-1 text-xs font-medium text-[#B3261E]">
                              {errors.phone}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="wiz-contact-email"
                            className="block text-sm font-semibold text-[#16233F]"
                          >
                            Email Kontak Cabang (opsional)
                          </label>
                          <input
                            id="wiz-contact-email"
                            type="email"
                            value={orgBranch.contactEmail}
                            onChange={(e) => {
                              setOrgBranch((p) => ({
                                ...p,
                                contactEmail: e.target.value,
                              }));
                              setErrors((prev) => ({ ...prev, contactEmail: '' }));
                            }}
                            placeholder="Format: admin@namasekolah.id"
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm text-[#16233F]"
                          />
                          {errors.contactEmail && (
                            <p className="mt-1 text-xs font-medium text-[#B3261E]">
                              {errors.contactEmail}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: Program & Kelas */}
                  {activeStep === 2 && (
                    <div className="space-y-5">
                      <p className="text-sm text-[#5A6B8A]">
                        Centang program yang dibuka pada cabang ini, lalu tambahkan minimal satu kelas beserta kapasitasnya untuk setiap program aktif.
                      </p>

                      {errors.programs && (
                        <p className="text-xs font-semibold text-[#B3261E]">
                          {errors.programs}
                        </p>
                      )}

                      <div className="divide-y divide-[#E6EAF2] rounded-2xl border border-[#E6EAF2] bg-white">
                        {ONBOARDING_PROGRAM_LEVELS.map((level) => {
                          const config = programs.find((p) => p.program === level) || {
                            program: level,
                            enabled: false,
                            classrooms: [],
                          };
                          const fieldErr = errors[`program-${level}`];

                          return (
                            <div key={level} className="p-4 sm:p-5">
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-3">
                                  <input
                                    type="checkbox"
                                    checked={config.enabled}
                                    onChange={() => handleToggleProgram(level)}
                                    className="h-5 w-5 rounded border-[#CBD5E1] text-[#173FAD] focus:ring-[#173FAD]"
                                  />
                                  <div>
                                    <span className="font-display text-sm font-bold text-[#16233F]">
                                      Program {level}
                                    </span>
                                    <p className="text-xs text-[#5A6B8A]">
                                      {config.enabled
                                        ? `${config.classrooms.length} kelas ditambahkan`
                                        : 'Belum diaktifkan'}
                                    </p>
                                  </div>
                                </label>

                                {config.enabled && (
                                  <button
                                    type="button"
                                    onClick={() => handleAddClassroom(level)}
                                    className="btn-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#173FAD] bg-white px-3.5 text-xs font-semibold text-[#173FAD] hover:bg-[#EEF3FF]"
                                  >
                                    <Plus className="h-4 w-4" />
                                    Tambah Kelas
                                  </button>
                                )}
                              </div>

                              {fieldErr && (
                                <p className="mt-2 text-xs font-medium text-[#B3261E]">
                                  {fieldErr}
                                </p>
                              )}

                              {config.enabled && (
                                <div className="mt-4 space-y-2.5">
                                  {config.classrooms.length === 0 ? (
                                    <p className="text-xs text-[#5A6B8A]">
                                      Klik Tambah Kelas untuk mencatat ruang kelas pertama pada program {level}.
                                    </p>
                                  ) : (
                                    config.classrooms.map((room, idx) => (
                                      <div
                                        key={room.id}
                                        className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_140px_44px] sm:items-end"
                                      >
                                        <div>
                                          <label
                                            htmlFor={`room-name-${room.id}`}
                                            className="block text-xs font-semibold text-[#5A6B8A]"
                                          >
                                            Nama Kelas {idx + 1} *
                                          </label>
                                          <input
                                            id={`room-name-${room.id}`}
                                            type="text"
                                            value={room.name}
                                            onChange={(e) =>
                                              handleUpdateClassroom(level, room.id, {
                                                name: e.target.value,
                                              })
                                            }
                                            placeholder="Masukkan nama kelas"
                                            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm text-[#16233F]"
                                          />
                                        </div>

                                        <div>
                                          <label
                                            htmlFor={`room-cap-${room.id}`}
                                            className="block text-xs font-semibold text-[#5A6B8A]"
                                          >
                                            Kapasitas Anak *
                                          </label>
                                          <input
                                            id={`room-cap-${room.id}`}
                                            type="number"
                                            min={1}
                                            max={60}
                                            value={room.capacity > 0 ? room.capacity : ''}
                                            onChange={(e) =>
                                              handleUpdateClassroom(level, room.id, {
                                                capacity: Number(e.target.value) || 0,
                                              })
                                            }
                                            placeholder="1-60"
                                            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm tabular-nums text-[#16233F]"
                                          />
                                        </div>

                                        <button
                                          type="button"
                                          aria-label={`Hapus kelas ${idx + 1} di program ${level}`}
                                          onClick={() =>
                                            handleRemoveClassroom(level, room.id)
                                          }
                                          className="btn-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#E6EAF2] text-[#B3261E] hover:bg-[#FDECEA]"
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </button>
                                      </div>
                                    ))
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* STEP 3: Tahun Ajaran / Periode Berjalan */}
                  {activeStep === 3 && (
                    <div className="space-y-5">
                      <div>
                        <label
                          htmlFor="wiz-academic-year"
                          className="block text-sm font-semibold text-[#16233F]"
                        >
                          Tahun Ajaran Berjalan *
                        </label>
                        <input
                          id="wiz-academic-year"
                          type="text"
                          value={academicPeriod.academicYear}
                          onChange={(e) => {
                            setAcademicPeriod((p) => ({
                              ...p,
                              academicYear: e.target.value,
                            }));
                            setErrors((prev) => ({ ...prev, academicYear: '' }));
                          }}
                          placeholder="Format: 2026/2027"
                          className="mt-1.5 min-h-[44px] w-full max-w-sm rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm tabular-nums text-[#16233F]"
                        />
                        {errors.academicYear && (
                          <p className="mt-1 text-xs font-medium text-[#B3261E]">
                            {errors.academicYear}
                          </p>
                        )}
                      </div>

                      <div>
                        <p className="block text-sm font-semibold text-[#16233F]">
                          Semester / Periode Berjalan *
                        </p>
                        <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {SEMESTER_OPTIONS.map((option) => {
                            const selected = academicPeriod.semesterLabel === option;
                            return (
                              <button
                                key={option}
                                type="button"
                                onClick={() => {
                                  setAcademicPeriod((p) => ({
                                    ...p,
                                    semesterLabel: option,
                                  }));
                                  setErrors((prev) => ({
                                    ...prev,
                                    semesterLabel: '',
                                  }));
                                }}
                                aria-pressed={selected}
                                className={cn(
                                  'btn-press flex min-h-[48px] items-center justify-between rounded-xl border px-4 text-left text-sm font-semibold transition-colors',
                                  selected
                                    ? 'border-[#173FAD] bg-[#EEF3FF] text-[#173FAD]'
                                    : 'border-[#D4DCEB] bg-white text-[#16233F] hover:border-[#173FAD]/50'
                                )}
                              >
                                <span>{option}</span>
                                {selected && <Check className="h-4 w-4 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                        {errors.semesterLabel && (
                          <p className="mt-1.5 text-xs font-medium text-[#B3261E]">
                            {errors.semesterLabel}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="wiz-start-date"
                            className="block text-sm font-semibold text-[#16233F]"
                          >
                            Tanggal Mulai Periode *
                          </label>
                          <input
                            id="wiz-start-date"
                            type="date"
                            value={academicPeriod.startDate}
                            onChange={(e) => {
                              setAcademicPeriod((p) => ({
                                ...p,
                                startDate: e.target.value,
                              }));
                              setErrors((prev) => ({ ...prev, startDate: '' }));
                            }}
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm tabular-nums text-[#16233F]"
                          />
                          {errors.startDate && (
                            <p className="mt-1 text-xs font-medium text-[#B3261E]">
                              {errors.startDate}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="wiz-end-date"
                            className="block text-sm font-semibold text-[#16233F]"
                          >
                            Tanggal Berakhir Periode *
                          </label>
                          <input
                            id="wiz-end-date"
                            type="date"
                            value={academicPeriod.endDate}
                            onChange={(e) => {
                              setAcademicPeriod((p) => ({
                                ...p,
                                endDate: e.target.value,
                              }));
                              setErrors((prev) => ({ ...prev, endDate: '' }));
                            }}
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm tabular-nums text-[#16233F]"
                          />
                          {errors.endDate && (
                            <p className="mt-1 text-xs font-medium text-[#B3261E]">
                              {errors.endDate}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 4: Pengguna Pertama (Kepala Sekolah & Staf Keuangan) */}
                  {activeStep === 4 && (
                    <div className="space-y-6">
                      <p className="text-sm leading-relaxed text-[#5A6B8A]">
                        Masukkan nama dan email Google untuk mengundang <strong>Kepala Sekolah</strong> serta <strong>Staf Keuangan</strong> cabang{' '}
                        <strong>{orgBranch.branchName || 'pertama'}</strong>. Keduanya langsung menerima hak peran resmi di Cloud Firestore agar dapat masuk lewat login Google.
                      </p>

                      {/* Role 1: Kepala Sekolah */}
                      <div className="border-t border-[#E6EAF2] pt-5">
                        <div className="flex items-center gap-2 text-sm font-bold text-[#16233F]">
                          <UserCheck className="h-4 w-4 text-[#173FAD]" />
                          <span>1. Akun Kepala Sekolah</span>
                          <span className="text-xs font-normal text-[#5A6B8A]">
                            (Peran: kepala_sekolah)
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#5A6B8A]">
                          Meninjau laporan harian guru, menyetujui rapor berkala, dan mengawasi operasional cabang.
                        </p>

                        <div className="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="wiz-ks-name"
                              className="block text-sm font-semibold text-[#16233F]"
                            >
                              Nama Lengkap Kepala Sekolah *
                            </label>
                            <input
                              id="wiz-ks-name"
                              type="text"
                              value={initialUsers.kepalaSekolah.name}
                              onChange={(e) => {
                                setInitialUsers((p) => ({
                                  ...p,
                                  kepalaSekolah: {
                                    ...p.kepalaSekolah,
                                    name: e.target.value,
                                  },
                                }));
                                setErrors((prev) => ({
                                  ...prev,
                                  kepalaSekolahName: '',
                                }));
                              }}
                              placeholder="Nama lengkap kepala sekolah"
                              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm text-[#16233F]"
                            />
                            {errors.kepalaSekolahName && (
                              <p className="mt-1 text-xs font-medium text-[#B3261E]">
                                {errors.kepalaSekolahName}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="wiz-ks-email"
                              className="block text-sm font-semibold text-[#16233F]"
                            >
                              Email Google Kepala Sekolah *
                            </label>
                            <input
                              id="wiz-ks-email"
                              type="email"
                              value={initialUsers.kepalaSekolah.email}
                              onChange={(e) => {
                                setInitialUsers((p) => ({
                                  ...p,
                                  kepalaSekolah: {
                                    ...p.kepalaSekolah,
                                    email: e.target.value,
                                  },
                                }));
                                setErrors((prev) => ({
                                  ...prev,
                                  kepalaSekolahEmail: '',
                                }));
                              }}
                              placeholder="Format: nama@gmail.com atau email sekolah"
                              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm text-[#16233F]"
                            />
                            {errors.kepalaSekolahEmail && (
                              <p className="mt-1 text-xs font-medium text-[#B3261E]">
                                {errors.kepalaSekolahEmail}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Role 2: Staf Keuangan */}
                      <div className="border-t border-[#E6EAF2] pt-5">
                        <div className="flex items-center gap-2 text-sm font-bold text-[#16233F]">
                          <Wallet className="h-4 w-4 text-[#008F83]" />
                          <span>2. Akun Staf Keuangan</span>
                          <span className="text-xs font-normal text-[#5A6B8A]">
                            (Peran: staf_keuangan)
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#5A6B8A]">
                          Menerbitkan tagihan SPP massal, mengonfirmasi pelunasan, dan mengelola buku kas cabang.
                        </p>

                        <div className="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="wiz-fin-name"
                              className="block text-sm font-semibold text-[#16233F]"
                            >
                              Nama Lengkap Staf Keuangan *
                            </label>
                            <input
                              id="wiz-fin-name"
                              type="text"
                              value={initialUsers.stafKeuangan.name}
                              onChange={(e) => {
                                setInitialUsers((p) => ({
                                  ...p,
                                  stafKeuangan: {
                                    ...p.stafKeuangan,
                                    name: e.target.value,
                                  },
                                }));
                                setErrors((prev) => ({
                                  ...prev,
                                  stafKeuanganName: '',
                                }));
                              }}
                              placeholder="Nama lengkap staf keuangan"
                              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm text-[#16233F]"
                            />
                            {errors.stafKeuanganName && (
                              <p className="mt-1 text-xs font-medium text-[#B3261E]">
                                {errors.stafKeuanganName}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="wiz-fin-email"
                              className="block text-sm font-semibold text-[#16233F]"
                            >
                              Email Google Staf Keuangan *
                            </label>
                            <input
                              id="wiz-fin-email"
                              type="email"
                              value={initialUsers.stafKeuangan.email}
                              onChange={(e) => {
                                setInitialUsers((p) => ({
                                  ...p,
                                  stafKeuangan: {
                                    ...p.stafKeuangan,
                                    email: e.target.value,
                                  },
                                }));
                                setErrors((prev) => ({
                                  ...prev,
                                  stafKeuanganEmail: '',
                                }));
                              }}
                              placeholder="Format: keuangan@gmail.com atau email sekolah"
                              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm text-[#16233F]"
                            />
                            {errors.stafKeuanganEmail && (
                              <p className="mt-1 text-xs font-medium text-[#B3261E]">
                                {errors.stafKeuanganEmail}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 5: Biaya Resmi & Bank Pengetahuan Ailsa */}
                  {activeStep === 5 && (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="wiz-reg-fee"
                            className="block text-sm font-semibold text-[#16233F]"
                          >
                            Biaya Pendaftaran Resmi (Rp) *
                          </label>
                          <input
                            id="wiz-reg-fee"
                            type="text"
                            inputMode="numeric"
                            value={
                              officialFees.registrationFee !== null
                                ? String(officialFees.registrationFee)
                                : ''
                            }
                            onChange={(e) => {
                              setOfficialFees((p) => ({
                                ...p,
                                registrationFee: parseNumericInput(e.target.value),
                              }));
                              setErrors((prev) => ({ ...prev, registrationFee: '' }));
                            }}
                            placeholder="Masukkan nominal rupiah, angka saja"
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm tabular-nums text-[#16233F]"
                          />
                          {officialFees.registrationFee !== null && (
                            <p className="mt-1 text-xs font-medium tabular-nums text-[#008F83]">
                              Terbaca: {formatRupiah(officialFees.registrationFee)}
                            </p>
                          )}
                          {errors.registrationFee && (
                            <p className="mt-1 text-xs font-medium text-[#B3261E]">
                              {errors.registrationFee}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="wiz-due-day"
                            className="block text-sm font-semibold text-[#16233F]"
                          >
                            Tanggal Jatuh Tempo SPP Bulanan (opsional)
                          </label>
                          <input
                            id="wiz-due-day"
                            type="number"
                            min={1}
                            max={28}
                            value={
                              officialFees.paymentDueDay !== null
                                ? officialFees.paymentDueDay
                                : ''
                            }
                            onChange={(e) => {
                              const raw = e.target.value.trim();
                              setOfficialFees((p) => ({
                                ...p,
                                paymentDueDay: raw ? Number(raw) : null,
                              }));
                              setErrors((prev) => ({ ...prev, paymentDueDay: '' }));
                            }}
                            placeholder="Angka tanggal 1 sampai 28"
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm tabular-nums text-[#16233F]"
                          />
                          {errors.paymentDueDay && (
                            <p className="mt-1 text-xs font-medium text-[#B3261E]">
                              {errors.paymentDueDay}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="border-t border-[#E6EAF2] pt-5">
                        <h4 className="text-sm font-bold text-[#16233F]">
                          Tarif SPP Bulanan per Program Aktif *
                        </h4>
                        <p className="mt-0.5 text-xs text-[#5A6B8A]">
                          Nominal ini otomatis digunakan sebagai acuan tagihan SPP massal dan draf dokumen Bank Pengetahuan Ailsa.
                        </p>

                        <div className="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                          {enabledPrograms.map((prog) => {
                            const val = officialFees.sppByProgram[prog];
                            const errMsg = errors[`spp-${prog}`];
                            return (
                              <div key={prog}>
                                <label
                                  htmlFor={`wiz-spp-${prog}`}
                                  className="block text-sm font-semibold text-[#16233F]"
                                >
                                  SPP Program {prog} (Rp / bulan) *
                                </label>
                                <input
                                  id={`wiz-spp-${prog}`}
                                  type="text"
                                  inputMode="numeric"
                                  value={typeof val === 'number' ? String(val) : ''}
                                  onChange={(e) => {
                                    const parsed = parseNumericInput(e.target.value);
                                    setOfficialFees((p) => {
                                      const nextMap = { ...p.sppByProgram };
                                      if (parsed === null) {
                                        delete nextMap[prog];
                                      } else {
                                        nextMap[prog] = parsed;
                                      }
                                      return { ...p, sppByProgram: nextMap };
                                    });
                                    setErrors((prev) => ({
                                      ...prev,
                                      [`spp-${prog}`]: '',
                                    }));
                                  }}
                                  placeholder="Nominal rupiah, angka saja"
                                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm tabular-nums text-[#16233F]"
                                />
                                {typeof val === 'number' && val > 0 && (
                                  <p className="mt-1 text-xs font-medium tabular-nums text-[#008F83]">
                                    Terbaca: {formatRupiah(val)} / bulan
                                  </p>
                                )}
                                {errMsg && (
                                  <p className="mt-1 text-xs font-medium text-[#B3261E]">
                                    {errMsg}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="wiz-fee-notes"
                          className="block text-sm font-semibold text-[#16233F]"
                        >
                          Catatan Resmi Pembayaran (opsional)
                        </label>
                        <textarea
                          id="wiz-fee-notes"
                          rows={2}
                          value={officialFees.feeNotes}
                          onChange={(e) =>
                            setOfficialFees((p) => ({
                              ...p,
                              feeNotes: e.target.value,
                            }))
                          }
                          placeholder="Ketentuan cicilan, cakupan seragam/camilan, atau kebijakan pengembalian"
                          className="mt-1.5 w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 py-2.5 text-sm text-[#16233F]"
                        />
                      </div>

                      {/* Transparent Ailsa Knowledge Base Handoff Preview */}
                      <div className="rounded-2xl border border-[#BCE9D7] bg-[#F2FBF7] p-4">
                        <div className="flex items-start gap-2.5">
                          <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#008F83]" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-[#0E4D45]">
                              Sinkron ke Bank Pengetahuan Ailsa (Status: Menunggu Persetujuan Admin)
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-[#16233F]">
                              Saat Langkah 5 disimpan, sistem membuat dokumen resmi <strong>{kbPreview.title}</strong> di Bank Pengetahuan Ailsa. Ailsa baru akan mengutip biaya ini setelah Admin menyetujuinya di modul Ailsa.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 6: Selesai */}
                  {activeStep === 6 && (
                    <div className="space-y-6">
                      <div className="rounded-2xl border border-[#BCE9D7] bg-[#F2FBF7] p-5">
                        <div className="flex items-start gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#008F83] text-white">
                            <CheckCircle2 className="h-5 w-5" />
                          </span>
                          <div>
                            <p className="font-display text-base font-bold text-[#16233F]">
                              Seluruh 5 langkah penyiapan awal sudah tersimpan
                            </p>
                            <p className="mt-1 text-sm text-[#0E4D45]">
                              Klik tombol Selesaikan Penyiapan di bawah untuk menandai status penyiapan 100% di dasbor dan membuka panduan 3 alur pertama.
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Verification Summary Table */}
                      <dl className="divide-y divide-[#E6EAF2] rounded-2xl border border-[#E6EAF2] bg-white text-sm">
                        <div className="grid grid-cols-1 gap-1 px-5 py-3.5 sm:grid-cols-[200px_1fr]">
                          <dt className="flex items-center gap-2 text-xs font-semibold text-[#5A6B8A]">
                            <Building2 className="h-3.5 w-3.5 text-[#173FAD]" />
                            Organisasi & Cabang
                          </dt>
                          <dd className="text-[#16233F]">
                            <strong>{orgBranch.organizationName}</strong> · {orgBranch.branchName} ({orgBranch.city})
                            <p className="mt-0.5 text-xs text-[#5A6B8A]">
                              {orgBranch.address} · {orgBranch.phone}
                            </p>
                          </dd>
                        </div>

                        <div className="grid grid-cols-1 gap-1 px-5 py-3.5 sm:grid-cols-[200px_1fr]">
                          <dt className="flex items-center gap-2 text-xs font-semibold text-[#5A6B8A]">
                            <GraduationCap className="h-3.5 w-3.5 text-[#173FAD]" />
                            Program & Kelas
                          </dt>
                          <dd className="text-[#16233F]">
                            <strong>{enabledPrograms.length} program aktif</strong> ·{' '}
                            <span className="tabular-nums">{totalClassrooms} kelas</span>
                            <p className="mt-0.5 text-xs text-[#5A6B8A]">
                              {programs
                                .filter((p) => p.enabled)
                                .map(
                                  (p) =>
                                    `${p.program} (${p.classrooms
                                      .map((c) => c.name)
                                      .join(', ')})`
                                )
                                .join(' · ')}
                            </p>
                          </dd>
                        </div>

                        <div className="grid grid-cols-1 gap-1 px-5 py-3.5 sm:grid-cols-[200px_1fr]">
                          <dt className="flex items-center gap-2 text-xs font-semibold text-[#5A6B8A]">
                            <CalendarRange className="h-3.5 w-3.5 text-[#173FAD]" />
                            Tahun Ajaran
                          </dt>
                          <dd className="text-[#16233F]">
                            <strong>{academicPeriod.academicYear}</strong> ·{' '}
                            {academicPeriod.semesterLabel}
                            <p className="mt-0.5 text-xs tabular-nums text-[#5A6B8A]">
                              {academicPeriod.startDate} s.d. {academicPeriod.endDate}
                            </p>
                          </dd>
                        </div>

                        <div className="grid grid-cols-1 gap-1 px-5 py-3.5 sm:grid-cols-[200px_1fr]">
                          <dt className="flex items-center gap-2 text-xs font-semibold text-[#5A6B8A]">
                            <UserCheck className="h-3.5 w-3.5 text-[#173FAD]" />
                            Pengguna Awal
                          </dt>
                          <dd className="space-y-1 text-xs text-[#16233F]">
                            <p>
                              Kepala Sekolah: <strong>{initialUsers.kepalaSekolah.name}</strong> ({initialUsers.kepalaSekolah.email})
                            </p>
                            <p>
                              Staf Keuangan: <strong>{initialUsers.stafKeuangan.name}</strong> ({initialUsers.stafKeuangan.email})
                            </p>
                          </dd>
                        </div>

                        <div className="grid grid-cols-1 gap-1 px-5 py-3.5 sm:grid-cols-[200px_1fr]">
                          <dt className="flex items-center gap-2 text-xs font-semibold text-[#5A6B8A]">
                            <Wallet className="h-3.5 w-3.5 text-[#008F83]" />
                            Biaya Resmi & Ailsa
                          </dt>
                          <dd className="space-y-1 text-xs text-[#16233F]">
                            <p className="tabular-nums">
                              Pendaftaran:{' '}
                              <strong>
                                {formatRupiah(officialFees.registrationFee ?? 0)}
                              </strong>{' '}
                              ·{' '}
                              {enabledPrograms
                                .map(
                                  (prog) =>
                                    `${prog}: ${formatRupiah(
                                      officialFees.sppByProgram[prog] || 0
                                    )}`
                                )
                                .join(' · ')}
                            </p>
                            <p className="text-[#5A6B8A]">
                              Status Bank Pengetahuan Ailsa:{' '}
                              <strong
                                className={
                                  officialFeesKbStatus === 'aktif'
                                    ? 'text-[#008F83]'
                                    : 'text-[#B45309]'
                                }
                              >
                                {officialFeesKbStatus === 'aktif'
                                  ? 'Aktif dibaca Ailsa'
                                  : 'Menunggu persetujuan admin di modul Ailsa'}
                              </strong>
                            </p>
                          </dd>
                        </div>
                      </dl>

                      {/* Preview of the 3 first operational flows */}
                      <div className="border-t border-[#E6EAF2] pt-4">
                        <p className="text-xs font-bold text-[#16233F]">
                          3 alur pertama yang langsung tersedia di Dasbor setelah selesai:
                        </p>
                        <ol className="mt-2.5 grid grid-cols-1 gap-2.5 text-xs text-[#5A6B8A] sm:grid-cols-3">
                          <li className="rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-3">
                            <span className="font-bold text-[#16233F]">
                              1. Tambah Anak
                            </span>
                            <p className="mt-0.5">
                              Daftarkan siswa pertama ke program dan kelas yang baru dibuat.
                            </p>
                          </li>
                          <li className="rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-3">
                            <span className="font-bold text-[#16233F]">
                              2. Buat Laporan Harian
                            </span>
                            <p className="mt-0.5">
                              Catat aktivitas Montessori harian dengan apparatus dan foto.
                            </p>
                          </li>
                          <li className="rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-3">
                            <span className="font-bold text-[#16233F]">
                              3. Buat Tagihan SPP
                            </span>
                            <p className="mt-0.5">
                              Terbitkan tagihan bulanan memakai tarif resmi Langkah 5.
                            </p>
                          </li>
                        </ol>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Sticky Bottom Actions */}
            <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#E6EAF2] bg-[#FFF9F0]/70 px-5 py-4 sm:px-8">
              <div className="flex items-center gap-2">
                {activeStep > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setErrors({});
                      setSummaryError('');
                      setActiveStep((activeStep - 1) as OnboardingStepNumber);
                    }}
                    disabled={submitting || pausing}
                    className="btn-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#D4DCEB] bg-white px-4 text-sm font-semibold text-[#16233F] hover:border-[#173FAD] disabled:opacity-50"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Kembali
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {activeStep === 6 && officialFeesKbStatus !== 'aktif' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitting(true);
                      void onCompleteOnboarding(true).finally(() =>
                        setSubmitting(false)
                      );
                    }}
                    disabled={submitting || pausing}
                    className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#173FAD] bg-white px-4 text-sm font-semibold text-[#173FAD] hover:bg-[#EEF3FF] disabled:opacity-50"
                  >
                    <BookOpen className="h-4 w-4" />
                    Selesaikan & Setujui Biaya di Ailsa
                  </button>
                )}

                <button
                  type="submit"
                  disabled={submitting || pausing}
                  className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-5 text-sm font-semibold text-white hover:bg-[#102C7A] disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : activeStep === 6 ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : null}
                  <span>
                    {activeStep === 6
                      ? 'Selesaikan Penyiapan & Buka Dasbor'
                      : `Simpan & Lanjut ke Langkah ${activeStep + 1}`}
                  </span>
                  {!submitting && activeStep < 6 && (
                    <ArrowRight className="h-4 w-4" />
                  )}
                </button>
              </div>
            </footer>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
