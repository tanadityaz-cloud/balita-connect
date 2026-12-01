'use client';

import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Baby,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  FlaskConical,
  Lock,
  UserPlus,
  Wallet,
} from 'lucide-react';
import {
  ChildAvatar,
  StatusChip,
} from '@/components/ui-primitives';
import {
  canViewAllBranches,
  hasPermission,
  PERMISSIONS,
} from '@/lib/rbac';
import {
  getCompletedCoreStepsCount,
  getHighestUnlockedStep,
  getOnboardingProgressPercent,
  ONBOARDING_STEPS,
} from '@/lib/onboarding-setup';
import {
  DAILY_FLOW_SCHEDULE,
  WEEKLY_ATTENDANCE_DATA,
} from '@/lib/seed-data';
import {
  formatIndonesianDate,
  formatRupiah,
  getTimeGreeting,
} from '@/lib/utils';
import type {
  AdmissionLead,
  Branch,
  Child,
  DailyReport,
  DemoRole,
  Invoice,
  LeaveRequest,
  NavSectionId,
  OnboardingSetupState,
  OnboardingStepNumber,
  ProgramLevel,
} from '@/lib/types';

interface DashboardViewProps {
  demoMode: boolean;
  demoRole: DemoRole;
  actorName?: string;
  assignedClasses?: ProgramLevel[];
  activeBranchId: string;
  branches: Branch[];
  childrenList: Child[];
  reports: DailyReport[];
  invoices: Invoice[];
  leads: AdmissionLead[];
  leaveRequests: LeaveRequest[];
  onboardingSetup: OnboardingSetupState;
  officialFeesKbStatus?: 'aktif' | 'menunggu_persetujuan' | 'belum_ada';
  canManageOnboarding: boolean;
  onOpenOnboardingWizard: (step?: OnboardingStepNumber) => void;
  onNavigate: (section: NavSectionId) => void;
  onCreateDailyReport: () => void;
  onOpenChild: (childId: string) => void;
  onToggleDemoMode?: (next: boolean) => void;
}

const noopSubscribe = () => () => {};

function useHydrationSafeGreeting() {
  return React.useSyncExternalStore(
    noopSubscribe,
    () => getTimeGreeting(),
    () => 'Selamat datang'
  );
}

export function DashboardView({
  demoMode,
  demoRole,
  actorName,
  assignedClasses = [],
  activeBranchId,
  branches,
  childrenList,
  reports,
  invoices,
  leads,
  leaveRequests,
  onboardingSetup,
  officialFeesKbStatus = 'belum_ada',
  canManageOnboarding,
  onOpenOnboardingWizard,
  onNavigate,
  onCreateDailyReport,
  onOpenChild,
  onToggleDemoMode,
}: DashboardViewProps) {
  const isAllBranches = canViewAllBranches(demoRole) && activeBranchId === 'all';
  const activeBranch =
    branches.find((b) => b.id === activeBranchId) || branches[0];
  const isCleanEmptyWorkspace =
    !demoMode &&
    childrenList.length === 0 &&
    leads.length === 0 &&
    invoices.length === 0 &&
    reports.length === 0;
  const setupProgressPct = getOnboardingProgressPercent(onboardingSetup);
  const completedCoreCount = getCompletedCoreStepsCount(onboardingSetup);
  const nextSetupStep = getHighestUnlockedStep(onboardingSetup.completedSteps);
  const enabledSetupPrograms = onboardingSetup.programs.filter((p) => p.enabled);
  const totalSetupClassrooms = enabledSetupPrograms.reduce(
    (sum, p) => sum + p.classrooms.length,
    0
  );

  // Role-aware & branch-aware scoping (Guru strictly scoped to assignedClasses)
  const scopedChildren = childrenList.filter((c) => {
    const branchMatch = isAllBranches || c.branchId === activeBranchId;
    if (!branchMatch) return false;
    if (demoRole === 'guru') {
      return assignedClasses.length > 0 && assignedClasses.includes(c.program);
    }
    return true;
  });

  const scopedChildIds = new Set(scopedChildren.map((c) => c.id));
  const scopedReports = reports.filter((r) => {
    const branchMatch = isAllBranches || r.branchId === activeBranchId;
    if (!branchMatch) return false;
    if (demoRole === 'guru') {
      return scopedChildIds.has(r.childId);
    }
    return true;
  });

  const scopedInvoices = invoices.filter(
    (inv) => isAllBranches || inv.branchId === activeBranchId
  );

  const scopedLeads = leads.filter(
    (lead) => isAllBranches || lead.branchId === activeBranchId
  );

  const scopedLeaves = leaveRequests.filter(
    (lv) =>
      lv.status === 'Menunggu' &&
      (isAllBranches || lv.branchId === activeBranchId)
  );

  const activeChildrenCount = scopedChildren.filter(
    (c) => c.status === 'Aktif'
  ).length;
  const presentToday = scopedChildren.filter(
    (c) => c.attendanceToday === 'Hadir'
  ).length;
  const izinToday = scopedChildren.filter(
    (c) => c.attendanceToday === 'Izin'
  ).length;
  const sakitToday = scopedChildren.filter(
    (c) => c.attendanceToday === 'Sakit'
  ).length;

  const waitingReviewReports = scopedReports.filter(
    (r) => r.status === 'menunggu_review'
  );
  const revisionReports = scopedReports.filter((r) => r.status === 'revisi');
  const publishedReports = scopedReports.filter((r) => r.status === 'published');

  const unpaidInvoices = scopedInvoices.filter(
    (inv) => inv.status === 'menunggu' || inv.status === 'gagal'
  );
  const unpaidTotal = unpaidInvoices.reduce((acc, inv) => acc + inv.amount, 0);
  const paidTotal = scopedInvoices
    .filter((inv) => inv.status === 'lunas')
    .reduce((acc, inv) => acc + inv.amount, 0);

  const newLeads = scopedLeads.filter((l) => l.stage === 'lead_baru');

  // Weekly attendance bars: ONLY use WEEKLY_ATTENDANCE_DATA when Mode Demo is explicitly active!
  const weeklySeries = demoMode
    ? isAllBranches
      ? ['Sen', 'Sel', 'Rab', 'Kam', 'Jum'].map((day, idx) => {
          const hadir = branches.reduce(
            (sum, b) => sum + (WEEKLY_ATTENDANCE_DATA[b.id]?.[idx]?.hadir || 0),
            0
          );
          const total = branches.reduce(
            (sum, b) => sum + (WEEKLY_ATTENDANCE_DATA[b.id]?.[idx]?.total || 0),
            0
          );
          return { day, hadir, total };
        })
      : (
          (activeBranch && WEEKLY_ATTENDANCE_DATA[activeBranch.id]) ||
          WEEKLY_ATTENDANCE_DATA['cabang-malang']
        ).map((row, idx) =>
          idx === 4
            ? { ...row, hadir: presentToday, total: Math.max(activeChildrenCount, 1) }
            : row
        )
    : ['Sen', 'Sel', 'Rab', 'Kam', 'Jum'].map((day, idx) =>
        idx === 4
          ? { day, hadir: presentToday, total: activeChildrenCount }
          : { day, hadir: 0, total: 0 }
      );

  const maxWeeklyTotal = Math.max(...weeklySeries.map((w) => w.total), 1);

  const timeGreeting = useHydrationSafeGreeting();

  const greetingName =
    actorName ||
    (demoRole === 'owner'
      ? 'Ibu Nadia'
      : demoRole === 'kepala_sekolah'
      ? 'Ibu Rini'
      : demoRole === 'guru'
      ? 'Ibu Sari'
      : 'Bapak Dimas');

  const assignedClassLabel =
    assignedClasses.length > 0 ? assignedClasses.join(', ') : 'kelas ampu';

  const summaryLine =
    demoRole === 'staf_keuangan'
      ? `Ada ${unpaidInvoices.length} tagihan SPP belum lunas senilai ${formatRupiah(unpaidTotal)} yang perlu ditindaklanjuti minggu ini.`
      : demoRole === 'guru'
      ? `${presentToday} dari ${activeChildrenCount} anak kelas ${assignedClassLabel} hadir hari ini, dengan ${revisionReports.length} laporan perlu revisi.`
      : `${presentToday} dari ${activeChildrenCount} anak hadir hari ini, ${waitingReviewReports.length} laporan menunggu review, dan ${newLeads.length} lead baru masuk ke pipeline.`;

  const attentionQueue = [
    ...(demoRole !== 'staf_keuangan'
      ? [
          {
            id: 'att-review',
            title: `${waitingReviewReports.length} Laporan menunggu review`,
            detail:
              waitingReviewReports.length > 0
                ? 'Periksa syarat apparatus & foto sebelum terbit ke orang tua.'
                : 'Semua antrean review hari ini sudah tuntas.',
            badge:
              waitingReviewReports.length > 0
                ? `${waitingReviewReports.length} antrean`
                : 'Selesai',
            tone: (waitingReviewReports.length > 0 ? 'amber' : 'teal') as
              | 'amber'
              | 'teal',
            icon: ClipboardCheck,
            action: () => onNavigate('daily-reports'),
          },
        ]
      : []),
    ...(demoRole !== 'guru'
      ? [
          {
            id: 'att-spp',
            title: `${unpaidInvoices.length} Tagihan SPP belum lunas`,
            detail: `Total ${formatRupiah(unpaidTotal)} menunggu pelunasan atau konfirmasi staf.`,
            badge: `${unpaidInvoices.length} tagihan`,
            tone: (unpaidInvoices.length > 0 ? 'red' : 'teal') as 'red' | 'teal',
            icon: Wallet,
            action: () => onNavigate('keuangan'),
          },
        ]
      : []),
    ...(demoRole === 'owner' || demoRole === 'kepala_sekolah'
      ? [
          {
            id: 'att-lead',
            title: `${newLeads.length} Lead admission baru`,
            detail:
              newLeads.length > 0
                ? `Terbaru: ${newLeads[0].childName} (${newLeads[0].source}).`
                : 'Belum ada lead baru hari ini.',
            badge: `${newLeads.length} lead`,
            tone: 'blue' as const,
            icon: UserPlus,
            action: () => onNavigate('admission'),
          },
        ]
      : []),
    ...(demoRole === 'guru'
      ? [
          {
            id: 'att-revisi',
            title: `${revisionReports.length} Laporan perlu revisi`,
            detail:
              revisionReports.length > 0
                ? 'Kepala sekolah meninggalkan catatan perbaikan pada laporan harian.'
                : 'Tidak ada catatan revisi terbuka.',
            badge: `${revisionReports.length} revisi`,
            tone: (revisionReports.length > 0 ? 'red' : 'teal') as 'red' | 'teal',
            icon: FileText,
            action: () => onNavigate('daily-reports'),
          },
        ]
      : []),
    ...(demoRole === 'kepala_sekolah' || demoRole === 'owner'
      ? [
          {
            id: 'att-cuti',
            title: `${scopedLeaves.length} Pengajuan cuti staf`,
            detail: 'Menunggu persetujuan jadwal pengganti kelas.',
            badge: `${scopedLeaves.length} menunggu`,
            tone: 'neutral' as const,
            icon: CalendarClock,
            action: () => onNavigate('sdm'),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Row 1: Focal Hero Greeting Card + Actionable "Perlu Perhatian" Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Dominant Focal Anchor: Deep Blue Greeting Card */}
        <section className="relative flex flex-col justify-between overflow-hidden rounded-[20px] bg-[#173FAD] p-6 text-white shadow-[0_14px_34px_rgba(23,63,173,0.18)] sm:p-8 lg:col-span-8">
          {/* Subtle Sage & Teal Montessori geometric circles on right */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-[#BCE9D7]/18"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 right-20 h-44 w-44 rounded-full bg-[#008F83]/32"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-14 top-1/2 hidden h-16 w-16 -translate-y-1/2 rounded-full border-2 border-[#BCE9D7]/30 sm:block"
          />

          <div className="relative z-10">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#BCE9D7]">
              <span>{formatIndonesianDate('2026-11-27')}</span>
              <span aria-hidden="true">·</span>
              <span>
                {branches.length === 0
                  ? 'Mode Operasional · Belum ada cabang terdaftar'
                  : isAllBranches
                  ? `Konsolidasi ${branches.length} Cabang (${branches.map((b) => b.city).join(', ')})`
                  : activeBranch?.name || 'Belum ada cabang terdaftar'}
              </span>
            </div>

            <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {timeGreeting}, {greetingName}
            </h2>

            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#E4ECFD] sm:text-[15px]">
              {!demoMode && onboardingSetup.status !== 'completed'
                ? `Ruang kerja operasional Anda dimulai bersih tanpa data contoh. Progres Penyiapan Awal saat ini ${setupProgressPct}% (${completedCoreCount} dari 5 langkah utama tersimpan).`
                : isCleanEmptyWorkspace
                ? 'Penyiapan awal ruang kerja sudah selesai 100%. Mulai jalankan 3 alur pertama di bawah: tambah anak, buat laporan harian, dan buat tagihan SPP.'
                : summaryLine}
            </p>
          </div>

          <div className="relative z-10 mt-7 flex flex-wrap items-center gap-3">
            {demoRole === 'staf_keuangan' ? (
              <button
                type="button"
                onClick={() => onNavigate('keuangan')}
                className="btn-press inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#008F83] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#00776D]"
              >
                Kelola Tagihan SPP
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onCreateDailyReport}
                className="btn-press inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#008F83] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#00776D]"
              >
                Buat Laporan Harian
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('balita-connect')}
              className="btn-press inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/18"
            >
              Pratinjau Balita Connect
            </button>
          </div>
        </section>

        {/* Perlu Perhatian Queue */}
        <section className="flex flex-col justify-between rounded-[20px] border border-[#E6EAF2] bg-white p-5 sm:p-6 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#16233F]">
                Perlu Perhatian
              </h3>
              <span className="text-xs font-medium text-[#5A6B8A]">
                Antrean hari ini
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {attentionQueue.slice(0, 3).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.action}
                    className="btn-press group flex w-full items-start gap-3 rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-3.5 text-left transition-colors hover:border-[#173FAD]/35 hover:bg-white"
                  >
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#173FAD] border border-[#E6EAF2]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-[#16233F] group-hover:text-[#173FAD]">
                          {item.title}
                        </p>
                        <StatusChip label={item.badge} tone={item.tone} />
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5A6B8A]">
                        {item.detail}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Operational Mode Onboarding Progress Card (shown until setup is 100% completed) */}
      {!demoMode && onboardingSetup.status !== 'completed' && (
        <section
          aria-label="Progres Penyiapan Awal ruang kerja"
          className="rounded-[20px] border border-[#CBD5E1] bg-white p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#5A6B8A]">
                <span className="font-semibold text-[#173FAD]">
                  Penyiapan Awal Ruang Kerja
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {completedCoreCount} dari 5 langkah utama selesai ({setupProgressPct}%)
                </span>
              </div>
              <h3 className="mt-1.5 font-display text-lg font-bold text-[#16233F]">
                Lengkapi Penyiapan Awal sebelum mulai operasional
              </h3>
              <p className="mt-1 max-w-2xl text-sm text-[#5A6B8A]">
                Setiap langkah diselesaikan berurutan dan tersimpan otomatis ke Cloud Firestore tanpa data contoh. Anda dapat menyimpan sebagian lalu melanjutkan kapan saja.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {canManageOnboarding && (
                <button
                  type="button"
                  onClick={() => onOpenOnboardingWizard(nextSetupStep)}
                  className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-5 text-sm font-semibold text-white hover:bg-[#102C7A]"
                >
                  <span>
                    {completedCoreCount === 0
                      ? 'Mulai Penyiapan Awal'
                      : nextSetupStep === 6
                      ? 'Selesaikan Penyiapan (Langkah 6)'
                      : `Lanjutkan Penyiapan (Langkah ${nextSetupStep})`}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
              {onToggleDemoMode && (
                <button
                  type="button"
                  onClick={() => onToggleDemoMode(true)}
                  className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D97706] bg-[#FFF9E6] px-4 text-xs font-semibold text-[#92400E] hover:bg-[#FEF3C7]"
                >
                  <FlaskConical className="h-4 w-4" />
                  Lihat Mode Demo
                </button>
              )}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#16233F]">
              <span>Status Penyiapan</span>
              <span className="tabular-nums text-[#008F83]">{setupProgressPct}%</span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#E6EAF2]">
              <div
                style={{ width: `${Math.max(setupProgressPct, 3)}%` }}
                className="h-full rounded-full bg-[#008F83] transition-all duration-300"
              />
            </div>
          </div>

          {/* Sequential 5-Step Status Strip */}
          <ol className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {ONBOARDING_STEPS.slice(0, 5).map((stepMeta) => {
              const done = onboardingSetup.completedSteps.includes(stepMeta.step);
              const isNext = !done && stepMeta.step === nextSetupStep;
              const locked = !done && stepMeta.step > nextSetupStep;

              return (
                <li
                  key={stepMeta.step}
                  className={
                    done
                      ? 'flex flex-col justify-between rounded-xl border border-[#BCE9D7] bg-[#F2FBF7]/80 p-3.5'
                      : isNext
                      ? 'flex flex-col justify-between rounded-xl border border-[#173FAD] bg-[#EEF3FF]/60 p-3.5'
                      : 'flex flex-col justify-between rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/45 p-3.5'
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold tabular-nums text-[#5A6B8A]">
                      Langkah {stepMeta.step}
                    </span>
                    {done ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#008F83]">
                        <Check className="h-3.5 w-3.5" />
                        Selesai
                      </span>
                    ) : locked ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8A98B2]">
                        <Lock className="h-3 w-3" />
                        Terkunci
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-[#173FAD]">
                        Berikutnya
                      </span>
                    )}
                  </div>
                  <p className="mt-2 font-display text-xs font-bold text-[#16233F]">
                    {stepMeta.shortTitle}
                  </p>
                </li>
              );
            })}
          </ol>

          {!canManageOnboarding && (
            <p className="mt-4 text-xs text-[#5A6B8A]">
              Penyiapan awal hanya dapat diubah oleh Super Admin, Owner, Branch Manager, atau Kepala Sekolah.
            </p>
          )}
        </section>
      )}

      {/* Operational Mode 100% Completed Card + Short Guide to First 3 Operational Flows */}
      {!demoMode && onboardingSetup.status === 'completed' && (
        <section
          aria-label="Status penyiapan 100 persen dan panduan 3 alur pertama"
          className="rounded-[20px] border border-[#BCE9D7] bg-white p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#0E4D45]">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#008F83]">
                  <CheckCircle2 className="h-4 w-4" />
                  Status Penyiapan 100%
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {onboardingSetup.orgBranch.branchName || activeBranch?.name || 'Cabang Aktif'}
                </span>
                {onboardingSetup.academicPeriod.academicYear && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      TA {onboardingSetup.academicPeriod.academicYear}
                    </span>
                  </>
                )}
                {enabledSetupPrograms.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {enabledSetupPrograms.length} program, {totalSetupClassrooms} kelas
                    </span>
                  </>
                )}
              </div>
              <h3 className="mt-1.5 font-display text-lg font-bold text-[#16233F]">
                Ruang kerja siap dipakai: panduan singkat 3 alur pertama
              </h3>
              <p className="mt-1 text-sm text-[#5A6B8A]">
                Struktur sekolah, pengguna awal, dan biaya resmi sudah tersimpan. Jalankan 3 alur operasional utama di bawah ini:
              </p>
            </div>

            {canManageOnboarding && (
              <button
                type="button"
                onClick={() => onOpenOnboardingWizard(6)}
                className="btn-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[#D4DCEB] bg-white px-4 text-xs font-semibold text-[#16233F] hover:border-[#173FAD] hover:text-[#173FAD]"
              >
                Tinjau Penyiapan
              </button>
            )}
          </div>

          {officialFeesKbStatus === 'menunggu_persetujuan' && (
            <div className="mt-4 flex flex-col gap-2.5 rounded-xl border border-[#F5D08A] bg-[#FFF9E6] px-4 py-3 text-xs text-[#92400E] sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2">
                <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                <span>
                  Dokumen <strong>Biaya Resmi & SPP</strong> dari Langkah 5 masih berstatus <strong>Menunggu Persetujuan</strong> di Bank Pengetahuan Ailsa. Setujui agar Ailsa dapat menjawab pertanyaan tarif orang tua.
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('ailsa')}
                className="btn-press inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg bg-[#B45309] px-3.5 font-semibold text-white hover:bg-[#92400E]"
              >
                Buka Bank Pengetahuan Ailsa
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* 3 First Operational Flows */}
          <div className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-3">
            <button
              type="button"
              onClick={() => onNavigate('anak')}
              className="btn-press group flex flex-col justify-between rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-4 text-left transition-colors hover:border-[#173FAD] hover:bg-white"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6EAF2] bg-white text-[#173FAD]">
                    <Baby className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-[#5A6B8A]">
                    {childrenList.length} anak
                  </span>
                </div>
                <p className="mt-3 font-display text-sm font-bold text-[#16233F] group-hover:text-[#173FAD]">
                  1. Tambah Anak
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#5A6B8A]">
                  Daftarkan biodata anak, pilih program dan kelas, catat alergi, serta data wali.
                </p>
              </div>
              <span className="mt-3.5 inline-flex items-center gap-1 text-xs font-semibold text-[#173FAD]">
                Tambah anak pertama <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={onCreateDailyReport}
              className="btn-press group flex flex-col justify-between rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-4 text-left transition-colors hover:border-[#008F83] hover:bg-white"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6EAF2] bg-white text-[#008F83]">
                    <ClipboardCheck className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-[#5A6B8A]">
                    {reports.length} laporan
                  </span>
                </div>
                <p className="mt-3 font-display text-sm font-bold text-[#16233F] group-hover:text-[#008F83]">
                  2. Buat Laporan Harian
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#5A6B8A]">
                  Isi aktivitas Montessori berbintang beserta apparatus dan unggah foto sebelum diterbitkan.
                </p>
              </div>
              <span className="mt-3.5 inline-flex items-center gap-1 text-xs font-semibold text-[#008F83]">
                Buat laporan harian <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('keuangan')}
              className="btn-press group flex flex-col justify-between rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-4 text-left transition-colors hover:border-[#173FAD] hover:bg-white"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6EAF2] bg-white text-[#173FAD]">
                    <Wallet className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-[#5A6B8A]">
                    {invoices.length} tagihan
                  </span>
                </div>
                <p className="mt-3 font-display text-sm font-bold text-[#16233F] group-hover:text-[#173FAD]">
                  3. Buat Tagihan SPP
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#5A6B8A]">
                  Terbitkan SPP massal per kelas menggunakan tarif resmi yang sudah disimpan di Langkah 5.
                </p>
              </div>
              <span className="mt-3.5 inline-flex items-center gap-1 text-xs font-semibold text-[#173FAD]">
                Buka Keuangan & SPP <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>
          </div>
        </section>
      )}

      {/* Row 2: Varied-Size Metric Cards Following Importance (NOT 4 identical boxes) */}
      <section aria-label="Ringkasan operasional" className="grid grid-cols-1 gap-5 md:grid-cols-12">
        {/* Primary Highlight Metric (5 cols, soft Sage accent surface) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.36, ease: 'easeOut' }}
          className="rounded-[20px] border border-[#BCE9D7] bg-[#F2FBF7] p-6 md:col-span-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#0E4D45]">
                Kehadiran Anak Hari Ini
              </p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-display text-4xl font-extrabold tabular-nums text-[#16233F]">
                  {presentToday}
                </span>
                <span className="text-sm font-semibold text-[#5A6B8A] tabular-nums">
                  dari {activeChildrenCount} anak aktif
                </span>
              </div>
            </div>
            <StatusChip
              label={`${Math.round((presentToday / Math.max(activeChildrenCount, 1)) * 100)}% Hadir`}
              tone="teal"
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-[#BCE9D7] pt-4 text-xs font-medium text-[#16233F]">
            <span>
              Hadir: <strong className="tabular-nums">{presentToday}</strong>
            </span>
            <span aria-hidden="true" className="text-[#8CA8A0]">·</span>
            <span>
              Izin: <strong className="tabular-nums">{izinToday}</strong>
            </span>
            <span aria-hidden="true" className="text-[#8CA8A0]">·</span>
            <span>
              Sakit: <strong className="tabular-nums">{sakitToday}</strong>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('anak')}
              className="ml-auto font-semibold text-[#173FAD] hover:underline"
            >
              Lihat daftar anak
            </button>
          </div>
        </motion.div>

        {/* Secondary Metric 1: Daily Reports Progress (4 cols) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.36, delay: 0.06, ease: 'easeOut' }}
          className="flex flex-col justify-between rounded-[20px] border border-[#E6EAF2] bg-white p-6 md:col-span-4"
        >
          <div>
            <p className="text-sm font-semibold text-[#5A6B8A]">
              Laporan Harian Hari Ini
            </p>
            <div className="mt-2 flex items-baseline gap-2.5">
              <span className="font-display text-3xl font-extrabold tabular-nums text-[#16233F]">
                {publishedReports.length}
              </span>
              <span className="text-sm text-[#5A6B8A]">
                terbit di Balita Connect
              </span>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#E6EAF2] pt-4">
            <StatusChip
              label={`${waitingReviewReports.length} Menunggu Review`}
              tone="amber"
            />
            <StatusChip
              label={`${revisionReports.length} Revisi`}
              tone="red"
            />
          </div>
        </motion.div>

        {/* Secondary Metric 2: SPP Billing Summary (3 cols) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.36, delay: 0.12, ease: 'easeOut' }}
          className="flex flex-col justify-between rounded-[20px] border border-[#E6EAF2] bg-white p-6 md:col-span-3"
        >
          <div>
            <p className="text-sm font-semibold text-[#5A6B8A]">
              SPP Terkumpul (Nov)
            </p>
            <p className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#16233F]">
              {formatRupiah(paidTotal)}
            </p>
          </div>
          <div className="mt-4 border-t border-[#E6EAF2] pt-3 text-xs text-[#5A6B8A]">
            Belum lunas:{' '}
            <span className="font-semibold tabular-nums text-[#B3261E]">
              {formatRupiah(unpaidTotal)}
            </span>
          </div>
        </motion.div>
      </section>

      {/* Multi-Branch Consolidation Strip (Super Admin / Owner) */}
      {canViewAllBranches(demoRole) && (
        <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-[#16233F]">
                Konsolidasi Jaringan Cabang
              </h3>
              <p className="text-xs text-[#5A6B8A]">
                Perbandingan jumlah anak aktif dan pelunasan SPP per cabang ({demoMode ? 'Data Contoh' : 'Data Operasional'}).
              </p>
            </div>
            <StatusChip label={`Lintas Cabang · ${branches.length} Cabang`} tone="blue" />
          </div>

          {branches.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-[#CBD5E1] bg-[#FFF9F0]/55 p-6 text-center text-xs text-[#5A6B8A]">
              Belum ada cabang terdaftar. Tambahkan cabang pertama di menu{' '}
              <button
                type="button"
                onClick={() => onNavigate('cabang')}
                className="font-semibold text-[#173FAD] hover:underline"
              >
                Cabang
              </button>
              .
            </div>
          ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {branches.map((branch) => {
              const bKids = childrenList.filter((c) => c.branchId === branch.id);
              const bPaid = invoices
                .filter((i) => i.branchId === branch.id && i.status === 'lunas')
                .reduce((s, i) => s + i.amount, 0);
              const bUnpaid = invoices.filter(
                (i) => i.branchId === branch.id && i.status !== 'lunas'
              ).length;
              return (
                <div
                  key={branch.id}
                  className="rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/55 p-4"
                >
                  <p className="font-display text-sm font-bold text-[#16233F]">
                    {branch.shortName}
                  </p>
                  <p className="mt-0.5 text-xs text-[#5A6B8A]">
                    {branch.principalName}
                  </p>
                  <div className="mt-3 flex items-baseline justify-between border-t border-[#E6EAF2] pt-3 text-xs">
                    <span className="text-[#5A6B8A]">
                      Anak aktif:{' '}
                      <strong className="tabular-nums text-[#16233F]">
                        {bKids.length}
                      </strong>
                    </span>
                    <span className="font-semibold tabular-nums text-[#008F83]">
                      {formatRupiah(bPaid)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#5A6B8A]">
                    {bUnpaid} tagihan belum lunas
                  </p>
                </div>
              );
            })}
          </div>
          )}
        </section>
      )}

      {/* Row 3: Attendance Question Bar Chart + Today's Class Schedule & Recent Leads */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Weekly Attendance Bar Chart */}
        <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-bold text-[#16233F]">
                Berapa anak yang hadir minggu ini?
              </h3>
              <p className="mt-0.5 text-xs text-[#5A6B8A]">
                Rekap kehadiran Senin sampai Jumat (
                {isAllBranches
                  ? 'Semua Cabang'
                  : activeBranch?.shortName || 'Belum ada cabang'}
                )
              </p>
            </div>
            <span className="text-xs font-semibold tabular-nums text-[#008F83]">
              Kapasitas aktif: {activeChildrenCount} anak
            </span>
          </div>

          <div className="mt-8 grid grid-cols-5 items-end gap-3 sm:gap-5">
            {weeklySeries.map((bar) => {
              const pct =
                bar.total > 0 ? Math.round((bar.hadir / bar.total) * 100) : 0;
              const heightPx =
                bar.hadir === 0
                  ? 6
                  : Math.max(24, Math.round((bar.hadir / maxWeeklyTotal) * 168));
              return (
                <div key={bar.day} className="flex flex-col items-center gap-2">
                  <span className="text-xs font-bold tabular-nums text-[#16233F]">
                    {bar.hadir}/{bar.total}
                  </span>
                  <div className="flex h-[180px] w-full max-w-[68px] items-end rounded-xl bg-[#FFF9F0] p-1.5">
                    <div
                      style={{ height: `${heightPx}px` }}
                      className={
                        bar.hadir === 0
                          ? 'w-full rounded-lg bg-[#D9E2EC] transition-all duration-300'
                          : 'w-full rounded-lg bg-[#008F83] transition-all duration-300'
                      }
                      title={`${bar.day}: ${bar.hadir} dari ${bar.total} anak (${pct}%)`}
                    />
                  </div>
                  <span className="text-xs font-semibold text-[#5A6B8A]">
                    {bar.day}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Quick Attendance Preview of Scoped Children */}
          <div className="mt-6 border-t border-[#E6EAF2] pt-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#5A6B8A]">
                Anak di cabang aktif hari ini
              </p>
              <button
                type="button"
                onClick={() => onNavigate('anak')}
                className="text-xs font-semibold text-[#173FAD] hover:underline"
              >
                Kelola profil anak
              </button>
            </div>
            {scopedChildren.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-[#E6EAF2] bg-[#FFF9F0]/50 px-3.5 py-3 text-xs text-[#5A6B8A]">
                Belum ada anak terdaftar. Daftarkan anak pertama di menu Anak untuk mulai mencatat absensi harian.
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {scopedChildren.slice(0, 6).map((child) => (
                  <button
                    key={child.id}
                    type="button"
                    onClick={() => onOpenChild(child.id)}
                    className="btn-press flex items-center gap-2 rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/60 px-2.5 py-1.5 text-left hover:border-[#173FAD]/40 hover:bg-white"
                  >
                    <ChildAvatar name={child.fullName} seed={child.id} size="sm" />
                    <div>
                      <p className="text-xs font-semibold text-[#16233F]">
                        {child.nickname}
                      </p>
                      <p className="text-[11px] text-[#5A6B8A]">{child.program}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right Column: Today's Class Activities & Latest Leads */}
        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#16233F]">
                Jadwal Kegiatan Kelas Hari Ini
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('akademik')}
                className="text-xs font-semibold text-[#173FAD] hover:underline"
              >
                Lihat alur penuh
              </button>
            </div>

            <ol className="mt-4 space-y-3">
              {DAILY_FLOW_SCHEDULE.slice(1, 5).map((slot) => (
                <li
                  key={slot.time}
                  className="flex items-start gap-3 border-b border-[#E6EAF2] pb-3 last:border-b-0 last:pb-0"
                >
                  <span className="w-24 shrink-0 pt-0.5 text-xs font-semibold tabular-nums text-[#173FAD]">
                    {slot.time}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#16233F]">
                      {slot.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#5A6B8A]">{slot.note}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {hasPermission(demoRole, PERMISSIONS.ADMISSION_MANAGE) && (
            <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#16233F]">
                  Lead Admission Terbaru
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('admission')}
                  className="text-xs font-semibold text-[#173FAD] hover:underline"
                >
                  Buka pipeline
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {scopedLeads.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#E6EAF2] bg-[#FFF9F0]/50 px-3.5 py-4 text-center text-xs text-[#5A6B8A]">
                    Belum ada lead admission tercatat.
                  </p>
                ) : (
                  scopedLeads.slice(0, 3).map((lead) => (
                    <div
                      key={lead.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/50 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#16233F]">
                          {lead.childName}{' '}
                          <span className="font-normal text-[#5A6B8A]">
                            ({lead.ageLabel})
                          </span>
                        </p>
                        <p className="truncate text-xs text-[#5A6B8A]">
                          {lead.parentName} · {lead.source}
                        </p>
                      </div>
                      <StatusChip
                        label={
                          lead.stage === 'lead_baru'
                            ? 'Lead Baru'
                            : lead.stage === 'trial_terjadwal'
                            ? 'Trial'
                            : lead.stage === 'terdaftar'
                            ? 'Terdaftar'
                            : 'Tindak Lanjut'
                        }
                        tone={lead.stage === 'terdaftar' ? 'teal' : 'blue'}
                      />
                    </div>
                  ))
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
