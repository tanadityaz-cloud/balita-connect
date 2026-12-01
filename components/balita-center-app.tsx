'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'motion/react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  CheckCircle2,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { ErrorBoundary } from '@/components/error-boundary';
import { LoginScreen } from '@/components/login-screen';
import type { VerifiedOnlineSettlement } from '@/components/online-payment-modal';
import type { SaveReportResult } from '@/components/modules/daily-reports-view';
import type { CashBookDraftInput } from '@/components/modules/finance-view';
import type { SaveLlmConfigInput } from '@/components/modules/settings-view';
import { auth, testConnection } from '@/lib/firebase';
import {
  isChildAllowedForRole,
  normalizeAccountEmail,
  resolveOperationalAccountAccess,
  scopeChildrenForRole,
  type OperationalAccessResolution,
} from '@/lib/account-access';
import {
  canManageBranchFeatureToggles,
  canManageBranchStampConfig,
  resolveBranchFeatureToggles,
  resolveBranchStampConfig,
  resolveManualPaymentInstruction,
} from '@/lib/branch-features';
import {
  canAccessSection,
  canViewAllBranches,
  getAllowedSections,
  getPermissionSpec,
  hasPermission,
  isSuperAdminEmail,
  PERMISSIONS,
  ROLE_SPECS,
  type PermissionKey,
} from '@/lib/rbac';
import {
  approveKnowledgeInDb,
  clearWorkspaceOperationalData,
  convertLeadToChildInDb,
  createBulkInvoicesInDb,
  deleteEventInDb,
  ensureWorkspaceInitialized,
  getUserRoleAssignmentInDb,
  saveAnecdotalNoteInDb,
  saveAuditLogInDb,
  saveCashBookEntryInDb,
  saveChildInDb,
  saveEventInDb,
  saveKnowledgeEntryInDb,
  saveLeadInDb,
  saveModuleDataInDb,
  saveParentMessageInDb,
  saveReportInDb,
  setKnowledgePendingInDb,
  settleInvoiceAndCashBookInDb,
  subscribeModuleData,
  subscribeUserRoleAssignment,
  subscribeWorkspace,
  updateChildAttendanceInDb,
  updateEventRsvpInDb,
  updateLeadStageInDb,
  updateLeaveStatusInDb,
  updateWorkspaceSettingsInDb,
  upsertUserRoleAssignmentInDb,
  type ModuleDataKey,
} from '@/lib/firestore-store';
import { buildAuditDiffEntryServer } from '@/lib/server-rules';
import {
  buildOfficialFeesKnowledgeEntry,
  canAccessOnboardingStep,
  createEmptyOnboardingSetupState,
  getHighestUnlockedStep,
  normalizeOnboardingSetupState,
  OFFICIAL_FEES_KB_ID,
  slugifyBranchId,
  validateOnboardingStep1,
  validateOnboardingStep2,
  validateOnboardingStep3,
  validateOnboardingStep4,
  validateOnboardingStep5,
} from '@/lib/onboarding-setup';
import { LLM_PROVIDER_PRESETS } from '@/lib/llm-presets';
import type {
  AdmissionLead,
  AnecdotalNote,
  AuditLogEntry,
  Branch,
  BranchDocumentStampConfig,
  BranchExtraFeatureToggles,
  CashBookEntry,
  Child,
  ClassPointAward,
  DailyReport,
  DemoRole,
  DevelopmentalScreening,
  ExtraFeatureToggleKey,
  Invoice,
  KnowledgeEntry,
  LeadStage,
  LeaveRequest,
  NavSectionId,
  NotificationItem,
  OnboardingAcademicPeriodData,
  OnboardingInitialUsersData,
  OnboardingOfficialFeesData,
  OnboardingOrgBranchData,
  OnboardingProgramConfig,
  OnboardingSetupState,
  OnboardingStepNumber,
  ParentFeedback,
  ParentMessage,
  ProgramLevel,
  SchoolAnnouncement,
  SchoolEvent,
  SchoolLetter,
  SchoolLlmConfigPublic,
  SchoolRuleDoc,
  StaffMember,
  StudentReportCard,
  TalentObservation,
  TeacherReflection,
  TeachingMaterial,
} from '@/lib/types';

function ModuleLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[280px] flex-col items-center justify-center gap-3 rounded-2xl border border-[#E6EAF2] bg-white p-8 text-center"
    >
      <Loader2 className="h-6 w-6 animate-spin text-[#173FAD]" />
      <p className="text-sm font-medium text-[#16233F]">Memuat modul aktif...</p>
    </div>
  );
}

const OnboardingWizard = dynamic(
  () => import('@/components/onboarding-wizard').then((m) => m.OnboardingWizard),
  { ssr: false }
);
const DashboardView = dynamic(
  () => import('@/components/modules/dashboard-view').then((m) => m.DashboardView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const ChildrenView = dynamic(
  () => import('@/components/modules/children-view').then((m) => m.ChildrenView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const AdmissionView = dynamic(
  () => import('@/components/modules/admission-view').then((m) => m.AdmissionView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const DailyReportsView = dynamic(
  () => import('@/components/modules/daily-reports-view').then((m) => m.DailyReportsView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const AcademicView = dynamic(
  () => import('@/components/modules/academic-view').then((m) => m.AcademicView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const FinanceView = dynamic(
  () => import('@/components/modules/finance-view').then((m) => m.FinanceView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const HrView = dynamic(
  () => import('@/components/modules/hr-view').then((m) => m.HrView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const BalitaConnectView = dynamic(
  () => import('@/components/modules/balita-connect-view').then((m) => m.BalitaConnectView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const AilsaView = dynamic(
  () => import('@/components/modules/ailsa-view').then((m) => m.AilsaView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const SettingsView = dynamic(
  () => import('@/components/modules/settings-view').then((m) => m.SettingsView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const BahanAjarView = dynamic(
  () => import('@/components/modules/bahan-ajar-view').then((m) => m.BahanAjarView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const AnekdotalView = dynamic(
  () => import('@/components/modules/anekdotal-view').then((m) => m.AnekdotalView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const MinatBakatView = dynamic(
  () => import('@/components/modules/minat-bakat-view').then((m) => m.MinatBakatView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const SkriningView = dynamic(
  () => import('@/components/modules/skrining-view').then((m) => m.SkriningView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const RaporView = dynamic(
  () => import('@/components/modules/rapor-view').then((m) => m.RaporView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const AbsensiView = dynamic(
  () => import('@/components/modules/absensi-view').then((m) => m.AbsensiView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const KalenderView = dynamic(
  () => import('@/components/modules/kalender-view').then((m) => m.KalenderView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const EventView = dynamic(
  () => import('@/components/modules/event-view').then((m) => m.EventView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const KomunikasiView = dynamic(
  () => import('@/components/modules/komunikasi-view').then((m) => m.KomunikasiView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const SuratView = dynamic(
  () => import('@/components/modules/surat-view').then((m) => m.SuratView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const PeraturanView = dynamic(
  () => import('@/components/modules/peraturan-view').then((m) => m.PeraturanView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const MasukanView = dynamic(
  () => import('@/components/modules/masukan-view').then((m) => m.MasukanView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const RefleksiView = dynamic(
  () => import('@/components/modules/refleksi-view').then((m) => m.RefleksiView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const PapanPoinView = dynamic(
  () => import('@/components/modules/papan-poin-view').then((m) => m.PapanPoinView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const PortalGuruView = dynamic(
  () => import('@/components/modules/portal-guru-view').then((m) => m.PortalGuruView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const LaporanView = dynamic(
  () => import('@/components/modules/laporan-view').then((m) => m.LaporanView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const InvestorView = dynamic(
  () => import('@/components/modules/investor-view').then((m) => m.InvestorView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const CabangView = dynamic(
  () => import('@/components/modules/cabang-view').then((m) => m.CabangView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const PenggunaView = dynamic(
  () => import('@/components/modules/pengguna-view').then((m) => m.PenggunaView),
  { ssr: false, loading: ModuleLoadingFallback }
);
const AuditView = dynamic(
  () => import('@/components/modules/audit-view').then((m) => m.AuditView),
  { ssr: false, loading: ModuleLoadingFallback }
);

const PAGE_TITLES: Record<NavSectionId, string> = {
  dasbor: 'Dasbor Operasional',
  anak: 'Data Anak & Profil',
  admission: 'Admission & Pipeline',
  'daily-reports': 'Daily Reports',
  akademik: 'Akademik & Kurikulum Montessori',
  'bahan-ajar': 'Bahan Ajar · 5 Area Montessori',
  anekdotal: 'Catatan Anekdotal Anak',
  'minat-bakat': 'Observasi Minat & Bakat',
  skrining: 'Skrining Perkembangan 6 Aspek PAUD',
  rapor: 'Rapor Berkala & Persetujuan',
  absensi: 'Absensi Harian Anak & Staf',
  kalender: 'Kalender Terpadu Cabang',
  event: 'Manajemen Event & RSVP',
  keuangan: 'Keuangan, SPP & Buku Kas',
  sdm: 'SDM, Cuti & Payroll',
  'balita-connect': 'Balita Connect · Portal Orang Tua',
  komunikasi: 'Komunikasi Orang Tua & Pengumuman',
  surat: 'Surat Resmi Sekolah',
  peraturan: 'Peraturan Sekolah & Referensi Ailsa',
  masukan: 'Masukan Orang Tua & Tindak Lanjut',
  refleksi: 'Refleksi Guru Berkala',
  'papan-poin': 'Papan Poin & Apresiasi Kelas',
  'portal-guru': 'Portal Guru · Kelas & Tugas Hari Ini',
  laporan: 'Laporan Operasional per Cabang',
  investor: 'Dasbor Investor (Baca-Saja)',
  cabang: 'Organisasi Induk & Kelola Cabang',
  pengguna: 'Manajemen Pengguna & Peran Staf',
  audit: 'Jejak Audit (Audit Trail)',
  ailsa: 'Ailsa · Agen WhatsApp AI',
  pengaturan: 'Pengaturan & RBAC',
};

const PARENT_DEMO_CHILD_ID = 'anak-1'; // Alya Putri Maharani

function formatAuditNow(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `2026-11-27 ${hh}:${mm}`;
}

interface WorkspaceDataBundle {
  organizationName: string;
  childrenList: Child[];
  leads: AdmissionLead[];
  reports: DailyReport[];
  invoices: Invoice[];
  cashBook: CashBookEntry[];
  anecdotalNotes: AnecdotalNote[];
  leaveRequests: LeaveRequest[];
  parentMessages: ParentMessage[];
  events: SchoolEvent[];
  knowledgeBase: KnowledgeEntry[];
  notifications: NotificationItem[];
  branches: Branch[];
  staffList: StaffMember[];
  materials: TeachingMaterial[];
  screenings: DevelopmentalScreening[];
  announcements: SchoolAnnouncement[];
  talentObservations: TalentObservation[];
  reportCards: StudentReportCard[];
  letters: SchoolLetter[];
  schoolRules: SchoolRuleDoc[];
  feedbacks: ParentFeedback[];
  reflections: TeacherReflection[];
  pointAwards: ClassPointAward[];
  auditLogs: AuditLogEntry[];
  onboardingSetup: OnboardingSetupState;
  branchFeatureToggles: BranchExtraFeatureToggles[];
  branchStampConfigs: BranchDocumentStampConfig[];
}

function createEmptyWorkspaceData(): WorkspaceDataBundle {
  return {
    organizationName: 'Balita Center',
    childrenList: [],
    leads: [],
    reports: [],
    invoices: [],
    cashBook: [],
    anecdotalNotes: [],
    leaveRequests: [],
    parentMessages: [],
    events: [],
    knowledgeBase: [],
    notifications: [],
    branches: [],
    staffList: [],
    materials: [],
    screenings: [],
    announcements: [],
    talentObservations: [],
    reportCards: [],
    letters: [],
    schoolRules: [],
    feedbacks: [],
    reflections: [],
    pointAwards: [],
    auditLogs: [],
    onboardingSetup: createEmptyOnboardingSetupState(),
    branchFeatureToggles: [],
    branchStampConfigs: [],
  };
}

async function loadDemoSeedWorkspaceData(): Promise<WorkspaceDataBundle> {
  const { createDemoSeedWorkspaceBundle } = await import('@/lib/demo-seed-bundle');
  return createDemoSeedWorkspaceBundle();
}

interface BalitaCenterAppProps {
  initialDemoRole?: DemoRole | null;
  onExitDemoToLogin?: () => void;
}

function BalitaCenterWorkspace({
  initialDemoRole = null,
  onExitDemoToLogin,
}: BalitaCenterAppProps) {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const initialDemoBootstrappedRef = useRef(false);
  const [roleCheckReady, setRoleCheckReady] = useState(false);
  const [roleRecheckTick, setRoleRecheckTick] = useState(0);
  const [operationalAccess, setOperationalAccess] =
    useState<OperationalAccessResolution | null>(null);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [moduleDataInitialLoaded, setModuleDataInitialLoaded] = useState(false);
  const [onboardingWizardOpen, setOnboardingWizardOpen] = useState(false);
  const [onboardingDismissedThisSession, setOnboardingDismissedThisSession] =
    useState(false);
  const [onboardingRequestedStep, setOnboardingRequestedStep] = useState<
    OnboardingStepNumber | undefined
  >(undefined);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  // Strict Data Honesty: Mode Demo starts OFF by default; operational mode starts completely empty.
  const [demoMode, setDemoMode] = useState<boolean>(false);
  const [selectedLoginDemoRole, setSelectedLoginDemoRole] =
    useState<DemoRole>('kepala_sekolah');
  const [demoRole, setDemoRole] = useState<DemoRole>('super_admin');
  const [activeBranchId, setActiveBranchId] = useState<string>('all');
  const [activeSection, setActiveSection] = useState<NavSectionId>('dasbor');
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [openCreateReportTrigger, setOpenCreateReportTrigger] = useState(false);
  const [llmConfig, setLlmConfig] = useState<SchoolLlmConfigPublic>(() => ({
    provider: 'Gemini',
    baseUrl: LLM_PROVIDER_PRESETS.Gemini.defaultBaseUrl,
    model: LLM_PROVIDER_PRESETS.Gemini.defaultModel,
    apiKeyMasked: '',
    hasCustomKey: false,
  }));
  const [serverGeminiEnvAvailable, setServerGeminiEnvAvailable] = useState(false);

  // Real operational Cloud Firestore state (strictly empty on initial start)
  const [realData, setRealData] = useState<WorkspaceDataBundle>(() =>
    createEmptyWorkspaceData()
  );

  // Isolated in-memory Demo Sandbox state (ONLY populated when demoMode is explicitly ON)
  const [demoData, setDemoData] = useState<WorkspaceDataBundle | null>(null);

  const activeWorkspaceId =
    operationalAccess?.status === 'authorized'
      ? operationalAccess.workspaceId || authUser?.uid || ''
      : '';

  const activeData = useMemo<WorkspaceDataBundle>(
    () => (demoMode ? demoData ?? createEmptyWorkspaceData() : realData),
    [demoMode, demoData, realData]
  );

  const {
    organizationName,
    childrenList,
    leads,
    reports,
    invoices,
    cashBook,
    anecdotalNotes,
    leaveRequests,
    parentMessages,
    events,
    knowledgeBase,
    notifications,
    branches,
    staffList,
    materials,
    screenings,
    announcements,
    talentObservations,
    reportCards,
    letters,
    schoolRules,
    feedbacks,
    reflections,
    pointAwards,
    auditLogs,
    onboardingSetup,
    branchFeatureToggles,
    branchStampConfigs,
  } = activeData;

  const canManageOnboarding =
    demoRole === 'super_admin' ||
    demoRole === 'owner' ||
    demoRole === 'branch_manager' ||
    demoRole === 'kepala_sekolah';

  const officialFeesKbStatus = useMemo<
    'aktif' | 'menunggu_persetujuan' | 'belum_ada'
  >(() => {
    const kbId = onboardingSetup.officialFees.knowledgeEntryId || OFFICIAL_FEES_KB_ID;
    const entry = knowledgeBase.find((k) => k.id === kbId);
    if (!entry) return 'belum_ada';
    return entry.status;
  }, [knowledgeBase, onboardingSetup.officialFees.knowledgeEntryId]);

  const currentPersona = useMemo(() => {
    const base = ROLE_SPECS[demoRole];
    if (!demoMode && operationalAccess?.status === 'authorized') {
      return {
        ...base,
        userName:
          operationalAccess.displayName ||
          authUser?.displayName?.trim() ||
          base.userName,
      };
    }
    if (demoRole === 'super_admin' && isSuperAdminEmail(authUser?.email)) {
      return {
        ...base,
        userName: authUser?.displayName?.trim() || 'Super Admin',
      };
    }
    return base;
  }, [demoMode, demoRole, operationalAccess, authUser]);

  const effectiveAssignedClasses = useMemo<ProgramLevel[]>(() => {
    if (!demoMode) {
      return operationalAccess?.status === 'authorized'
        ? operationalAccess.assignedClasses
        : [];
    }
    if (demoRole === 'guru') {
      const demoGuru = staffList.find(
        (s) => s.rbacKey === 'guru' && s.assignedClasses.length > 0
      );
      return demoGuru?.assignedClasses || ['Toddler', 'Playgroup'];
    }
    return [];
  }, [demoMode, operationalAccess, demoRole, staffList]);

  // Toast feedback (success or RBAC error)
  const [toast, setToast] = useState<{
    message: string;
    tone: 'success' | 'error';
  } | null>(null);
  const showToast = (msg: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message: msg, tone });
    window.setTimeout(() => {
      setToast((current) => (current?.message === msg ? null : current));
    }, 4800);
  };

  // Run connection check once and subscribe to real Firebase Auth state
  useEffect(() => {
    void testConnection();
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setOperationalAccess(null);
        setRoleCheckReady(false);
        setWorkspaceReady(false);
        setModuleDataInitialLoaded(false);
        setOnboardingWizardOpen(false);
        setOnboardingDismissedThisSession(false);
        setRealData(createEmptyWorkspaceData());
      }
    });
    return () => unsubAuth();
  }, []);

  // Bootstrap Mode Demo when launched from lightweight BalitaCenterEntry LoginScreen
  useEffect(() => {
    if (!initialDemoRole || initialDemoBootstrappedRef.current) return;
    let cancelled = false;
    initialDemoBootstrappedRef.current = true;
    void (async () => {
      const seedBundle = await loadDemoSeedWorkspaceData();
      if (cancelled) return;
      setDemoData(seedBundle);
      setDemoMode(true);
      setSelectedLoginDemoRole(initialDemoRole);
      setSelectedChildId(null);
      setDemoRole(initialDemoRole);
      const spec = ROLE_SPECS[initialDemoRole];
      if (spec.isParentLocked) {
        setActiveBranchId(seedBundle.childrenList[0]?.branchId || 'cabang-malang');
        setActiveSection('balita-connect');
      } else {
        setActiveBranchId(
          spec.multiBranch ? 'all' : seedBundle.branches[0]?.id || 'cabang-malang'
        );
        setActiveSection(spec.defaultSection);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialDemoRole]);

  // Resolve real operational role from /userRoles/{email} after Google Sign-In (NEVER from login picker)
  useEffect(() => {
    if (!authReady || !authUser || demoMode) return;

    let cancelled = false;
    let unsubRole: (() => void) | null = null;

    const applyResolvedAccess = (resolved: OperationalAccessResolution) => {
      if (cancelled) return;
      setOperationalAccess(resolved);
      setRoleCheckReady(true);
      if (resolved.status === 'authorized' && resolved.role) {
        setDemoRole(resolved.role);
        setActiveBranchId(
          canViewAllBranches(resolved.role)
            ? 'all'
            : resolved.branchId || 'all'
        );
        setActiveSection((prev) =>
          canAccessSection(resolved.role!, prev)
            ? prev
            : ROLE_SPECS[resolved.role!].defaultSection
        );
      } else {
        setWorkspaceReady(false);
      }
    };

    const resolveInitial = async () => {
      setRoleCheckReady(false);
      try {
        const assignment = authUser.email
          ? await getUserRoleAssignmentInDb(authUser.email)
          : null;
        const resolved = resolveOperationalAccountAccess({
          email: authUser.email,
          uid: authUser.uid,
          displayName: authUser.displayName,
          roleAssignment: assignment,
        });
        applyResolvedAccess(resolved);

        if (authUser.email && !cancelled) {
          unsubRole = subscribeUserRoleAssignment(authUser.email, (nextAssignment) => {
            const nextResolved = resolveOperationalAccountAccess({
              email: authUser.email,
              uid: authUser.uid,
              displayName: authUser.displayName,
              roleAssignment: nextAssignment,
            });
            applyResolvedAccess(nextResolved);
          });
        }
      } catch {
        const fallback = resolveOperationalAccountAccess({
          email: authUser.email,
          uid: authUser.uid,
          displayName: authUser.displayName,
          roleAssignment: null,
        });
        applyResolvedAccess(fallback);
      }
    };

    void resolveInitial();

    return () => {
      cancelled = true;
      if (unsubRole) unsubRole();
    };
  }, [authReady, authUser, demoMode, roleRecheckTick]);

  // Initialize & attach live Firestore onSnapshot listeners ONLY for authorized operational accounts
  useEffect(() => {
    if (
      !authReady ||
      !authUser ||
      demoMode ||
      operationalAccess?.status !== 'authorized' ||
      !activeWorkspaceId
    ) {
      return;
    }

    let unsubWorkspace: (() => void) | null = null;
    let unsubModuleData: (() => void) | null = null;
    let cancelled = false;

    const init = async () => {
      try {
        if (isSuperAdminEmail(authUser.email)) {
          await ensureWorkspaceInitialized(authUser, activeWorkspaceId);
        }
        if (cancelled) return;

        unsubWorkspace = subscribeWorkspace(
          activeWorkspaceId,
          {
            onWorkspace: (ws) => {
              if (ws.ailsaProvider) {
                const preset = LLM_PROVIDER_PRESETS[ws.ailsaProvider];
                setLlmConfig((prev) => ({
                  provider: ws.ailsaProvider,
                  baseUrl: ws.llmBaseUrl || preset.defaultBaseUrl,
                  model: ws.llmModel || preset.defaultModel,
                  apiKeyMasked:
                    typeof ws.llmKeyMasked === 'string'
                      ? ws.llmKeyMasked
                      : prev.apiKeyMasked,
                  hasCustomKey:
                    typeof ws.llmHasCustomKey === 'boolean'
                      ? ws.llmHasCustomKey
                      : prev.hasCustomKey,
                  updatedAt: ws.updatedAt || prev.updatedAt,
                }));
              }
              if (ws.organizationName) {
                setRealData((prev) => ({
                  ...prev,
                  organizationName: ws.organizationName,
                }));
              }
            },
            onChildren: (items) =>
              setRealData((prev) => ({ ...prev, childrenList: items })),
            onLeads: (items) =>
              setRealData((prev) => ({ ...prev, leads: items })),
            onReports: (items) =>
              setRealData((prev) => ({ ...prev, reports: items })),
            onInvoices: (items) =>
              setRealData((prev) => ({ ...prev, invoices: items })),
            onCashBook: (items) =>
              setRealData((prev) => ({ ...prev, cashBook: items })),
            onAnecdotalNotes: (items) =>
              setRealData((prev) => ({ ...prev, anecdotalNotes: items })),
            onLeaveRequests: (items) =>
              setRealData((prev) => ({ ...prev, leaveRequests: items })),
            onParentMessages: (items) =>
              setRealData((prev) => ({ ...prev, parentMessages: items })),
            onEvents: (items) =>
              setRealData((prev) => ({ ...prev, events: items })),
            onKnowledgeBase: (items) =>
              setRealData((prev) => ({ ...prev, knowledgeBase: items })),
            onAuditLogs: (items) =>
              setRealData((prev) => {
                const byId = new Map<string, AuditLogEntry>();
                for (const item of items) byId.set(item.id, item);
                for (const existing of prev.auditLogs) {
                  if (!byId.has(existing.id)) byId.set(existing.id, existing);
                }
                const merged = Array.from(byId.values()).sort((a, b) =>
                  (b.isoTimestamp || b.id).localeCompare(a.isoTimestamp || a.id)
                );
                return { ...prev, auditLogs: merged.slice(0, 200) };
              }),
          },
          (err) => setFatalError(err)
        );

        unsubModuleData = subscribeModuleData(
          activeWorkspaceId,
          (key: ModuleDataKey, items: unknown[]) => {
            setRealData((prev) => {
              if (key === 'materials') return { ...prev, materials: items as TeachingMaterial[] };
              if (key === 'talents') return { ...prev, talentObservations: items as TalentObservation[] };
              if (key === 'screenings') return { ...prev, screenings: items as DevelopmentalScreening[] };
              if (key === 'reportCards') return { ...prev, reportCards: items as StudentReportCard[] };
              if (key === 'announcements') return { ...prev, announcements: items as SchoolAnnouncement[] };
              if (key === 'letters') return { ...prev, letters: items as SchoolLetter[] };
              if (key === 'rules') return { ...prev, schoolRules: items as SchoolRuleDoc[] };
              if (key === 'feedbacks') return { ...prev, feedbacks: items as ParentFeedback[] };
              if (key === 'reflections') return { ...prev, reflections: items as TeacherReflection[] };
              if (key === 'points') return { ...prev, pointAwards: items as ClassPointAward[] };
              if (key === 'branches') return { ...prev, branches: items as Branch[] };
              if (key === 'staffUsers') return { ...prev, staffList: items as StaffMember[] };
              if (key === 'branchFeatureToggles') {
                return {
                  ...prev,
                  branchFeatureToggles: items as BranchExtraFeatureToggles[],
                };
              }
              if (key === 'branchStampConfigs') {
                return {
                  ...prev,
                  branchStampConfigs: items as BranchDocumentStampConfig[],
                };
              }
              if (key === 'onboardingSetup') {
                return {
                  ...prev,
                  onboardingSetup: normalizeOnboardingSetupState(items[0]),
                };
              }
              if (key === 'auditLogs') {
                const legacy = items as AuditLogEntry[];
                const byId = new Map<string, AuditLogEntry>();
                for (const cur of prev.auditLogs) byId.set(cur.id, cur);
                for (const leg of legacy) {
                  if (!byId.has(leg.id)) byId.set(leg.id, leg);
                }
                const merged = Array.from(byId.values()).sort((a, b) =>
                  (b.isoTimestamp || b.id).localeCompare(a.isoTimestamp || a.id)
                );
                return { ...prev, auditLogs: merged.slice(0, 200) };
              }
              return prev;
            });
          },
          (err) => setFatalError(err),
          () => {
            if (!cancelled) {
              setModuleDataInitialLoaded(true);
            }
          }
        );

        setWorkspaceReady(true);
      } catch (err) {
        if (!cancelled) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    };

    void init();

    return () => {
      cancelled = true;
      if (unsubWorkspace) unsubWorkspace();
      if (unsubModuleData) unsubModuleData();
    };
  }, [authReady, authUser, demoMode, operationalAccess?.status, activeWorkspaceId]);

  // Derive automatic "Penyiapan Awal" opening when Operational Mode workspace is genuinely empty
  const isEmptyOperationalWorkspace =
    realData.branches.length === 0 &&
    realData.childrenList.length === 0 &&
    realData.leads.length === 0 &&
    realData.invoices.length === 0 &&
    realData.reports.length === 0;

  const autoShowOnboardingWizard =
    !demoMode &&
    workspaceReady &&
    moduleDataInitialLoaded &&
    canManageOnboarding &&
    !onboardingDismissedThisSession &&
    isEmptyOperationalWorkspace &&
    realData.onboardingSetup.status !== 'completed' &&
    !realData.onboardingSetup.pausedForLater;

  const effectiveOnboardingWizardOpen =
    !demoMode && (onboardingWizardOpen || autoShowOnboardingWizard);

  useEffect(() => {
    const wsKey = activeWorkspaceId || (demoMode ? 'demo-sandbox' : '');
    if (!wsKey) return;
    let active = true;
    const syncVault = async () => {
      try {
        const res = await fetch(
          `/api/ailsa/llm-config?workspaceId=${encodeURIComponent(wsKey)}`
        );
        if (!res.ok || !active) return;
        const data = await res.json();
        if (!active) return;
        setServerGeminiEnvAvailable(Boolean(data.serverGeminiEnvAvailable));
        if (data.config && data.config.hasCustomKey) {
          setLlmConfig(data.config);
        }
      } catch {
        // Ignore transient sync error on initial mount
      }
    };
    void syncVault();
    return () => {
      active = false;
    };
  }, [activeWorkspaceId, demoMode]);

  const activeBranchObj = useMemo(
    () => branches.find((b) => b.id === activeBranchId) || null,
    [branches, activeBranchId]
  );

  const activeBranchName =
    activeBranchObj?.name ||
    (branches.length === 1 ? branches[0].name : organizationName || 'Balita Center');

  const authUserEmailNormalized = normalizeAccountEmail(authUser?.email);

  // Strictly isolated data slice for Balita Connect (NEVER falls back to seed data when Mode Demo is OFF)
  const parentChild = useMemo<Child | null>(() => {
    if (childrenList.length === 0) return null;
    if (!demoMode && authUserEmailNormalized) {
      const matched = childrenList.find(
        (c) => normalizeAccountEmail(c.guardian.email) === authUserEmailNormalized
      );
      if (matched) return matched;
    }
    if (demoMode) {
      return (
        childrenList.find((c) => c.id === PARENT_DEMO_CHILD_ID) ||
        childrenList[0] ||
        null
      );
    }
    return null;
  }, [childrenList, demoMode, authUserEmailNormalized]);

  // Root-level child & child-linked scoping (enforces Guru assignedClasses + Orang Tua own child across ALL modules)
  const roleScopedChildren = useMemo(
    () =>
      scopeChildrenForRole({
        role: demoRole,
        childrenList,
        branchId: activeBranchId,
        assignedClasses: effectiveAssignedClasses,
        parentChildId: parentChild?.id || null,
      }),
    [demoRole, childrenList, activeBranchId, effectiveAssignedClasses, parentChild?.id]
  );

  const allowedChildIdSet = useMemo(
    () => new Set(roleScopedChildren.map((c) => c.id)),
    [roleScopedChildren]
  );

  const roleScopedReports = useMemo(
    () =>
      demoRole === 'guru' || demoRole === 'orang_tua'
        ? reports.filter((r) => allowedChildIdSet.has(r.childId))
        : reports,
    [demoRole, reports, allowedChildIdSet]
  );

  const roleScopedAnecdotalNotes = useMemo(
    () =>
      demoRole === 'guru' || demoRole === 'orang_tua'
        ? anecdotalNotes.filter((n) => allowedChildIdSet.has(n.childId))
        : anecdotalNotes,
    [demoRole, anecdotalNotes, allowedChildIdSet]
  );

  const roleScopedScreenings = useMemo(
    () =>
      demoRole === 'guru' || demoRole === 'orang_tua'
        ? screenings.filter((s) => allowedChildIdSet.has(s.childId))
        : screenings,
    [demoRole, screenings, allowedChildIdSet]
  );

  const roleScopedTalents = useMemo(
    () =>
      demoRole === 'guru' || demoRole === 'orang_tua'
        ? talentObservations.filter((t) => allowedChildIdSet.has(t.childId))
        : talentObservations,
    [demoRole, talentObservations, allowedChildIdSet]
  );

  const roleScopedReportCards = useMemo(
    () =>
      demoRole === 'guru' || demoRole === 'orang_tua'
        ? reportCards.filter((rc) => allowedChildIdSet.has(rc.childId))
        : reportCards,
    [demoRole, reportCards, allowedChildIdSet]
  );

  const roleScopedPoints = useMemo(
    () =>
      demoRole === 'guru' || demoRole === 'orang_tua'
        ? pointAwards.filter((p) => allowedChildIdSet.has(p.childId))
        : pointAwards,
    [demoRole, pointAwards, allowedChildIdSet]
  );

  const roleScopedMessages = useMemo(
    () =>
      demoRole === 'guru' || demoRole === 'orang_tua'
        ? parentMessages.filter((m) => allowedChildIdSet.has(m.childId))
        : parentMessages,
    [demoRole, parentMessages, allowedChildIdSet]
  );

  const parentPublishedReports = useMemo(
    () =>
      parentChild
        ? reports.filter(
            (r) => r.childId === parentChild.id && r.status === 'published'
          )
        : [],
    [reports, parentChild]
  );
  const parentInvoices = useMemo(
    () =>
      parentChild
        ? invoices.filter((inv) => inv.childId === parentChild.id)
        : [],
    [invoices, parentChild]
  );
  const parentAnecdotal = useMemo(
    () =>
      parentChild
        ? anecdotalNotes.filter((a) => a.childId === parentChild.id)
        : [],
    [anecdotalNotes, parentChild]
  );
  const parentScreening = useMemo(
    () =>
      parentChild
        ? screenings.find((s) => s.childId === parentChild.id)
        : undefined,
    [screenings, parentChild]
  );
  const parentScopedMessages = useMemo(
    () =>
      parentChild
        ? parentMessages.filter((m) => m.childId === parentChild.id)
        : [],
    [parentMessages, parentChild]
  );
  const parentScopedEvents = useMemo(
    () =>
      parentChild
        ? events.filter((e) => e.branchId === parentChild.branchId)
        : [],
    [events, parentChild]
  );
  const parentScopedAnnouncements = useMemo(
    () =>
      parentChild
        ? announcements.filter((a) => a.branchId === parentChild.branchId)
        : [],
    [announcements, parentChild]
  );
  const parentApprovedReportCards = useMemo(
    () =>
      parentChild
        ? reportCards.filter(
            (card) => card.childId === parentChild.id && card.status === 'terbit'
          )
        : [],
    [reportCards, parentChild]
  );
  const parentBranch = useMemo(
    () =>
      parentChild
        ? branches.find((b) => b.id === parentChild.branchId) || null
        : null,
    [branches, parentChild]
  );
  const parentBranchToggles = useMemo(
    () =>
      resolveBranchFeatureToggles(parentChild?.branchId, branchFeatureToggles),
    [parentChild, branchFeatureToggles]
  );
  const parentManualPaymentInstruction = useMemo(
    () => resolveManualPaymentInstruction(parentBranch, parentBranchToggles),
    [parentBranch, parentBranchToggles]
  );
  const parentStampConfig = useMemo(
    () => resolveBranchStampConfig(parentBranch, branchStampConfigs),
    [parentBranch, branchStampConfigs]
  );

  if (fatalError) {
    throw fatalError;
  }

  const updateDemoSandbox = (
    updater: (prev: WorkspaceDataBundle) => WorkspaceDataBundle
  ) => {
    setDemoData((prev) => updater(prev ?? createEmptyWorkspaceData()));
  };

  const runDbAction = async (
    action: () => Promise<void>,
    successMsg?: string
  ) => {
    if (!authUser || !activeWorkspaceId) return;
    try {
      await action();
      if (successMsg) showToast(successMsg);
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const persistModuleBucket = <K extends keyof WorkspaceDataBundle>(
    key: ModuleDataKey,
    field: K,
    nextItems: WorkspaceDataBundle[K],
    successMsg?: string
  ) => {
    if (demoMode) {
      updateDemoSandbox((prev) => ({ ...prev, [field]: nextItems }));
      if (successMsg) showToast(`${successMsg} (Mode Demo)`);
      return;
    }
    setRealData((prev) => ({ ...prev, [field]: nextItems }));
    if (!authUser || !activeWorkspaceId) return;
    void runDbAction(
      () => saveModuleDataInDb(activeWorkspaceId, key, nextItems as unknown[]),
      successMsg
    );
  };

  const appendAuditEntryToState = (fullEntry: AuditLogEntry, persistStandalone = true) => {
    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        auditLogs: [fullEntry, ...prev.auditLogs].slice(0, 200),
      }));
      return;
    }
    setRealData((prev) => ({
      ...prev,
      auditLogs: [fullEntry, ...prev.auditLogs.filter((l) => l.id !== fullEntry.id)].slice(
        0,
        200
      ),
    }));
    if (persistStandalone && authUser && activeWorkspaceId) {
      void saveAuditLogInDb(activeWorkspaceId, fullEntry).catch(() => {
        // Fallback already reflected in local state
      });
    }
  };

  const recordAuditLog = (
    entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'actorName' | 'actorRole'>
  ) => {
    const fullEntry: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}`,
      timestamp: formatAuditNow(),
      isoTimestamp: new Date().toISOString(),
      actorName: currentPersona.userName,
      actorRole: currentPersona.label,
      ...entry,
    };
    appendAuditEntryToState(fullEntry, true);
  };

  const buildServerAuditEntry = async (params: {
    branchId: string;
    module: string;
    action: AuditLogEntry['action'];
    entityType: 'anak' | 'tagihan' | 'laporan_harian' | 'buku_kas' | 'sistem';
    entityId?: string;
    targetLabel: string;
    detail?: string;
    before?: Record<string, unknown> | null;
    after?: Record<string, unknown> | null;
    isChildDataAccess: boolean;
  }): Promise<AuditLogEntry> => {
    const payload = {
      ...params,
      actorName: currentPersona.userName,
      actorRole: currentPersona.label,
    };
    try {
      const res = await fetch('/api/rules/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.auditEntry) {
          return data.auditEntry as AuditLogEntry;
        }
      }
    } catch {
      // Fall back to deterministic server-rules helper if fetch is unavailable
    }
    return buildAuditDiffEntryServer(payload);
  };

  const handleEnterDemoMode = (role: DemoRole) => {
    void (async () => {
      const seedBundle = await loadDemoSeedWorkspaceData();
      setDemoData(seedBundle);
      setDemoMode(true);
      setSelectedLoginDemoRole(role);
      setSelectedChildId(null);
      setDemoRole(role);
      const spec = ROLE_SPECS[role];
      if (spec.isParentLocked) {
        setActiveBranchId(seedBundle.childrenList[0]?.branchId || 'cabang-malang');
        setActiveSection('balita-connect');
      } else {
        setActiveBranchId(
          spec.multiBranch ? 'all' : seedBundle.branches[0]?.id || 'cabang-malang'
        );
        setActiveSection(spec.defaultSection);
      }
      showToast(
        `Masuk Mode Demo sebagai ${spec.label} (data contoh, bukan data operasional).`
      );
    })();
  };

  const handleToggleDemoMode = (next: boolean) => {
    setSelectedChildId(null);
    if (next) {
      void (async () => {
        const seedBundle = demoData ?? (await loadDemoSeedWorkspaceData());
        setDemoData(seedBundle);
        setDemoMode(true);
        setActiveBranchId(
          canViewAllBranches(demoRole)
            ? 'all'
            : seedBundle.branches[0]?.id || 'cabang-malang'
        );
        if (authUser && activeWorkspaceId) {
          void updateWorkspaceSettingsInDb(activeWorkspaceId, { demoMode: true });
        }
        showToast(
          'Mode Demo dinyalakan: data contoh aktif dan terpisah dari data operasional.'
        );
      })();
    } else {
      setDemoMode(false);
      if (!authUser) {
        showToast('Keluar dari Mode Demo. Silakan masuk dengan akun Google sekolah.');
        onExitDemoToLogin?.();
        return;
      }
      if (operationalAccess?.status === 'authorized' && operationalAccess.role) {
        const realRole = operationalAccess.role;
        setDemoRole(realRole);
        setActiveBranchId(
          canViewAllBranches(realRole)
            ? 'all'
            : operationalAccess.branchId || realData.branches[0]?.id || 'all'
        );
        setActiveSection((prev) =>
          canAccessSection(realRole, prev)
            ? prev
            : ROLE_SPECS[realRole].defaultSection
        );
      }
      if (activeWorkspaceId) {
        void updateWorkspaceSettingsInDb(activeWorkspaceId, { demoMode: false });
      }
      showToast(
        'Mode Demo dimatikan: kembali ke ruang kerja operasional sesuai peran akun Anda.'
      );
    }
  };

  /**
   * Penegakan RBAC sungguhan di level handler (bukan sekadar menyembunyikan tombol).
   * Setiap percobaan tanpa izin diblokir dan dicatat ke Jejak Audit.
   */
  const requirePermission = (
    permission: PermissionKey,
    actionLabel: string,
    moduleName: string,
    branchId: string = activeBranchId
  ): boolean => {
    if (hasPermission(demoRole, permission)) {
      return true;
    }
    const permSpec = getPermissionSpec(permission);
    const msg = `Akses ditolak: peran ${currentPersona.label} tidak memiliki izin ${permission} (${permSpec?.label || permission}) untuk ${actionLabel}.`;
    showToast(msg, 'error');
    recordAuditLog({
      branchId: branchId || activeBranchId,
      module: moduleName,
      action: 'Ditolak RBAC',
      targetLabel: `Blokir Aksi · ${actionLabel}`,
      detail: `Peran ${currentPersona.label} mencoba menjalankan "${actionLabel}" tanpa izin ${permission}.`,
      isChildDataAccess:
        permission === PERMISSIONS.CHILDREN_VIEW ||
        permission === PERMISSIONS.CHILDREN_MANAGE ||
        permission === PERMISSIONS.PARENT_PORTAL_OWN_CHILD,
    });
    return false;
  };

  const applyRoleContext = (nextRole: DemoRole, silent = false) => {
    setDemoRole(nextRole);
    setSelectedChildId(null);

    const spec = ROLE_SPECS[nextRole];

    if (spec.isParentLocked) {
      setActiveSection('balita-connect');
      setActiveBranchId(parentChild?.branchId || branches[0]?.id || 'all');
      if (!silent) {
        showToast(
          parentChild
            ? `Masuk sebagai Orang Tua (${parentChild.guardian.name} · Terkunci ke ${parentChild.fullName}).`
            : 'Masuk sebagai Orang Tua (belum ada data anak terhubung pada mode operasional).'
        );
      }
      return;
    }

    if (spec.multiBranch || branches.length === 0) {
      setActiveBranchId('all');
    } else if (activeBranchId === 'all') {
      setActiveBranchId(branches[0]?.id || 'all');
    }

    const allowedSections = getAllowedSections(nextRole);
    if (silent || !allowedSections.includes(activeSection)) {
      setActiveSection(spec.defaultSection);
    }

    if (!silent) {
      showToast(`Peran aktif diubah ke ${spec.label} (${spec.scopeNote}).`);
    }
  };

  const handleChangeRole = (nextRole: DemoRole) => {
    if (!demoMode) {
      showToast(
        'Akses ditolak: peran akun operasional dibaca dari dokumen pengguna dan tidak dapat diubah sendiri.',
        'error'
      );
      recordAuditLog({
        branchId: activeBranchId,
        module: 'Pengguna',
        action: 'Ditolak RBAC',
        targetLabel: `Blokir Ganti Peran Mandiri -> ${ROLE_SPECS[nextRole].label}`,
        detail: `Pengguna mencoba berpindah peran di Mode Operasional tanpa kewenangan.`,
        isChildDataAccess: false,
      });
      return;
    }
    applyRoleContext(nextRole, false);
  };

  const handleSelectSection = (sec: NavSectionId) => {
    if (!canAccessSection(demoRole, sec)) {
      showToast(
        `Akses ditolak: peran ${currentPersona.label} tidak diizinkan membuka modul ${PAGE_TITLES[sec]}.`,
        'error'
      );
      recordAuditLog({
        branchId: activeBranchId,
        module: PAGE_TITLES[sec],
        action: 'Ditolak RBAC',
        targetLabel: `Blokir Navigasi · ${PAGE_TITLES[sec]}`,
        detail: `Peran ${currentPersona.label} tidak memiliki izin akses untuk modul ${sec}.`,
        isChildDataAccess: sec === 'anak' || sec === 'balita-connect',
      });
      return;
    }
    setActiveSection(sec);
    if (sec !== 'anak') setSelectedChildId(null);
  };

  const handleChangeBranch = (nextBranchId: string) => {
    if (demoRole === 'orang_tua') {
      showToast(
        'Akses ditolak: Orang Tua terkunci ke cabang anaknya sendiri.',
        'error'
      );
      return;
    }
    if (!demoMode && !canViewAllBranches(demoRole)) {
      showToast(
        `Akses ditolak: akun ${currentPersona.label} terkunci pada cabang penempatan resmi.`,
        'error'
      );
      return;
    }
    if (nextBranchId === 'all' && !canViewAllBranches(demoRole)) {
      showToast(
        `Akses ditolak: peran ${currentPersona.label} hanya dapat mengakses satu cabang.`,
        'error'
      );
      return;
    }
    setActiveBranchId(nextBranchId);
    if (!demoMode && authUser && activeWorkspaceId && nextBranchId !== 'all') {
      void updateWorkspaceSettingsInDb(activeWorkspaceId, {
        activeBranchId: nextBranchId,
      });
    }
  };

  const handleSaveLlmConfig = async (
    input: SaveLlmConfigInput
  ): Promise<{ ok: boolean; error?: string }> => {
    const wsKey = activeWorkspaceId || (demoMode ? 'demo-sandbox' : '');
    if (!wsKey) {
      return { ok: false, error: 'Sesi pengguna belum aktif.' };
    }
    if (
      !requirePermission(
        PERMISSIONS.SYSTEM_SETTINGS,
        'mengubah konfigurasi Kartu Kunci LLM',
        'Pengaturan'
      )
    ) {
      return {
        ok: false,
        error: `Peran ${currentPersona.label} tidak memiliki izin system.settings.`,
      };
    }

    try {
      const res = await fetch('/api/ailsa/llm-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: wsKey,
          provider: input.provider,
          baseUrl: input.baseUrl,
          model: input.model,
          apiKey: input.apiKey,
          clearKey: input.clearKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return {
          ok: false,
          error: data.error || 'Gagal menyimpan Kartu Kunci LLM di server.',
        };
      }

      const savedConfig: SchoolLlmConfigPublic = data.config;
      setLlmConfig(savedConfig);
      if (typeof data.serverGeminiEnvAvailable === 'boolean') {
        setServerGeminiEnvAvailable(data.serverGeminiEnvAvailable);
      }

      if (!demoMode && activeWorkspaceId) {
        await runDbAction(
          () =>
            updateWorkspaceSettingsInDb(activeWorkspaceId, {
              ailsaProvider: savedConfig.provider,
              llmBaseUrl: savedConfig.baseUrl,
              llmModel: savedConfig.model,
              llmKeyMasked: savedConfig.apiKeyMasked,
              llmHasCustomKey: savedConfig.hasCustomKey,
            }),
          `Kartu Kunci LLM diperbarui ke ${LLM_PROVIDER_PRESETS[savedConfig.provider].label} (${savedConfig.model}).`
        );
      } else {
        showToast(
          `Kartu Kunci LLM diperbarui ke ${LLM_PROVIDER_PRESETS[savedConfig.provider].label} (${savedConfig.model}) (Mode Demo).`
        );
      }

      recordAuditLog({
        branchId: activeBranchId,
        module: 'Pengaturan',
        action: 'Ubah',
        targetLabel: `Kartu Kunci LLM · ${LLM_PROVIDER_PRESETS[savedConfig.provider].label}`,
        detail: `Model ${savedConfig.model} · ${
          savedConfig.hasCustomKey
            ? `Kunci sekolah terpasang (${savedConfig.apiKeyMasked})`
            : 'Tanpa kunci kustom sekolah'
        }`,
        isChildDataAccess: false,
      });

      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan saat menyimpan Kartu Kunci LLM.',
      };
    }
  };

  const handleOpenChildWithAudit = (childId: string | null) => {
    if (childId === null) {
      setSelectedChildId(null);
      return;
    }
    const child = childrenList.find((c) => c.id === childId);
    if (demoRole === 'orang_tua') {
      if (!parentChild || childId !== parentChild.id) {
        showToast(
          'Akses ditolak: Orang Tua terkunci hanya dapat membuka data anaknya sendiri.',
          'error'
        );
        recordAuditLog({
          branchId: parentChild?.branchId || activeBranchId,
          module: 'Balita Connect',
          action: 'Ditolak RBAC',
          targetLabel: `Blokir Profil Anak · ${childId}`,
          detail:
            'Peran Orang Tua mencoba mengakses profil anak lain di luar isolasi anaknya sendiri.',
          isChildDataAccess: true,
        });
      }
      return;
    }
    if (
      !requirePermission(
        PERMISSIONS.CHILDREN_VIEW,
        'membuka profil lengkap anak',
        'Anak'
      )
    ) {
      return;
    }
    if (
      child &&
      !isChildAllowedForRole(child, {
        role: demoRole,
        branchId: activeBranchId,
        assignedClasses: effectiveAssignedClasses,
        parentChildId: parentChild?.id || null,
      })
    ) {
      showToast(
        `Akses ditolak: ${child.fullName} berada di kelas ${child.program} di luar kelas ampu Anda (${effectiveAssignedClasses.join(', ') || 'belum ditetapkan'}).`,
        'error'
      );
      recordAuditLog({
        branchId: child.branchId,
        module: 'Anak',
        action: 'Ditolak RBAC',
        targetLabel: `Blokir Kelas Anak · ${child.fullName}`,
        detail: `Guru mencoba mengakses data anak kelas ${child.program} di luar kelas ampu (${effectiveAssignedClasses.join(', ') || '-'}).`,
        isChildDataAccess: true,
      });
      return;
    }
    setSelectedChildId(childId);
    if (child) {
      recordAuditLog({
        branchId: child.branchId,
        module: 'Anak',
        action: 'Akses Data Anak',
        targetLabel: `Profil Anak · ${child.fullName}`,
        detail: `Membuka profil lengkap, kontak wali, dan catatan kesehatan/alergi (${child.program}).`,
        isChildDataAccess: true,
      });
    }
  };

  const handleAddChild = (newChild: Child) => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) return;
    if (
      !requirePermission(
        PERMISSIONS.CHILDREN_MANAGE,
        `mendaftarkan anak baru (${newChild.fullName})`,
        'Anak',
        newChild.branchId
      )
    ) {
      return;
    }
    void (async () => {
      const auditEntry = await buildServerAuditEntry({
        branchId: newChild.branchId,
        module: 'Anak',
        action: 'Buat',
        entityType: 'anak',
        entityId: newChild.id,
        targetLabel: `Data Anak Baru - ${newChild.fullName}`,
        detail: `Mendaftarkan siswa baru di program ${newChild.program} (wali: ${newChild.guardian.name}).`,
        before: null,
        after: {
          'Nama Lengkap': newChild.fullName,
          Program: newChild.program,
          Status: newChild.status,
          Kehadiran: newChild.attendanceToday,
          Wali: newChild.guardian.name,
          Alergi:
            newChild.health.allergies.length > 0
              ? newChild.health.allergies.join(', ')
              : 'Tidak ada',
        },
        isChildDataAccess: true,
      });

      if (demoMode) {
        updateDemoSandbox((prev) => ({
          ...prev,
          childrenList: [newChild, ...prev.childrenList],
          auditLogs: [auditEntry, ...prev.auditLogs].slice(0, 200),
        }));
        showToast(
          `Data anak ${newChild.fullName} ditambahkan ke Mode Demo dan tercatat di Jejak Audit.`
        );
      } else {
        await runDbAction(
          () => saveChildInDb(activeWorkspaceId, newChild, auditEntry),
          `Data anak ${newChild.fullName} tersimpan ke Cloud Firestore beserta Jejak Audit.`
        );
      }
    })();
  };

  const handleToggleAttendance = (
    childId: string,
    nextStatus: 'Hadir' | 'Izin' | 'Sakit'
  ) => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) return;
    const child = childrenList.find((c) => c.id === childId);
    if (
      !requirePermission(
        PERMISSIONS.ATTENDANCE_MANAGE,
        'mengubah absensi harian anak',
        'Absensi',
        child?.branchId
      ) ||
      !requirePermission(
        PERMISSIONS.CHILDREN_VIEW,
        'mengakses absensi data anak',
        'Absensi',
        child?.branchId
      )
    ) {
      return;
    }
    if (!child || child.attendanceToday === nextStatus) return;
    if (
      !isChildAllowedForRole(child, {
        role: demoRole,
        branchId: activeBranchId,
        assignedClasses: effectiveAssignedClasses,
        parentChildId: parentChild?.id || null,
      })
    ) {
      showToast(
        `Akses ditolak: Anda hanya dapat mengubah absensi kelas ampu (${effectiveAssignedClasses.join(', ') || '-'}).`,
        'error'
      );
      return;
    }

    void (async () => {
      const auditEntry = await buildServerAuditEntry({
        branchId: child.branchId,
        module: 'Anak',
        action: 'Ubah',
        entityType: 'anak',
        entityId: child.id,
        targetLabel: `Absensi Anak - ${child.fullName}`,
        detail: `Status kehadiran ${child.fullName} diubah dari ${child.attendanceToday} menjadi ${nextStatus}.`,
        before: {
          Kehadiran: child.attendanceToday,
          Program: child.program,
        },
        after: {
          Kehadiran: nextStatus,
          Program: child.program,
        },
        isChildDataAccess: true,
      });

      if (demoMode) {
        updateDemoSandbox((prev) => ({
          ...prev,
          childrenList: prev.childrenList.map((c) =>
            c.id === childId ? { ...c, attendanceToday: nextStatus } : c
          ),
          auditLogs: [auditEntry, ...prev.auditLogs].slice(0, 200),
        }));
        showToast(`Status kehadiran anak diperbarui menjadi ${nextStatus} (Mode Demo).`);
      } else {
        await runDbAction(
          () => updateChildAttendanceInDb(activeWorkspaceId, childId, nextStatus, auditEntry),
          `Status kehadiran ${child.nickname} diperbarui menjadi ${nextStatus} dan dicatat di Jejak Audit.`
        );
      }
    })();
  };

  const handleToggleStaffAttendance = (
    staffId: string,
    nextStatus: 'Hadir' | 'Izin' | 'Sakit'
  ) => {
    const target = staffList.find((s) => s.id === staffId);
    if (
      !requirePermission(
        PERMISSIONS.ATTENDANCE_MANAGE,
        'mengubah absensi harian staf',
        'Absensi',
        target?.branchId
      ) ||
      !requirePermission(
        PERMISSIONS.HR_VIEW,
        'mengakses kehadiran data staf',
        'Absensi',
        target?.branchId
      )
    ) {
      return;
    }
    const next = staffList.map((s) =>
      s.id === staffId
        ? {
            ...s,
            attendanceToday: nextStatus,
            checkInTime: nextStatus === 'Hadir' ? '07:25' : '-',
          }
        : s
    );
    persistModuleBucket(
      'staffUsers',
      'staffList',
      next,
      `Kehadiran staf ${target?.name || ''} diperbarui menjadi ${nextStatus}.`
    );
  };

  const handleMoveLead = (leadId: string, nextStage: LeadStage) => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) return;
    if (
      !requirePermission(
        PERMISSIONS.ADMISSION_MANAGE,
        'memindahkan tahap lead admission',
        'Admission'
      )
    ) {
      return;
    }
    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        leads: prev.leads.map((l) =>
          l.id === leadId ? { ...l, stage: nextStage } : l
        ),
      }));
      showToast('Tahap lead admission diperbarui (Mode Demo).');
    } else {
      void runDbAction(
        () => updateLeadStageInDb(activeWorkspaceId, leadId, nextStage),
        'Tahap lead admission tersimpan di Cloud Firestore.'
      );
    }
  };

  const handleAddLead = (lead: AdmissionLead) => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) return;
    if (
      !requirePermission(
        PERMISSIONS.ADMISSION_MANAGE,
        `menambahkan lead baru (${lead.childName})`,
        'Admission',
        lead.branchId
      )
    ) {
      return;
    }
    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        leads: [lead, ...prev.leads],
      }));
      showToast(`Lead baru untuk ${lead.childName} masuk ke kolom Lead Baru (Mode Demo).`);
    } else {
      void runDbAction(
        () => saveLeadInDb(activeWorkspaceId, lead),
        `Lead baru untuk ${lead.childName} masuk ke kolom Lead Baru.`
      );
    }
  };

  const handleConvertLeadToChild = (lead: AdmissionLead) => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) return;
    if (
      !requirePermission(
        PERMISSIONS.ADMISSION_MANAGE,
        `mengonversi lead ${lead.childName} menjadi siswa aktif`,
        'Admission',
        lead.branchId
      )
    ) {
      return;
    }
    const newChildId = `anak-conv-${Date.now()}`;
    const converted: Child = {
      id: newChildId,
      branchId: lead.branchId,
      fullName: lead.childName,
      nickname: lead.childName.split(' ')[0],
      gender: 'L',
      birthDate: '2022-05-12',
      ageLabel: lead.ageLabel,
      program: lead.targetProgram,
      status: 'Aktif',
      attendanceToday: 'Hadir',
      enrolledDate: '2026-11-27',
      guardian: {
        name: lead.parentName,
        relation: lead.parentName.toLowerCase().startsWith('bapak') ? 'Ayah' : 'Ibu',
        phone: lead.parentPhone,
        email: 'wali@orangtua.id',
        nikMasked: '3573••••••••0088',
        occupation: 'Wiraswasta',
        address: 'Dikonversi dari Admission',
      },
      health: {
        bloodType: 'O',
        allergies: [],
        specialNeeds: 'Tidak ada',
        immunizations: [],
        medicalChecks: [],
      },
      documents: [
        {
          id: `doc-conv-${Date.now()}`,
          type: 'Akta Kelahiran',
          fileName: `berkas-${lead.childName.toLowerCase().replace(/\s+/g, '-')}.pdf`,
          uploadedAt: '2026-11-27',
          verified: true,
        },
      ],
    };

    void (async () => {
      const auditEntry = await buildServerAuditEntry({
        branchId: lead.branchId,
        module: 'Admission',
        action: 'Buat',
        entityType: 'anak',
        entityId: newChildId,
        targetLabel: `Konversi Siswa - ${lead.childName}`,
        detail: `Mengonversi lead admission (${lead.stage}) menjadi siswa aktif program ${lead.targetProgram}.`,
        before: {
          'Tahap Lead': lead.stage,
          'ID Anak': '(belum terdaftar)',
        },
        after: {
          'Tahap Lead': 'terdaftar',
          'ID Anak': newChildId,
          Program: converted.program,
          Status: converted.status,
        },
        isChildDataAccess: true,
      });

      if (demoMode) {
        updateDemoSandbox((prev) => ({
          ...prev,
          childrenList: [converted, ...prev.childrenList],
          leads: prev.leads.map((l) =>
            l.id === lead.id
              ? { ...l, stage: 'terdaftar', convertedChildId: newChildId }
              : l
          ),
          auditLogs: [auditEntry, ...prev.auditLogs].slice(0, 200),
        }));
        showToast(
          `${lead.childName} resmi dikonversi menjadi Data Anak aktif di kelas ${lead.targetProgram} (Mode Demo).`
        );
      } else {
        await runDbAction(
          () => convertLeadToChildInDb(activeWorkspaceId, lead.id, converted, auditEntry),
          `${lead.childName} resmi dikonversi menjadi Data Anak aktif di kelas ${lead.targetProgram}.`
        );
      }
    })();
  };

  const handleSaveReport = async (
    updated: DailyReport,
    message: string
  ): Promise<SaveReportResult> => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) {
      return { ok: false, error: 'Sesi pengguna belum aktif.' };
    }
    const isApprovalAction =
      updated.status === 'published' || updated.status === 'revisi';
    if (
      !requirePermission(
        isApprovalAction
          ? PERMISSIONS.DAILY_REPORTS_APPROVE
          : PERMISSIONS.DAILY_REPORTS_WRITE,
        isApprovalAction
          ? 'menyetujui atau meminta revisi Daily Report'
          : 'menyimpan draf Daily Report',
        'Daily Reports',
        updated.branchId
      )
    ) {
      return {
        ok: false,
        error: `Akses ditolak: peran ${currentPersona.label} tidak memiliki izin untuk aksi ini.`,
      };
    }

    const child = childrenList.find((c) => c.id === updated.childId);
    if (
      child &&
      !isChildAllowedForRole(child, {
        role: demoRole,
        branchId: activeBranchId,
        assignedClasses: effectiveAssignedClasses,
        parentChildId: parentChild?.id || null,
      })
    ) {
      const msg = `Akses ditolak: ${child.fullName} berada di kelas ${child.program}, di luar kelas ampu Anda (${effectiveAssignedClasses.join(', ') || '-'}).`;
      showToast(msg, 'error');
      return { ok: false, error: msg };
    }
    const previousReport = reports.find((r) => r.id === updated.id) || null;

    // Enforce Daily Report publish gate on server before saving or publishing
    if (updated.status === 'published') {
      try {
        const res = await fetch('/api/rules/daily-reports/publish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            report: updated,
            previousReport,
            actorName: currentPersona.userName,
            actorRole: currentPersona.label,
            actorRoleKey: demoRole,
            childName: child?.fullName || updated.childId,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data?.ok) {
          const unmet = Array.isArray(data?.unmetRequirements)
            ? data.unmetRequirements
            : [];
          const errMsg =
            data?.error || 'Server menolak penerbitan laporan harian.';
          showToast(errMsg, 'error');
          return {
            ok: false,
            error: errMsg,
            unmetRequirements: unmet,
          };
        }

        const validatedReport = data.report as DailyReport;
        const auditEntry = data.auditEntry as AuditLogEntry;

        if (demoMode) {
          updateDemoSandbox((prev) => {
            const exists = prev.reports.some((r) => r.id === validatedReport.id);
            return {
              ...prev,
              reports: exists
                ? prev.reports.map((r) =>
                    r.id === validatedReport.id ? validatedReport : r
                  )
                : [validatedReport, ...prev.reports],
              auditLogs: [auditEntry, ...prev.auditLogs].slice(0, 200),
            };
          });
          showToast(`${message} (Mode Demo)`);
        } else {
          await runDbAction(
            () => saveReportInDb(activeWorkspaceId, validatedReport, auditEntry),
            message
          );
        }

        return { ok: true, report: validatedReport };
      } catch {
        const errMsg = 'Gagal menghubungi server validasi penerbitan laporan.';
        showToast(errMsg, 'error');
        return { ok: false, error: errMsg };
      }
    }

    const auditEntry = await buildServerAuditEntry({
      branchId: updated.branchId,
      module: 'Daily Reports',
      action: previousReport ? 'Ubah' : 'Buat',
      entityType: 'laporan_harian',
      entityId: updated.id,
      targetLabel: `Daily Report - ${child?.fullName || updated.childId} (${updated.date})`,
      detail: `Status Daily Report diperbarui menjadi ${updated.status} (${updated.activities.length} aktivitas, ${updated.photos.length} foto).`,
      before: previousReport
        ? {
            Status: previousReport.status,
            Fasilitator: previousReport.facilitatorId || '(kosong)',
            'Jumlah Aktivitas': previousReport.activities.length,
            'Jumlah Foto': previousReport.photos.length,
            'Catatan Revisi': previousReport.reviewerNote || '(tidak ada)',
          }
        : null,
      after: {
        Status: updated.status,
        Fasilitator: updated.facilitatorId || '(kosong)',
        'Jumlah Aktivitas': updated.activities.length,
        'Jumlah Foto': updated.photos.length,
        'Catatan Revisi': updated.reviewerNote || '(tidak ada)',
      },
      isChildDataAccess: true,
    });

    if (demoMode) {
      updateDemoSandbox((prev) => {
        const exists = prev.reports.some((r) => r.id === updated.id);
        return {
          ...prev,
          reports: exists
            ? prev.reports.map((r) => (r.id === updated.id ? updated : r))
            : [updated, ...prev.reports],
          auditLogs: [auditEntry, ...prev.auditLogs].slice(0, 200),
        };
      });
      showToast(`${message} (Mode Demo)`);
    } else {
      await runDbAction(
        () => saveReportInDb(activeWorkspaceId, updated, auditEntry),
        message
      );
    }
    return { ok: true, report: updated };
  };

  const handleConfirmPayment = async (
    invoiceId: string
  ): Promise<{ ok: boolean; settledInvoice?: Invoice; error?: string }> => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) {
      return { ok: false, error: 'Sesi pengguna belum aktif.' };
    }
    const target = invoices.find((i) => i.id === invoiceId);
    if (!target) {
      return { ok: false, error: 'Tagihan SPP tidak ditemukan.' };
    }
    if (
      !requirePermission(
        PERMISSIONS.FINANCE_MANAGE,
        `mengonfirmasi pelunasan SPP (${target.invoiceNumber})`,
        'Keuangan',
        target.branchId
      )
    ) {
      return {
        ok: false,
        error: `Peran ${currentPersona.label} tidak memiliki izin finance.manage.`,
      };
    }

    const child = childrenList.find((c) => c.id === target.childId);
    try {
      const res = await fetch('/api/rules/invoices/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoice: target,
          childName: child?.fullName || 'Siswa',
          paymentMethod: target.paymentMethod || 'Konfirmasi Staf Keuangan',
          actorName: currentPersona.userName,
          actorRole: currentPersona.label,
          actorRoleKey: demoRole,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        const errMsg = data?.error || 'Server menolak konfirmasi pembayaran SPP.';
        showToast(errMsg, 'error');
        return { ok: false, error: errMsg };
      }

      const settledInvoice = data.settledInvoice as Invoice;
      const newCashEntry = data.cashBookEntry as CashBookEntry;
      const auditEntry = data.auditEntry as AuditLogEntry;

      if (demoMode) {
        updateDemoSandbox((prev) => ({
          ...prev,
          invoices: prev.invoices.map((inv) =>
            inv.id === invoiceId ? settledInvoice : inv
          ),
          cashBook: [newCashEntry, ...prev.cashBook],
          auditLogs: [auditEntry, ...prev.auditLogs].slice(0, 200),
        }));
        showToast(
          `Pembayaran ${child?.fullName || ''} dikonfirmasi Lunas, tercatat di Buku Kas (sumber: tagihan), dan kwitansi ${settledInvoice.receiptNumber} diterbitkan (Mode Demo).`
        );
      } else {
        await runDbAction(
          () =>
            settleInvoiceAndCashBookInDb(
              activeWorkspaceId,
              invoiceId,
              {
                paidAt: settledInvoice.paidAt!,
                paymentMethod: settledInvoice.paymentMethod!,
                receiptNumber: settledInvoice.receiptNumber!,
              },
              newCashEntry,
              auditEntry
            ),
          `Pembayaran ${child?.fullName || ''} lunas, masuk Buku Kas (sumber: tagihan), dan kwitansi ${settledInvoice.receiptNumber} diterbitkan.`
        );
      }

      return { ok: true, settledInvoice };
    } catch {
      const errMsg = 'Gagal menghubungi server konfirmasi pembayaran SPP.';
      showToast(errMsg, 'error');
      return { ok: false, error: errMsg };
    }
  };

  const handleCompleteOnlinePayment = async (
    settlement: VerifiedOnlineSettlement
  ) => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) return;
    const target = invoices.find((i) => i.id === settlement.invoiceId);
    if (!target || target.status === 'lunas') return;

    const branchToggle = resolveBranchFeatureToggles(
      target.branchId,
      branchFeatureToggles
    );
    if (!branchToggle.onlinePaymentEnabled) {
      showToast(
        'Pembayaran Online sedang MATI untuk cabang ini. Gunakan instruksi pembayaran manual dan konfirmasi staf.',
        'error'
      );
      recordAuditLog({
        branchId: target.branchId,
        module: demoRole === 'orang_tua' ? 'Balita Connect' : 'Keuangan',
        action: 'Ditolak RBAC',
        entityType: 'tagihan',
        entityId: target.id,
        targetLabel: `Blokir Pembayaran Online - ${target.invoiceNumber}`,
        detail:
          'Saklar Pembayaran Online cabang dalam keadaan MATI; pelunasan online ditolak handler.',
        isChildDataAccess: false,
      });
      return;
    }

    if (demoRole === 'orang_tua') {
      if (
        !requirePermission(
          PERMISSIONS.PARENT_PORTAL_OWN_CHILD,
          'membayar tagihan SPP anak sendiri',
          'Balita Connect',
          target.branchId
        )
      ) {
        return;
      }
      if (!parentChild || target.childId !== parentChild.id) {
        showToast(
          'Akses ditolak: Orang Tua hanya dapat membayar tagihan SPP anaknya sendiri.',
          'error'
        );
        recordAuditLog({
          branchId: target.branchId,
          module: 'Balita Connect',
          action: 'Ditolak RBAC',
          entityType: 'tagihan',
          entityId: target.id,
          targetLabel: `Blokir Pembayaran SPP - ${target.invoiceNumber}`,
          detail: `Peran Orang Tua mencoba memproses tagihan anak lain (${target.childId}).`,
          isChildDataAccess: true,
        });
        return;
      }
    } else if (
      !requirePermission(
        PERMISSIONS.FINANCE_MANAGE,
        `memverifikasi pembayaran online (${target.invoiceNumber})`,
        'Keuangan',
        target.branchId
      )
    ) {
      return;
    }

    const child = childrenList.find((c) => c.id === target.childId);
    const newCashEntry: CashBookEntry = {
      id: `kas-onl-${Date.now()}`,
      branchId: target.branchId,
      date: settlement.paidAt,
      type: 'masuk',
      sourceType: 'konfirmasi_online',
      description: `Pelunasan Online SPP ${target.period} - ${child?.fullName || 'Siswa'} (${target.program})`,
      amount: target.amount,
      reference: settlement.receiptNumber,
    };

    const auditEntry = await buildServerAuditEntry({
      branchId: target.branchId,
      module: 'Keuangan',
      action: 'Setujui',
      entityType: 'tagihan',
      entityId: target.id,
      targetLabel: `${target.invoiceNumber} - ${child?.fullName || 'Siswa'}`,
      detail: `Pelunasan online terverifikasi HMAC dicatat ke Buku Kas (sumber: konfirmasi_online) dan kwitansi ${settlement.receiptNumber} diterbitkan.`,
      before: {
        Status: target.status,
        'No. Kwitansi': target.receiptNumber || '(belum terbit)',
        'Tanggal Lunas': target.paidAt || '(belum lunas)',
      },
      after: {
        Status: 'lunas',
        'No. Kwitansi': settlement.receiptNumber,
        'Tanggal Lunas': settlement.paidAt,
        'Metode Bayar': settlement.paymentMethod,
        'Buku Kas': `masuk Rp${target.amount.toLocaleString('id-ID')} (sumber: konfirmasi_online)`,
      },
      isChildDataAccess: false,
    });

    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) =>
          inv.id === settlement.invoiceId
            ? {
                ...inv,
                status: 'lunas',
                paidAt: settlement.paidAt,
                paymentMethod: settlement.paymentMethod,
                receiptNumber: settlement.receiptNumber,
              }
            : inv
        ),
        cashBook: [newCashEntry, ...prev.cashBook],
        auditLogs: [auditEntry, ...prev.auditLogs].slice(0, 200),
      }));
      showToast(
        `Pembayaran online ${child?.fullName || ''} terverifikasi Lunas dan tercatat ke Buku Kas (Mode Demo).`
      );
      return;
    }

    await runDbAction(
      () =>
        settleInvoiceAndCashBookInDb(
          activeWorkspaceId,
          settlement.invoiceId,
          {
            paidAt: settlement.paidAt,
            paymentMethod: settlement.paymentMethod,
            receiptNumber: settlement.receiptNumber,
          },
          newCashEntry,
          auditEntry
        ),
      `Pembayaran online ${child?.fullName || ''} terverifikasi Lunas, kwitansi terbit, dan tercatat ke Buku Kas.`
    );
  };

  const handleGenerateBulkSpp = (
    program: ProgramLevel,
    period: string,
    amount: number
  ) => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) return;
    if (
      !requirePermission(
        PERMISSIONS.FINANCE_MANAGE,
        `menerbitkan tagihan SPP massal kelas ${program}`,
        'Keuangan'
      )
    ) {
      return;
    }
    const eligible = childrenList.filter(
      (c) =>
        c.status === 'Aktif' &&
        c.program === program &&
        (activeBranchId === 'all' || c.branchId === activeBranchId)
    );
    if (eligible.length === 0) return;

    const ts = Date.now();
    const newInvoices: Invoice[] = eligible.map((child, idx) => ({
      id: `inv-bulk-${ts}-${idx}`,
      invoiceNumber: `INV-BLK-${ts.toString().slice(-4)}-${idx + 1}`,
      branchId: child.branchId,
      childId: child.id,
      program: child.program,
      period,
      amount,
      dueDate: '2026-12-10',
      status: 'menunggu',
    }));

    void (async () => {
      const auditEntry = await buildServerAuditEntry({
        branchId: activeBranchId === 'all' ? eligible[0].branchId : activeBranchId,
        module: 'Keuangan',
        action: 'Buat',
        entityType: 'tagihan',
        entityId: newInvoices[0].id,
        targetLabel: `Tagihan SPP Massal ${program} (${period})`,
        detail: `Menerbitkan ${newInvoices.length} tagihan SPP kelas ${program} periode ${period} sebesar Rp${amount.toLocaleString('id-ID')} per anak.`,
        before: {
          'Jumlah Tagihan Periode': 0,
        },
        after: {
          'Jumlah Tagihan Baru': newInvoices.length,
          Program: program,
          Periode: period,
          Nominal: `Rp${amount.toLocaleString('id-ID')}`,
          Status: 'menunggu',
        },
        isChildDataAccess: false,
      });

      if (demoMode) {
        updateDemoSandbox((prev) => ({
          ...prev,
          invoices: [...newInvoices, ...prev.invoices],
          auditLogs: [auditEntry, ...prev.auditLogs].slice(0, 200),
        }));
        showToast(
          `${newInvoices.length} tagihan SPP massal untuk kelas ${program} (${period}) diterbitkan (Mode Demo).`
        );
      } else {
        await runDbAction(
          () => createBulkInvoicesInDb(activeWorkspaceId, newInvoices, auditEntry),
          `${newInvoices.length} tagihan SPP massal untuk kelas ${program} (${period}) berhasil diterbitkan ke Cloud Firestore.`
        );
      }
    })();
  };

  const handleAddCashBookEntry = async (
    draft: CashBookDraftInput
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) {
      return { ok: false, error: 'Sesi pengguna belum aktif.' };
    }
    if (
      !requirePermission(
        PERMISSIONS.FINANCE_MANAGE,
        'mencatat transaksi Buku Kas',
        'Keuangan',
        draft.branchId
      )
    ) {
      return {
        ok: false,
        error: `Peran ${currentPersona.label} tidak memiliki izin finance.manage.`,
      };
    }

    try {
      const res = await fetch('/api/rules/cash-book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entry: draft,
          actorName: currentPersona.userName,
          actorRole: currentPersona.label,
          actorRoleKey: demoRole,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        const errMsg = data?.error || 'Sumber buku kas ditolak oleh server.';
        showToast(errMsg, 'error');
        return { ok: false, error: errMsg };
      }

      const validatedEntry = data.entry as CashBookEntry;
      const auditEntry = data.auditEntry as AuditLogEntry;

      if (demoMode) {
        updateDemoSandbox((prev) => ({
          ...prev,
          cashBook: [validatedEntry, ...prev.cashBook],
          auditLogs: [auditEntry, ...prev.auditLogs].slice(0, 200),
        }));
        showToast(
          `Transaksi Buku Kas (sumber: ${validatedEntry.sourceType}) lolos validasi server dan dicatat (Mode Demo).`
        );
      } else {
        await runDbAction(
          () => saveCashBookEntryInDb(activeWorkspaceId, validatedEntry, auditEntry),
          `Transaksi Buku Kas (sumber: ${validatedEntry.sourceType}) lolos validasi server dan tersimpan di Cloud Firestore.`
        );
      }
      return { ok: true };
    } catch {
      const errMsg = 'Gagal menghubungi server validasi Buku Kas.';
      showToast(errMsg, 'error');
      return { ok: false, error: errMsg };
    }
  };

  const handleDecideLeave = (
    leaveId: string,
    status: 'Disetujui' | 'Ditolak'
  ) => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) return;
    if (
      !requirePermission(
        PERMISSIONS.HR_MANAGE,
        `mengubah status pengajuan cuti staf menjadi ${status}`,
        'SDM'
      )
    ) {
      return;
    }
    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        leaveRequests: prev.leaveRequests.map((l) =>
          l.id === leaveId ? { ...l, status } : l
        ),
      }));
      showToast(`Pengajuan cuti staf telah diubah menjadi ${status} (Mode Demo).`);
    } else {
      void runDbAction(
        () => updateLeaveStatusInDb(activeWorkspaceId, leaveId, status),
        `Pengajuan cuti staf telah diubah menjadi ${status}.`
      );
    }
    recordAuditLog({
      branchId: activeBranchId,
      module: 'SDM',
      action: 'Setujui',
      entityType: 'sistem',
      entityId: leaveId,
      targetLabel: `Cuti Staf - ${leaveId}`,
      detail: `Status pengajuan cuti diubah menjadi ${status}.`,
      isChildDataAccess: false,
    });
  };

  const handlePostPayrollToCashBook = (totalAmount: number, branchId: string) => {
    void handleAddCashBookEntry({
      branchId,
      date: new Date().toISOString().slice(0, 10),
      type: 'keluar',
      sourceType: 'payroll',
      description: 'Pencatatan Payroll Staf Penuh - Periode November 2026',
      amount: totalAmount,
      reference: 'PAY-FULL-202611',
    });
  };

  const handleAddAnecdotal = (note: AnecdotalNote) => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) return;
    if (
      !requirePermission(
        PERMISSIONS.ASSESSMENT_MANAGE,
        'menyimpan catatan anekdotal anak',
        'Anekdotal',
        note.branchId
      )
    ) {
      return;
    }
    const child = childrenList.find((c) => c.id === note.childId);
    if (
      child &&
      !isChildAllowedForRole(child, {
        role: demoRole,
        branchId: activeBranchId,
        assignedClasses: effectiveAssignedClasses,
        parentChildId: parentChild?.id || null,
      })
    ) {
      showToast(
        `Akses ditolak: Anda hanya dapat mencatat anekdotal untuk kelas ampu (${effectiveAssignedClasses.join(', ') || '-'}).`,
        'error'
      );
      return;
    }
    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        anecdotalNotes: [note, ...prev.anecdotalNotes],
      }));
      showToast('Catatan anekdotal observasi disimpan (Mode Demo).');
    } else {
      void runDbAction(
        () => saveAnecdotalNoteInDb(activeWorkspaceId, note),
        'Catatan anekdotal observasi berhasil disimpan ke Cloud Firestore.'
      );
    }
    recordAuditLog({
      branchId: note.branchId,
      module: 'Anekdotal',
      action: 'Buat',
      targetLabel: `Catatan Anekdotal · ${child?.fullName || note.childId}`,
      detail: `Menambahkan observasi aspek ${note.paudAspect} (${note.context}).`,
      isChildDataAccess: true,
    });
  };

  const handleSendParentMessage = (text: string) => {
    if ((!demoMode && (!authUser || !activeWorkspaceId)) || !parentChild) return;
    if (
      !requirePermission(
        PERMISSIONS.PARENT_PORTAL_OWN_CHILD,
        'mengirim pesan sebagai Orang Tua di Balita Connect',
        'Balita Connect',
        parentChild.branchId
      )
    ) {
      return;
    }
    const now = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const nextMsg: ParentMessage = {
      id: `msg-${Date.now()}`,
      childId: parentChild.id,
      sender: 'orang_tua',
      senderName: parentChild.guardian.name,
      timestamp: `27 Nov, ${now}`,
      text,
    };
    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        parentMessages: [...prev.parentMessages, nextMsg],
      }));
      showToast('Pesan terkirim ke guru kelas (Mode Demo).');
    } else {
      void runDbAction(
        () => saveParentMessageInDb(activeWorkspaceId, nextMsg),
        `Pesan terkirim ke guru kelas ${parentChild.program}.`
      );
    }
  };

  const handleSendSchoolMessage = (childId: string, text: string) => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) return;
    if (
      !requirePermission(
        PERMISSIONS.COMMS_MANAGE,
        'membalas pesan orang tua dari kanal sekolah',
        'Komunikasi'
      )
    ) {
      return;
    }
    const child = childrenList.find((c) => c.id === childId);
    const now = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const nextMsg: ParentMessage = {
      id: `msg-${Date.now()}`,
      childId,
      sender: 'sekolah',
      senderName: currentPersona.userName,
      timestamp: `27 Nov, ${now}`,
      text,
    };
    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        parentMessages: [...prev.parentMessages, nextMsg],
      }));
      showToast(`Balasan terkirim ke wali ${child?.fullName || 'anak'} (Mode Demo).`);
    } else {
      void runDbAction(
        () => saveParentMessageInDb(activeWorkspaceId, nextMsg),
        `Balasan terkirim ke wali ${child?.fullName || 'anak'} dan tampil di Balita Connect.`
      );
    }
  };

  const handleUpdateRsvp = (
    eventId: string,
    rsvpStatus: 'hadir' | 'tidak_hadir'
  ) => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) return;
    const ev = events.find((e) => e.id === eventId);
    if (demoRole === 'orang_tua') {
      if (
        !requirePermission(
          PERMISSIONS.PARENT_PORTAL_OWN_CHILD,
          'mengisi konfirmasi RSVP acara cabang',
          'Balita Connect',
          ev?.branchId
        )
      ) {
        return;
      }
      if (!parentChild || (ev && ev.branchId !== parentChild.branchId)) {
        showToast(
          'Akses ditolak: Orang Tua hanya dapat merespons RSVP acara di cabang anaknya sendiri.',
          'error'
        );
        return;
      }
    } else if (
      !requirePermission(
        PERMISSIONS.COMMS_MANAGE,
        'memperbarui status RSVP acara',
        'Event',
        ev?.branchId
      )
    ) {
      return;
    }
    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        events: prev.events.map((e) =>
          e.id === eventId ? { ...e, rsvpStatus } : e
        ),
      }));
      showToast(
        rsvpStatus === 'hadir'
          ? 'Konfirmasi kehadiran (RSVP Hadir) tercatat (Mode Demo).'
          : 'Status RSVP diperbarui menjadi Berhalangan (Mode Demo).'
      );
    } else {
      void runDbAction(
        () => updateEventRsvpInDb(activeWorkspaceId, eventId, rsvpStatus),
        rsvpStatus === 'hadir'
          ? 'Konfirmasi kehadiran (RSVP Hadir) tercatat.'
          : 'Status RSVP diperbarui menjadi Berhalangan.'
      );
    }
  };

  const handleSaveEvent = (ev: SchoolEvent) => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) return;
    if (
      !requirePermission(
        PERMISSIONS.COMMS_MANAGE,
        `menerbitkan event cabang (${ev.title})`,
        'Event',
        ev.branchId
      )
    ) {
      return;
    }
    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        events: [ev, ...prev.events],
      }));
      showToast(`Event "${ev.title}" diterbitkan (Mode Demo).`);
    } else {
      void runDbAction(
        () => saveEventInDb(activeWorkspaceId, ev),
        `Event "${ev.title}" berhasil diterbitkan ke Kalender & Balita Connect.`
      );
    }
    recordAuditLog({
      branchId: ev.branchId,
      module: 'Event',
      action: 'Buat',
      targetLabel: `Event · ${ev.title}`,
      detail: `Menerbitkan acara cabang pada ${ev.date} di ${ev.location}.`,
      isChildDataAccess: false,
    });
  };

  const handleDeleteEvent = (eventId: string) => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) return;
    const ev = events.find((e) => e.id === eventId);
    if (
      !requirePermission(
        PERMISSIONS.COMMS_MANAGE,
        `menghapus event (${ev?.title || eventId})`,
        'Event',
        ev?.branchId
      )
    ) {
      return;
    }
    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        events: prev.events.filter((e) => e.id !== eventId),
      }));
      showToast(`Event "${ev?.title || ''}" dihapus (Mode Demo).`);
    } else {
      void runDbAction(
        () => deleteEventInDb(activeWorkspaceId, eventId),
        `Event "${ev?.title || ''}" berhasil dihapus.`
      );
    }
  };

  const handleAddKnowledge = (entry: KnowledgeEntry) => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) return;
    const pendingEntry: KnowledgeEntry = {
      ...entry,
      status: 'menunggu_persetujuan',
      approvedBy: undefined,
    };

    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        knowledgeBase: [pendingEntry, ...prev.knowledgeBase],
      }));
      showToast(
        `Dokumen "${pendingEntry.title}" ditambahkan (Menunggu Persetujuan Admin · Mode Demo).`
      );
    } else {
      void runDbAction(
        () => saveKnowledgeEntryInDb(activeWorkspaceId, pendingEntry),
        `Dokumen "${pendingEntry.title}" disimpan berstatus Menunggu Persetujuan Admin.`
      );
    }

    recordAuditLog({
      branchId: activeBranchId,
      module: 'Ailsa',
      action: 'Buat',
      targetLabel: `Bank Pengetahuan · ${pendingEntry.title}`,
      detail: 'Entri baru disimpan berstatus menunggu_persetujuan (belum dibaca Ailsa).',
      isChildDataAccess: false,
    });
  };

  const handleApproveKnowledge = (entryId: string) => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) return;
    if (
      !requirePermission(
        PERMISSIONS.RULES_AILSA_MANAGE,
        'menyetujui & mengaktifkan entri Bank Pengetahuan Ailsa',
        'Ailsa'
      )
    ) {
      return;
    }
    const target = knowledgeBase.find((k) => k.id === entryId);
    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        knowledgeBase: prev.knowledgeBase.map((kb) =>
          kb.id === entryId
            ? { ...kb, status: 'aktif', approvedBy: currentPersona.userName }
            : kb
        ),
      }));
      showToast('Entri Bank Pengetahuan disetujui & aktif (Mode Demo).');
    } else {
      void runDbAction(
        () =>
          approveKnowledgeInDb(
            activeWorkspaceId,
            entryId,
            currentPersona.userName
          ),
        'Entri Bank Pengetahuan disetujui & aktif. Ailsa kini dapat mengutip informasi ini.'
      );
    }

    recordAuditLog({
      branchId: activeBranchId,
      module: 'Ailsa',
      action: 'Setujui',
      targetLabel: `Bank Pengetahuan · ${target?.title || entryId}`,
      detail: `Diaktifkan oleh ${currentPersona.userName} (${currentPersona.label}).`,
      isChildDataAccess: false,
    });
  };

  const handleDeactivateKnowledge = (entryId: string) => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) return;
    if (
      !requirePermission(
        PERMISSIONS.RULES_AILSA_MANAGE,
        'menonaktifkan entri Bank Pengetahuan Ailsa',
        'Ailsa'
      )
    ) {
      return;
    }
    const target = knowledgeBase.find((k) => k.id === entryId);
    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        knowledgeBase: prev.knowledgeBase.map((kb) =>
          kb.id === entryId
            ? { ...kb, status: 'menunggu_persetujuan', approvedBy: undefined }
            : kb
        ),
      }));
      showToast('Entri dinonaktifkan dan tidak lagi dibaca Ailsa (Mode Demo).');
    } else {
      void runDbAction(
        () => setKnowledgePendingInDb(activeWorkspaceId, entryId),
        'Entri dinonaktifkan kembali ke Menunggu Persetujuan.'
      );
    }

    recordAuditLog({
      branchId: activeBranchId,
      module: 'Ailsa',
      action: 'Ubah',
      targetLabel: `Bank Pengetahuan · ${target?.title || entryId}`,
      detail: 'Status dikembalikan ke menunggu_persetujuan agar tidak dibaca Ailsa.',
      isChildDataAccess: false,
    });
  };

  // Extended PRD v2.0 module handlers
  const handleAddMaterial = (mat: TeachingMaterial) => {
    if (
      !requirePermission(
        PERMISSIONS.CURRICULUM_MANAGE,
        `menambahkan bahan ajar (${mat.name})`,
        'Bahan Ajar'
      )
    ) {
      return;
    }
    const next = [mat, ...materials];
    persistModuleBucket(
      'materials',
      'materials',
      next,
      `Bahan ajar "${mat.name}" ditambahkan ke area ${mat.area}.`
    );
  };

  const handleAddTalentObservation = (obs: TalentObservation) => {
    if (
      !requirePermission(
        PERMISSIONS.ASSESSMENT_MANAGE,
        'menambahkan observasi minat & bakat',
        'Minat & Bakat',
        obs.branchId
      )
    ) {
      return;
    }
    const child = childrenList.find((c) => c.id === obs.childId);
    const next = [obs, ...talentObservations];
    persistModuleBucket(
      'talents',
      'talentObservations',
      next,
      `Observasi minat & bakat ${child?.nickname || ''} berhasil disimpan.`
    );
    recordAuditLog({
      branchId: obs.branchId,
      module: 'Minat & Bakat',
      action: 'Buat',
      targetLabel: `Minat & Bakat · ${child?.fullName || obs.childId}`,
      detail: `Mencatat kecenderungan ${obs.interestCategory} pada apparatus ${obs.chosenApparatus}.`,
      isChildDataAccess: true,
    });
  };

  const handleSaveScreening = (scr: DevelopmentalScreening) => {
    const child = childrenList.find((c) => c.id === scr.childId);
    if (
      !requirePermission(
        PERMISSIONS.ASSESSMENT_MANAGE,
        'menyimpan hasil skrining 6 aspek PAUD',
        'Skrining',
        scr.branchId || child?.branchId
      )
    ) {
      return;
    }
    const exists = screenings.some((s) => s.id === scr.id);
    const next = exists
      ? screenings.map((s) => (s.id === scr.id ? scr : s))
      : [scr, ...screenings];
    persistModuleBucket(
      'screenings',
      'screenings',
      next,
      `Hasil skrining 6 aspek PAUD untuk ${child?.fullName || 'anak'} berhasil disimpan.`
    );
    recordAuditLog({
      branchId: scr.branchId || child?.branchId || activeBranchId,
      module: 'Skrining',
      action: exists ? 'Ubah' : 'Buat',
      targetLabel: `Skrining PAUD · ${child?.fullName || scr.childId}`,
      detail: `Menyimpan lembar skrining periode ${scr.period} (${scr.aspects.length} aspek).`,
      isChildDataAccess: true,
    });
  };

  const handleSaveReportCard = (card: StudentReportCard, message: string) => {
    const isPublishAction = card.status === 'terbit';
    if (
      !requirePermission(
        isPublishAction
          ? PERMISSIONS.REPORT_CARDS_APPROVE
          : PERMISSIONS.REPORT_CARDS_WRITE,
        isPublishAction
          ? 'menyetujui dan menerbitkan Rapor anak ke Balita Connect'
          : 'menyusun atau mengubah draf Rapor anak',
        'Rapor',
        card.branchId
      )
    ) {
      return;
    }
    const child = childrenList.find((c) => c.id === card.childId);
    const exists = reportCards.some((r) => r.id === card.id);
    const next = exists
      ? reportCards.map((r) => (r.id === card.id ? card : r))
      : [card, ...reportCards];
    persistModuleBucket('reportCards', 'reportCards', next, message);
    recordAuditLog({
      branchId: card.branchId,
      module: 'Rapor',
      action: card.status === 'terbit' ? 'Terbitkan' : exists ? 'Ubah' : 'Buat',
      targetLabel: `Rapor · ${child?.fullName || card.childId}`,
      detail: `Rapor ${card.period} berstatus ${card.status}.`,
      isChildDataAccess: true,
    });
  };

  const handleAddAnnouncement = (ann: SchoolAnnouncement) => {
    if (
      !requirePermission(
        PERMISSIONS.COMMS_MANAGE,
        `menerbitkan pengumuman (${ann.title})`,
        'Komunikasi',
        ann.branchId
      )
    ) {
      return;
    }
    const next = [ann, ...announcements];
    persistModuleBucket(
      'announcements',
      'announcements',
      next,
      `Pengumuman "${ann.title}" berhasil diterbitkan ke Balita Connect.`
    );
  };

  const handleSaveLetter = (letter: SchoolLetter, message: string) => {
    if (
      !requirePermission(
        PERMISSIONS.COMMS_MANAGE,
        `membuat atau menerbitkan surat resmi (${letter.templateType})`,
        'Surat',
        letter.branchId
      )
    ) {
      return;
    }
    const exists = letters.some((l) => l.id === letter.id);
    const next = exists
      ? letters.map((l) => (l.id === letter.id ? letter : l))
      : [letter, ...letters];
    persistModuleBucket('letters', 'letters', next, message);
    recordAuditLog({
      branchId: letter.branchId,
      module: 'Surat',
      action: letter.status === 'Terbit' ? 'Terbitkan' : 'Buat',
      targetLabel: `${letter.letterNumber} · ${letter.templateType}`,
      detail: `Penerima: ${letter.recipientName}.`,
      isChildDataAccess: Boolean(letter.childId),
    });
  };

  const handleAddRule = (rule: SchoolRuleDoc) => {
    if (
      !requirePermission(
        PERMISSIONS.RULES_AILSA_MANAGE,
        `menambahkan peraturan sekolah (${rule.code})`,
        'Peraturan',
        rule.branchId
      )
    ) {
      return;
    }
    const next = [rule, ...schoolRules];
    persistModuleBucket(
      'rules',
      'schoolRules',
      next,
      `Peraturan ${rule.code} (${rule.title}) tersimpan.`
    );
  };

  const handleSyncRuleToAilsa = (rule: SchoolRuleDoc) => {
    if (!demoMode && (!authUser || !activeWorkspaceId)) return;
    if (
      !requirePermission(
        PERMISSIONS.RULES_AILSA_MANAGE,
        `menyinkronkan peraturan ${rule.code} ke Ailsa`,
        'Peraturan',
        rule.branchId
      )
    ) {
      return;
    }
    const kbId = `kb-rule-${rule.id}`;
    const kbCategory: KnowledgeEntry['category'] =
      rule.category === 'Pembayaran SPP' ? 'Biaya' : 'Operasional';
    const kbEntry: KnowledgeEntry = {
      id: kbId,
      title: `${rule.code} · ${rule.title}`,
      category: kbCategory,
      status: 'menunggu_persetujuan',
      keywords: [
        rule.category.toLowerCase(),
        ...rule.title.toLowerCase().split(/\s+/).slice(0, 4),
      ],
      content: `${rule.summary} ${rule.content}`,
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    const nextRules = schoolRules.map((r) =>
      r.id === rule.id
        ? { ...r, referencedByAilsa: true, linkedKnowledgeId: kbId }
        : r
    );

    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        schoolRules: nextRules,
        knowledgeBase: [
          kbEntry,
          ...prev.knowledgeBase.filter((k) => k.id !== kbId),
        ],
      }));
      showToast(
        `Peraturan ${rule.code} dikirim ke Bank Pengetahuan (Menunggu Persetujuan Admin · Mode Demo).`
      );
    } else {
      setRealData((prev) => ({ ...prev, schoolRules: nextRules }));
      void runDbAction(async () => {
        await saveKnowledgeEntryInDb(activeWorkspaceId, kbEntry);
        await saveModuleDataInDb(activeWorkspaceId, 'rules', nextRules);
      }, `Peraturan ${rule.code} masuk ke Bank Pengetahuan (Menunggu Persetujuan Admin di menu Ailsa).`);
    }

    recordAuditLog({
      branchId: rule.branchId,
      module: 'Peraturan',
      action: 'Terbitkan',
      targetLabel: `${rule.code} · Sinkron ke Ailsa`,
      detail: `Menghubungkan dokumen peraturan ke Bank Pengetahuan Ailsa (${kbId}).`,
      isChildDataAccess: false,
    });
  };

  const handleSaveFeedback = (fb: ParentFeedback, message: string) => {
    if (
      !requirePermission(
        PERMISSIONS.COMMS_MANAGE,
        'menindaklanjuti masukan orang tua',
        'Masukan',
        fb.branchId
      )
    ) {
      return;
    }
    const exists = feedbacks.some((f) => f.id === fb.id);
    const next = exists
      ? feedbacks.map((f) => (f.id === fb.id ? fb : f))
      : [fb, ...feedbacks];
    persistModuleBucket('feedbacks', 'feedbacks', next, message);
  };

  const handleSaveReflection = (ref: TeacherReflection, message: string) => {
    if (
      !requirePermission(
        PERMISSIONS.ASSESSMENT_MANAGE,
        'menyimpan refleksi guru berkala',
        'Refleksi',
        ref.branchId
      )
    ) {
      return;
    }
    const exists = reflections.some((r) => r.id === ref.id);
    const next = exists
      ? reflections.map((r) => (r.id === ref.id ? ref : r))
      : [ref, ...reflections];
    persistModuleBucket('reflections', 'reflections', next, message);
  };

  const handleAddPointAward = (award: ClassPointAward) => {
    if (
      !requirePermission(
        PERMISSIONS.ASSESSMENT_MANAGE,
        'memberikan apresiasi poin kelas',
        'Papan Poin',
        award.branchId
      )
    ) {
      return;
    }
    const child = childrenList.find((c) => c.id === award.childId);
    const next = [award, ...pointAwards];
    persistModuleBucket(
      'points',
      'pointAwards',
      next,
      `Apresiasi +${award.points} poin (${award.valueTag}) tercatat untuk ${child?.nickname || 'anak'}.`
    );
  };

  const handleSaveBranch = (branch: Branch, isNew: boolean) => {
    if (
      !requirePermission(
        PERMISSIONS.BRANCHES_MANAGE,
        isNew ? `menambah cabang baru (${branch.shortName})` : `mengubah profil ${branch.shortName}`,
        'Cabang',
        branch.id
      )
    ) {
      return;
    }
    const next = isNew
      ? [...branches, branch]
      : branches.map((b) => (b.id === branch.id ? branch : b));
    persistModuleBucket(
      'branches',
      'branches',
      next,
      isNew
        ? `Cabang baru "${branch.shortName}" berhasil ditambahkan ke jaringan Balita Center.`
        : `Data ${branch.shortName} berhasil diperbarui.`
    );
    if (isNew && branches.length === 0 && !canViewAllBranches(demoRole)) {
      setActiveBranchId(branch.id);
    }
    recordAuditLog({
      branchId: branch.id,
      module: 'Cabang',
      action: isNew ? 'Buat' : 'Ubah',
      targetLabel: branch.name,
      detail: `${isNew ? 'Menambahkan cabang baru' : 'Memperbarui profil cabang'} di ${branch.city} (Kepsek: ${branch.principalName}).`,
      isChildDataAccess: false,
    });
  };

  const handleUpdateOrganizationName = (nextName: string) => {
    if (
      !requirePermission(
        PERMISSIONS.BRANCHES_MANAGE,
        'mengubah nama organisasi induk',
        'Cabang'
      )
    ) {
      return;
    }
    if (demoMode) {
      updateDemoSandbox((prev) => ({ ...prev, organizationName: nextName }));
      showToast(`Nama organisasi induk diperbarui menjadi "${nextName}" (Mode Demo).`);
      return;
    }
    setRealData((prev) => ({ ...prev, organizationName: nextName }));
    if (authUser && activeWorkspaceId) {
      void runDbAction(
        () =>
          updateWorkspaceSettingsInDb(activeWorkspaceId, {
            organizationName: nextName,
          }),
        `Nama organisasi induk diperbarui menjadi "${nextName}".`
      );
    }
  };

  const handleSaveStaff = (member: StaffMember, isNew: boolean) => {
    if (
      !requirePermission(
        PERMISSIONS.USERS_MANAGE,
        isNew
          ? `mengundang akun staf (${member.name})`
          : `memperbarui peran/status akun staf (${member.name})`,
        'Pengguna',
        member.branchId
      )
    ) {
      return;
    }
    const normalizedEmail = normalizeAccountEmail(member.email);
    if (!normalizedEmail) {
      showToast('Alamat email Google pengguna wajib diisi.', 'error');
      return;
    }
    const normalizedMember: StaffMember = {
      ...member,
      email: normalizedEmail,
    };

    const existingTarget = !isNew
      ? staffList.find((s) => s.id === normalizedMember.id)
      : undefined;
    const isProtectedSuperAdmin =
      isSuperAdminEmail(normalizedMember.email) ||
      isSuperAdminEmail(existingTarget?.email);
    if (
      isProtectedSuperAdmin &&
      (normalizedMember.rbacKey !== 'super_admin' || normalizedMember.active === false)
    ) {
      showToast(
        'Akun Super Admin utama (tanadityaz@gmail.com) terproteksi dan tidak dapat diturunkan perannya atau dinonaktifkan.',
        'error'
      );
      return;
    }

    const next = isNew
      ? [...staffList, normalizedMember]
      : staffList.map((s) => (s.id === normalizedMember.id ? normalizedMember : s));

    const branchLabel = (bId: string) =>
      bId === 'all'
        ? 'Semua Cabang'
        : branches.find((b) => b.id === bId)?.shortName || bId;

    const beforeSnapshot = existingTarget
      ? {
          Nama: existingTarget.name,
          Email: existingTarget.email,
          Peran: existingTarget.roleLabel,
          Cabang: branchLabel(existingTarget.branchId),
          'Kelas Ampu':
            existingTarget.assignedClasses.length > 0
              ? existingTarget.assignedClasses.join(', ')
              : 'Lintas kelas',
          Status: existingTarget.active === false ? 'Nonaktif' : 'Aktif',
        }
      : null;

    const afterSnapshot = {
      Nama: normalizedMember.name,
      Email: normalizedMember.email,
      Peran: normalizedMember.roleLabel,
      Cabang: branchLabel(normalizedMember.branchId),
      'Kelas Ampu':
        normalizedMember.assignedClasses.length > 0
          ? normalizedMember.assignedClasses.join(', ')
          : 'Lintas kelas',
      Status: normalizedMember.active === false ? 'Nonaktif' : 'Aktif',
    };

    const roleChanged =
      Boolean(existingTarget) && existingTarget?.rbacKey !== normalizedMember.rbacKey;
    const statusChanged =
      Boolean(existingTarget) &&
      (existingTarget?.active !== false) !== (normalizedMember.active !== false);

    const detailSummary = isNew
      ? `Mengundang ${normalizedMember.email} sebagai ${normalizedMember.roleLabel} (${branchLabel(normalizedMember.branchId)}).`
      : roleChanged
      ? `Mengubah peran ${normalizedMember.email} dari ${existingTarget?.roleLabel} menjadi ${normalizedMember.roleLabel}.`
      : statusChanged
      ? `Mengubah status akun ${normalizedMember.email} menjadi ${normalizedMember.active === false ? 'Nonaktif' : 'Aktif'}.`
      : `Memperbarui penugasan akun ${normalizedMember.email} (${normalizedMember.roleLabel}).`;

    void (async () => {
      const auditEntry = await buildServerAuditEntry({
        branchId: normalizedMember.branchId,
        module: 'Pengguna',
        action: isNew ? 'Buat' : 'Ubah',
        entityType: 'sistem',
        entityId: normalizedMember.id,
        targetLabel: `Peran Akun - ${normalizedMember.name} (${normalizedMember.email})`,
        detail: detailSummary,
        before: beforeSnapshot,
        after: afterSnapshot,
        isChildDataAccess: false,
      });

      if (demoMode) {
        updateDemoSandbox((prev) => ({
          ...prev,
          staffList: next,
          auditLogs: [auditEntry, ...prev.auditLogs].slice(0, 200),
        }));
        showToast(
          isNew
            ? `Undangan ${normalizedMember.email} (${normalizedMember.roleLabel}) dicatat beserta Jejak Audit (Mode Demo).`
            : `Perubahan akun ${normalizedMember.name} disimpan & tercatat di Jejak Audit (Mode Demo).`
        );
        return;
      }

      setRealData((prev) => ({
        ...prev,
        staffList: next,
        auditLogs: [auditEntry, ...prev.auditLogs.filter((l) => l.id !== auditEntry.id)].slice(
          0,
          200
        ),
      }));

      if (!authUser || !activeWorkspaceId) return;

      await runDbAction(
        async () => {
          await saveModuleDataInDb(activeWorkspaceId, 'staffUsers', next);
          await upsertUserRoleAssignmentInDb({
            email: normalizedMember.email,
            workspaceId: activeWorkspaceId,
            staffId: normalizedMember.id,
            name: normalizedMember.name,
            role: normalizedMember.rbacKey as DemoRole,
            branchId: normalizedMember.branchId,
            assignedClasses: normalizedMember.assignedClasses,
            active: normalizedMember.active !== false,
            invitedBy: authUser.email || currentPersona.userName,
            updatedAt: new Date().toISOString(),
          });
          await saveAuditLogInDb(activeWorkspaceId, auditEntry);
        },
        isNew
          ? `Undangan ${normalizedMember.email} (${normalizedMember.roleLabel}) aktif di Cloud Firestore & tercatat di Jejak Audit.`
          : `Perubahan peran/status ${normalizedMember.name} tersimpan ke Cloud Firestore & tercatat di Jejak Audit.`
      );
    })();
  };

  // ---------------------------------------------------------------------------
  // Penyiapan Awal (Operational Mode 6-Step Sequential Onboarding Handlers)
  // ---------------------------------------------------------------------------
  const persistOnboardingSetup = async (nextSetup: OnboardingSetupState) => {
    const stamped: OnboardingSetupState = {
      ...nextSetup,
      updatedAt: new Date().toISOString(),
    };
    setRealData((prev) => ({ ...prev, onboardingSetup: stamped }));
    if (authUser && activeWorkspaceId) {
      await saveModuleDataInDb(activeWorkspaceId, 'onboardingSetup', [stamped]);
    }
    return stamped;
  };

  const handleOpenOnboardingWizard = (step?: OnboardingStepNumber) => {
    if (demoMode) return;
    if (!canManageOnboarding) {
      showToast(
        'Penyiapan Awal hanya dapat dijalankan oleh Super Admin, Owner, Branch Manager, atau Kepala Sekolah.',
        'error'
      );
      return;
    }
    const target = step || getHighestUnlockedStep(realData.onboardingSetup.completedSteps);
    setOnboardingRequestedStep(target);
    setOnboardingDismissedThisSession(false);
    setOnboardingWizardOpen(true);
  };

  const handlePauseOnboarding = async (draft: OnboardingSetupState) => {
    try {
      const nextStatus: OnboardingSetupState['status'] =
        draft.status === 'completed'
          ? 'completed'
          : draft.completedSteps.length > 0
          ? 'in_progress'
          : 'not_started';
      await persistOnboardingSetup({
        ...draft,
        status: nextStatus,
        pausedForLater: true,
      });
      setOnboardingDismissedThisSession(true);
      setOnboardingWizardOpen(false);
      showToast(
        'Progres Penyiapan Awal tersimpan. Anda dapat melanjutkannya kapan saja dari kartu progres di Dasbor.'
      );
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan progres sementara Penyiapan Awal.',
        'error'
      );
    }
  };

  const handleSaveOnboardingStep1 = async (
    data: OnboardingOrgBranchData
  ): Promise<{ ok: boolean; error?: string }> => {
    const check = validateOnboardingStep1(data);
    if (!check.valid) {
      return { ok: false, error: check.summaryError };
    }
    if (!authUser || !activeWorkspaceId) {
      return { ok: false, error: 'Sesi pengguna operasional belum aktif.' };
    }

    const branchId =
      data.branchId.trim() ||
      realData.branches[0]?.id ||
      slugifyBranchId(data.branchName);
    const shortName = data.shortName.trim() || data.branchName.trim();
    const cleanedOrgBranch: OnboardingOrgBranchData = {
      branchId,
      organizationName: data.organizationName.trim(),
      branchName: data.branchName.trim(),
      shortName,
      city: data.city.trim(),
      address: data.address.trim(),
      phone: data.phone.trim(),
      contactEmail: data.contactEmail.trim().toLowerCase(),
    };

    const existingBranch = realData.branches.find((b) => b.id === branchId);
    const nextBranch: Branch = {
      id: branchId,
      name: cleanedOrgBranch.branchName,
      shortName: cleanedOrgBranch.shortName,
      city: cleanedOrgBranch.city,
      address: cleanedOrgBranch.address,
      phone: cleanedOrgBranch.phone,
      principalName:
        existingBranch?.principalName ||
        realData.onboardingSetup.initialUsers.kepalaSekolah.name.trim() ||
        'Menunggu penetapan Kepala Sekolah',
      activeYear:
        existingBranch?.activeYear ||
        realData.onboardingSetup.academicPeriod.academicYear.trim() ||
        'Belum ditetapkan',
    };

    const nextBranches = existingBranch
      ? realData.branches.map((b) => (b.id === branchId ? nextBranch : b))
      : [nextBranch, ...realData.branches];

    const completedSteps = Array.from(
      new Set<OnboardingStepNumber>([
        ...realData.onboardingSetup.completedSteps,
        1,
      ])
    ).sort((a, b) => a - b);

    const nextSetup: OnboardingSetupState = {
      ...realData.onboardingSetup,
      status:
        realData.onboardingSetup.status === 'completed'
          ? 'completed'
          : 'in_progress',
      currentStep: 2,
      completedSteps,
      pausedForLater: false,
      orgBranch: cleanedOrgBranch,
    };

    try {
      setRealData((prev) => ({
        ...prev,
        organizationName: cleanedOrgBranch.organizationName,
        branches: nextBranches,
        onboardingSetup: nextSetup,
      }));
      await updateWorkspaceSettingsInDb(activeWorkspaceId, {
        organizationName: cleanedOrgBranch.organizationName,
        activeBranchId: canViewAllBranches(demoRole) ? 'all' : branchId,
      });
      await saveModuleDataInDb(activeWorkspaceId, 'branches', nextBranches);
      await persistOnboardingSetup(nextSetup);
      setOnboardingWizardOpen(true);
      if (!canViewAllBranches(demoRole)) {
        setActiveBranchId(branchId);
      }

      recordAuditLog({
        branchId,
        module: 'Penyiapan Awal',
        action: existingBranch ? 'Ubah' : 'Buat',
        entityType: 'sistem',
        entityId: branchId,
        targetLabel: `Langkah 1 - ${cleanedOrgBranch.organizationName} (${cleanedOrgBranch.branchName})`,
        detail: `Menyimpan organisasi induk dan cabang pertama di ${cleanedOrgBranch.city}.`,
        isChildDataAccess: false,
      });
      showToast('Langkah 1 tersimpan: organisasi dan cabang pertama aktif.');
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Gagal menyimpan Langkah 1 ke Cloud Firestore.',
      };
    }
  };

  const handleSaveOnboardingStep2 = async (
    nextPrograms: OnboardingProgramConfig[]
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!canAccessOnboardingStep(2, realData.onboardingSetup.completedSteps)) {
      return {
        ok: false,
        error: 'Selesaikan dan simpan Langkah 1 terlebih dahulu.',
      };
    }
    const check = validateOnboardingStep2(nextPrograms);
    if (!check.valid) {
      return { ok: false, error: check.summaryError };
    }
    if (!authUser || !activeWorkspaceId) {
      return { ok: false, error: 'Sesi pengguna operasional belum aktif.' };
    }

    const sanitizedPrograms: OnboardingProgramConfig[] = nextPrograms.map((p) => ({
      program: p.program,
      enabled: p.enabled,
      classrooms: p.enabled
        ? p.classrooms.map((c) => ({
            id: c.id,
            name: c.name.trim(),
            capacity: Math.max(1, Math.min(60, Math.round(c.capacity))),
          }))
        : [],
    }));

    const completedSteps = Array.from(
      new Set<OnboardingStepNumber>([
        ...realData.onboardingSetup.completedSteps,
        2,
      ])
    ).sort((a, b) => a - b);

    const nextSetup: OnboardingSetupState = {
      ...realData.onboardingSetup,
      status:
        realData.onboardingSetup.status === 'completed'
          ? 'completed'
          : 'in_progress',
      currentStep: 3,
      completedSteps,
      pausedForLater: false,
      programs: sanitizedPrograms,
    };

    try {
      await persistOnboardingSetup(nextSetup);
      const activeNames = sanitizedPrograms
        .filter((p) => p.enabled)
        .map((p) => `${p.program} (${p.classrooms.length} kelas)`)
        .join(', ');
      recordAuditLog({
        branchId: realData.onboardingSetup.orgBranch.branchId || activeBranchId,
        module: 'Penyiapan Awal',
        action: 'Ubah',
        entityType: 'sistem',
        targetLabel: 'Langkah 2 - Program & Kelas',
        detail: `Mengaktifkan program dan kelas: ${activeNames}.`,
        isChildDataAccess: false,
      });
      showToast('Langkah 2 tersimpan: program dan daftar kelas siap digunakan.');
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Gagal menyimpan Langkah 2 ke Cloud Firestore.',
      };
    }
  };

  const handleSaveOnboardingStep3 = async (
    period: OnboardingAcademicPeriodData
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!canAccessOnboardingStep(3, realData.onboardingSetup.completedSteps)) {
      return {
        ok: false,
        error: 'Selesaikan dan simpan Langkah 2 terlebih dahulu.',
      };
    }
    const check = validateOnboardingStep3(period);
    if (!check.valid) {
      return { ok: false, error: check.summaryError };
    }
    if (!authUser || !activeWorkspaceId) {
      return { ok: false, error: 'Sesi pengguna operasional belum aktif.' };
    }

    const cleanedPeriod: OnboardingAcademicPeriodData = {
      academicYear: period.academicYear.trim(),
      semesterLabel: period.semesterLabel.trim(),
      startDate: period.startDate,
      endDate: period.endDate,
    };

    const targetBranchId =
      realData.onboardingSetup.orgBranch.branchId || realData.branches[0]?.id || '';
    const activeYearLabel = `${cleanedPeriod.academicYear} · ${cleanedPeriod.semesterLabel}`;
    const nextBranches = realData.branches.map((b) =>
      b.id === targetBranchId ? { ...b, activeYear: activeYearLabel } : b
    );

    const completedSteps = Array.from(
      new Set<OnboardingStepNumber>([
        ...realData.onboardingSetup.completedSteps,
        3,
      ])
    ).sort((a, b) => a - b);

    const nextSetup: OnboardingSetupState = {
      ...realData.onboardingSetup,
      status:
        realData.onboardingSetup.status === 'completed'
          ? 'completed'
          : 'in_progress',
      currentStep: 4,
      completedSteps,
      pausedForLater: false,
      academicPeriod: cleanedPeriod,
    };

    try {
      setRealData((prev) => ({
        ...prev,
        branches: nextBranches,
        onboardingSetup: nextSetup,
      }));
      if (nextBranches.length > 0) {
        await saveModuleDataInDb(activeWorkspaceId, 'branches', nextBranches);
      }
      await persistOnboardingSetup(nextSetup);
      recordAuditLog({
        branchId: targetBranchId || activeBranchId,
        module: 'Penyiapan Awal',
        action: 'Ubah',
        entityType: 'sistem',
        targetLabel: `Langkah 3 - Tahun Ajaran ${cleanedPeriod.academicYear}`,
        detail: `Menetapkan periode aktif ${activeYearLabel} (${cleanedPeriod.startDate} s.d. ${cleanedPeriod.endDate}).`,
        isChildDataAccess: false,
      });
      showToast('Langkah 3 tersimpan: tahun ajaran dan periode berjalan aktif.');
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Gagal menyimpan Langkah 3 ke Cloud Firestore.',
      };
    }
  };

  const handleSaveOnboardingStep4 = async (
    users: OnboardingInitialUsersData
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!canAccessOnboardingStep(4, realData.onboardingSetup.completedSteps)) {
      return {
        ok: false,
        error: 'Selesaikan dan simpan Langkah 3 terlebih dahulu.',
      };
    }
    const check = validateOnboardingStep4(users);
    if (!check.valid) {
      return { ok: false, error: check.summaryError };
    }
    if (!authUser || !activeWorkspaceId) {
      return { ok: false, error: 'Sesi pengguna operasional belum aktif.' };
    }

    const branchId =
      realData.onboardingSetup.orgBranch.branchId ||
      realData.branches[0]?.id ||
      'all';

    const ksEmail = normalizeAccountEmail(users.kepalaSekolah.email);
    const finEmail = normalizeAccountEmail(users.stafKeuangan.email);
    const ksId = users.kepalaSekolah.staffId || `staf-kepsek-${Date.now()}`;
    const finId = users.stafKeuangan.staffId || `staf-keuangan-${Date.now() + 1}`;

    const ksMember: StaffMember = {
      id: ksId,
      branchId,
      name: users.kepalaSekolah.name.trim(),
      roleLabel: ROLE_SPECS.kepala_sekolah.label,
      rbacKey: 'kepala_sekolah',
      assignedClasses: [],
      attendanceToday: 'Hadir',
      checkInTime: '-',
      baseSalary: 0,
      email: ksEmail,
      active: true,
    };

    const finMember: StaffMember = {
      id: finId,
      branchId,
      name: users.stafKeuangan.name.trim(),
      roleLabel: ROLE_SPECS.staf_keuangan.label,
      rbacKey: 'staf_keuangan',
      assignedClasses: [],
      attendanceToday: 'Hadir',
      checkInTime: '-',
      baseSalary: 0,
      email: finEmail,
      active: true,
    };

    const upsertStaffInList = (
      list: StaffMember[],
      member: StaffMember
    ): StaffMember[] => {
      const idx = list.findIndex(
        (s) =>
          s.id === member.id ||
          normalizeAccountEmail(s.email) === normalizeAccountEmail(member.email)
      );
      if (idx >= 0) {
        return list.map((s, i) => (i === idx ? { ...s, ...member } : s));
      }
      return [...list, member];
    };

    let nextStaffList = upsertStaffInList(realData.staffList, ksMember);
    nextStaffList = upsertStaffInList(nextStaffList, finMember);

    const nextBranches = realData.branches.map((b) =>
      b.id === branchId ? { ...b, principalName: ksMember.name } : b
    );

    const cleanedUsers: OnboardingInitialUsersData = {
      kepalaSekolah: { staffId: ksId, name: ksMember.name, email: ksEmail },
      stafKeuangan: { staffId: finId, name: finMember.name, email: finEmail },
    };

    const completedSteps = Array.from(
      new Set<OnboardingStepNumber>([
        ...realData.onboardingSetup.completedSteps,
        4,
      ])
    ).sort((a, b) => a - b);

    const nextSetup: OnboardingSetupState = {
      ...realData.onboardingSetup,
      status:
        realData.onboardingSetup.status === 'completed'
          ? 'completed'
          : 'in_progress',
      currentStep: 5,
      completedSteps,
      pausedForLater: false,
      initialUsers: cleanedUsers,
    };

    try {
      const nowIso = new Date().toISOString();
      setRealData((prev) => ({
        ...prev,
        staffList: nextStaffList,
        branches: nextBranches,
        onboardingSetup: nextSetup,
      }));
      await saveModuleDataInDb(activeWorkspaceId, 'staffUsers', nextStaffList);
      if (nextBranches.length > 0) {
        await saveModuleDataInDb(activeWorkspaceId, 'branches', nextBranches);
      }

      if (!isSuperAdminEmail(ksEmail)) {
        await upsertUserRoleAssignmentInDb({
          email: ksEmail,
          workspaceId: activeWorkspaceId,
          staffId: ksId,
          name: ksMember.name,
          role: 'kepala_sekolah',
          branchId,
          assignedClasses: [],
          active: true,
          invitedBy: authUser.email || currentPersona.userName,
          updatedAt: nowIso,
        });
      }
      if (!isSuperAdminEmail(finEmail)) {
        await upsertUserRoleAssignmentInDb({
          email: finEmail,
          workspaceId: activeWorkspaceId,
          staffId: finId,
          name: finMember.name,
          role: 'staf_keuangan',
          branchId,
          assignedClasses: [],
          active: true,
          invitedBy: authUser.email || currentPersona.userName,
          updatedAt: nowIso,
        });
      }

      await persistOnboardingSetup(nextSetup);

      const auditEntry = await buildServerAuditEntry({
        branchId,
        module: 'Pengguna',
        action: 'Buat',
        entityType: 'sistem',
        targetLabel: 'Langkah 4 - Undangan Kepala Sekolah & Staf Keuangan',
        detail: `Menetapkan Kepala Sekolah (${ksMember.name} / ${ksEmail}) dan Staf Keuangan (${finMember.name} / ${finEmail}) pada cabang ${branchId}.`,
        before: null,
        after: {
          'Kepala Sekolah': `${ksMember.name} (${ksEmail})`,
          'Staf Keuangan': `${finMember.name} (${finEmail})`,
        },
        isChildDataAccess: false,
      });
      appendAuditEntryToState(auditEntry, true);

      showToast(
        'Langkah 4 tersimpan: Kepala Sekolah dan Staf Keuangan diundang ke Cloud Firestore.'
      );
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Gagal menyimpan undangan pengguna Langkah 4.',
      };
    }
  };

  const handleSaveOnboardingStep5 = async (
    fees: OnboardingOfficialFeesData
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!canAccessOnboardingStep(5, realData.onboardingSetup.completedSteps)) {
      return {
        ok: false,
        error: 'Selesaikan dan simpan Langkah 4 terlebih dahulu.',
      };
    }
    const enabledPrograms = realData.onboardingSetup.programs
      .filter((p) => p.enabled)
      .map((p) => p.program);
    const check = validateOnboardingStep5(fees, enabledPrograms);
    if (!check.valid) {
      return { ok: false, error: check.summaryError };
    }
    if (!authUser || !activeWorkspaceId) {
      return { ok: false, error: 'Sesi pengguna operasional belum aktif.' };
    }

    const cleanedSpp: Partial<Record<ProgramLevel, number>> = {};
    for (const prog of enabledPrograms) {
      const val = fees.sppByProgram[prog];
      if (typeof val === 'number' && val > 0) {
        cleanedSpp[prog] = Math.round(val);
      }
    }

    const cleanedFees: OnboardingOfficialFeesData = {
      registrationFee:
        fees.registrationFee !== null ? Math.max(0, Math.round(fees.registrationFee)) : 0,
      sppByProgram: cleanedSpp,
      paymentDueDay: fees.paymentDueDay,
      feeNotes: fees.feeNotes.trim(),
      knowledgeEntryId: OFFICIAL_FEES_KB_ID,
    };

    const completedSteps = Array.from(
      new Set<OnboardingStepNumber>([
        ...realData.onboardingSetup.completedSteps,
        5,
      ])
    ).sort((a, b) => a - b);

    const nextSetup: OnboardingSetupState = {
      ...realData.onboardingSetup,
      status:
        realData.onboardingSetup.status === 'completed'
          ? 'completed'
          : 'in_progress',
      currentStep: 6,
      completedSteps,
      pausedForLater: false,
      officialFees: cleanedFees,
    };

    // Always creates/updates KnowledgeEntry with status 'menunggu_persetujuan' (never auto-approved)
    const kbEntry = buildOfficialFeesKnowledgeEntry(nextSetup);

    try {
      await saveKnowledgeEntryInDb(activeWorkspaceId, kbEntry);
      await persistOnboardingSetup(nextSetup);

      setRealData((prev) => {
        const exists = prev.knowledgeBase.some((k) => k.id === kbEntry.id);
        return {
          ...prev,
          onboardingSetup: nextSetup,
          knowledgeBase: exists
            ? prev.knowledgeBase.map((k) => (k.id === kbEntry.id ? kbEntry : k))
            : [kbEntry, ...prev.knowledgeBase],
        };
      });

      recordAuditLog({
        branchId: realData.onboardingSetup.orgBranch.branchId || activeBranchId,
        module: 'Penyiapan Awal',
        action: 'Buat',
        entityType: 'sistem',
        entityId: kbEntry.id,
        targetLabel: `Langkah 5 - ${kbEntry.title}`,
        detail:
          'Biaya resmi dan SPP disimpan serta diteruskan ke Bank Pengetahuan Ailsa dengan status menunggu_persetujuan.',
        isChildDataAccess: false,
      });

      showToast(
        'Langkah 5 tersimpan: biaya resmi diteruskan ke Bank Pengetahuan Ailsa (menunggu persetujuan admin).'
      );
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Gagal menyimpan Langkah 5 ke Cloud Firestore.',
      };
    }
  };

  const handleCompleteOnboarding = async (goToAilsa = false) => {
    if (!canAccessOnboardingStep(6, realData.onboardingSetup.completedSteps)) {
      showToast('Selesaikan Langkah 1 sampai 5 terlebih dahulu.', 'error');
      return;
    }
    try {
      const completedState: OnboardingSetupState = {
        ...realData.onboardingSetup,
        status: 'completed',
        currentStep: 6,
        completedSteps: [1, 2, 3, 4, 5, 6],
        pausedForLater: false,
        completedAt: new Date().toISOString(),
      };
      await persistOnboardingSetup(completedState);
      setOnboardingDismissedThisSession(true);
      setOnboardingWizardOpen(false);
      setActiveSection(goToAilsa && canAccessSection(demoRole, 'ailsa') ? 'ailsa' : 'dasbor');
      recordAuditLog({
        branchId: completedState.orgBranch.branchId || activeBranchId,
        module: 'Penyiapan Awal',
        action: 'Setujui',
        entityType: 'sistem',
        targetLabel: 'Penyiapan Awal Selesai 100%',
        detail: `Ruang kerja ${completedState.orgBranch.branchName} selesai disiapkan dan siap operasional.`,
        isChildDataAccess: false,
      });
      showToast(
        goToAilsa
          ? 'Penyiapan Awal selesai 100%. Silakan tinjau dan setujui dokumen biaya di Bank Pengetahuan Ailsa.'
          : 'Penyiapan Awal selesai 100%. Dasbor siap digunakan dengan panduan 3 alur pertama.'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal menyelesaikan Penyiapan Awal.',
        'error'
      );
    }
  };

  const handleResetWorkspaceData = async () => {
    if (demoMode) {
      const freshSeed = await loadDemoSeedWorkspaceData();
      setDemoData(freshSeed);
      showToast('Data contoh Mode Demo berhasil diatur ulang ke kondisi awal.');
      return;
    }
    if (!authUser) return;
    if (
      !requirePermission(
        PERMISSIONS.SYSTEM_SETTINGS,
        'mengosongkan seluruh data operasional ruang kerja',
        'Pengaturan'
      )
    ) {
      return;
    }
    await runDbAction(async () => {
      await clearWorkspaceOperationalData(authUser);
      setOnboardingDismissedThisSession(false);
      setOnboardingWizardOpen(false);
      setRealData(createEmptyWorkspaceData());
      setActiveBranchId('all');
    }, 'Seluruh data operasional berhasil dikosongkan ke kondisi nol.');
  };

  const handleToggleBranchExtraFeature = async (
    branchId: string,
    key: ExtraFeatureToggleKey,
    nextValue: boolean
  ): Promise<{ ok: boolean; error?: string }> => {
    const branchObj = branches.find((b) => b.id === branchId);
    const branchLabel = branchObj?.name || branchId;
    const featureLabel =
      key === 'onlinePaymentEnabled'
        ? 'Pembayaran Online'
        : 'Unggah Media Langsung';

    if (!canManageBranchFeatureToggles(demoRole)) {
      const errMsg =
        'Hanya peran Owner atau Branch Manager yang boleh mengubah saklar fitur tambahan cabang.';
      showToast(errMsg, 'error');
      recordAuditLog({
        branchId,
        module: 'Pengaturan',
        action: 'Ditolak RBAC',
        entityType: 'sistem',
        entityId: branchId,
        targetLabel: `Saklar ${featureLabel} - ${branchLabel}`,
        detail: `Peran ${currentPersona.label} mencoba mengubah saklar ${featureLabel} menjadi ${nextValue ? 'MENYALA' : 'MATI'} dan ditolak (khusus Owner / Branch Manager).`,
        isChildDataAccess: false,
      });
      return { ok: false, error: errMsg };
    }

    const current = resolveBranchFeatureToggles(branchId, branchFeatureToggles);
    const updatedItem: BranchExtraFeatureToggles = {
      ...current,
      [key]: nextValue,
      updatedAt: new Date().toISOString(),
      updatedBy: `${currentPersona.userName} (${currentPersona.label})`,
    };
    const nextList: BranchExtraFeatureToggles[] = [
      ...branchFeatureToggles.filter((item) => item.branchId !== branchId),
      updatedItem,
    ];

    const auditEntry = await buildServerAuditEntry({
      branchId,
      module: 'Pengaturan',
      action: 'Ubah',
      entityType: 'sistem',
      entityId: branchId,
      targetLabel: `Saklar ${featureLabel} - ${branchLabel}`,
      detail: `Saklar ${featureLabel} (Fitur tambahan di luar PRD Balita Center v2.0) untuk ${branchLabel} diubah dari ${current[key] ? 'MENYALA' : 'MATI'} menjadi ${nextValue ? 'MENYALA' : 'MATI'}.`,
      before: {
        Cabang: branchLabel,
        'Pembayaran Online': current.onlinePaymentEnabled ? 'MENYALA' : 'MATI',
        'Unggah Media Langsung': current.directMediaUploadEnabled ? 'MENYALA' : 'MATI',
      },
      after: {
        Cabang: branchLabel,
        'Pembayaran Online': updatedItem.onlinePaymentEnabled ? 'MENYALA' : 'MATI',
        'Unggah Media Langsung': updatedItem.directMediaUploadEnabled
          ? 'MENYALA'
          : 'MATI',
      },
      isChildDataAccess: false,
    });

    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        branchFeatureToggles: nextList,
        auditLogs: [auditEntry, ...prev.auditLogs].slice(0, 200),
      }));
      showToast(
        `${featureLabel} untuk ${branchLabel} diatur ${nextValue ? 'MENYALA' : 'MATI'} (Mode Demo).`
      );
      return { ok: true };
    }

    if (!authUser || !activeWorkspaceId) {
      return { ok: false, error: 'Sesi ruang kerja belum siap.' };
    }

    try {
      await saveModuleDataInDb(activeWorkspaceId, 'branchFeatureToggles', nextList);
      setRealData((prev) => ({ ...prev, branchFeatureToggles: nextList }));
      appendAuditEntryToState(auditEntry, true);
      showToast(
        `${featureLabel} untuk ${branchLabel} diatur ${nextValue ? 'MENYALA' : 'MATI'} dan tercatat di Jejak Audit.`
      );
      return { ok: true };
    } catch (err) {
      const errMsg =
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan perubahan saklar ke Firestore.';
      showToast(errMsg, 'error');
      return { ok: false, error: errMsg };
    }
  };

  const handleSaveManualPaymentInstruction = async (
    branchId: string,
    instruction: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const branchObj = branches.find((b) => b.id === branchId);
    const branchLabel = branchObj?.name || branchId;

    if (!canManageBranchFeatureToggles(demoRole)) {
      const errMsg =
        'Hanya peran Owner atau Branch Manager yang boleh mengubah instruksi pembayaran manual cabang.';
      showToast(errMsg, 'error');
      return { ok: false, error: errMsg };
    }

    const current = resolveBranchFeatureToggles(branchId, branchFeatureToggles);
    const trimmed = instruction.trim();
    const updatedItem: BranchExtraFeatureToggles = {
      ...current,
      manualPaymentInstruction: trimmed,
      updatedAt: new Date().toISOString(),
      updatedBy: `${currentPersona.userName} (${currentPersona.label})`,
    };
    const nextList: BranchExtraFeatureToggles[] = [
      ...branchFeatureToggles.filter((item) => item.branchId !== branchId),
      updatedItem,
    ];

    const auditEntry = await buildServerAuditEntry({
      branchId,
      module: 'Pengaturan',
      action: 'Ubah',
      entityType: 'sistem',
      entityId: branchId,
      targetLabel: `Instruksi Pembayaran Manual - ${branchLabel}`,
      detail: `Instruksi pembayaran manual cabang ${branchLabel} diperbarui.`,
      before: {
        'Instruksi Manual': current.manualPaymentInstruction || '(bawaan sistem)',
      },
      after: {
        'Instruksi Manual': trimmed || '(bawaan sistem)',
      },
      isChildDataAccess: false,
    });

    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        branchFeatureToggles: nextList,
        auditLogs: [auditEntry, ...prev.auditLogs].slice(0, 200),
      }));
      showToast(`Instruksi pembayaran manual ${branchLabel} diperbarui (Mode Demo).`);
      return { ok: true };
    }

    if (!authUser || !activeWorkspaceId) {
      return { ok: false, error: 'Sesi ruang kerja belum siap.' };
    }

    try {
      await saveModuleDataInDb(activeWorkspaceId, 'branchFeatureToggles', nextList);
      setRealData((prev) => ({ ...prev, branchFeatureToggles: nextList }));
      appendAuditEntryToState(auditEntry, true);
      showToast(`Instruksi pembayaran manual ${branchLabel} tersimpan.`);
      return { ok: true };
    } catch (err) {
      const errMsg =
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan instruksi pembayaran manual.';
      showToast(errMsg, 'error');
      return { ok: false, error: errMsg };
    }
  };

  const handleSaveBranchStampConfig = async (
    config: BranchDocumentStampConfig
  ): Promise<{ ok: boolean; error?: string }> => {
    const branchObj = branches.find((b) => b.id === config.branchId);
    const branchLabel = branchObj?.name || config.branchId;

    if (!canManageBranchStampConfig(demoRole)) {
      const errMsg =
        'Peran Anda tidak memiliki izin untuk mengatur tanda tangan dan stempel digital PDF.';
      showToast(errMsg, 'error');
      return { ok: false, error: errMsg };
    }

    const prevCfg = resolveBranchStampConfig(branchObj, branchStampConfigs);
    const normalized: BranchDocumentStampConfig = {
      ...config,
      signerName: config.signerName.trim(),
      signerTitle: config.signerTitle.trim() || 'Kepala Sekolah',
      stampLabel: config.stampLabel.trim() || branchObj?.shortName || branchLabel,
      updatedAt: new Date().toISOString(),
    };
    const nextList: BranchDocumentStampConfig[] = [
      ...branchStampConfigs.filter((item) => item.branchId !== config.branchId),
      normalized,
    ];

    const auditEntry = await buildServerAuditEntry({
      branchId: config.branchId,
      module: 'Pengaturan',
      action: 'Ubah',
      entityType: 'sistem',
      entityId: config.branchId,
      targetLabel: `Tanda Tangan & Stempel PDF - ${branchLabel}`,
      detail: `Pengaturan tanda tangan/stempel digital PDF untuk ${branchLabel} diperbarui.`,
      before: {
        Aktif: prevCfg.enabled ? 'Ya' : 'Tidak',
        Penandatangan: prevCfg.signerName || '(kosong)',
        Jabatan: prevCfg.signerTitle || '(kosong)',
        'Label Stempel': prevCfg.stampLabel || '(kosong)',
      },
      after: {
        Aktif: normalized.enabled ? 'Ya' : 'Tidak',
        Penandatangan: normalized.signerName || '(kosong)',
        Jabatan: normalized.signerTitle || '(kosong)',
        'Label Stempel': normalized.stampLabel || '(kosong)',
      },
      isChildDataAccess: false,
    });

    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        branchStampConfigs: nextList,
        auditLogs: [auditEntry, ...prev.auditLogs].slice(0, 200),
      }));
      showToast(`Pengaturan tanda tangan & stempel PDF ${branchLabel} tersimpan (Mode Demo).`);
      return { ok: true };
    }

    if (!authUser || !activeWorkspaceId) {
      return { ok: false, error: 'Sesi ruang kerja belum siap.' };
    }

    try {
      await saveModuleDataInDb(activeWorkspaceId, 'branchStampConfigs', nextList);
      setRealData((prev) => ({ ...prev, branchStampConfigs: nextList }));
      appendAuditEntryToState(auditEntry, true);
      showToast(`Pengaturan tanda tangan & stempel PDF ${branchLabel} tersimpan.`);
      return { ok: true };
    } catch (err) {
      const errMsg =
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan pengaturan stempel PDF.';
      showToast(errMsg, 'error');
      return { ok: false, error: errMsg };
    }
  };

  const handleTestPermissionEnforcement = (permission: PermissionKey) => {
    const spec = getPermissionSpec(permission);
    const label = spec?.label || permission;
    const allowed = requirePermission(
      permission,
      `uji handler izin ${label}`,
      'Pengaturan'
    );
    if (allowed) {
      const msg = `Diizinkan: peran ${currentPersona.label} memiliki izin ${permission} (${label}).`;
      showToast(msg, 'success');
      return { allowed: true, message: msg };
    }
    return {
      allowed: false,
      message: `Ditolak oleh handler: peran ${currentPersona.label} tidak memiliki izin ${permission} (${label}). Percobaan tercatat di Jejak Audit.`,
    };
  };

  const handleLogout = async () => {
    if (demoMode && !authUser) {
      setDemoMode(false);
      showToast('Anda telah keluar dari Mode Demo.');
      onExitDemoToLogin?.();
      return;
    }
    try {
      setDemoMode(false);
      await signOut(auth);
      showToast('Anda telah keluar dari akun Google.');
      onExitDemoToLogin?.();
    } catch {
      showToast('Gagal keluar dari sesi. Silakan muat ulang halaman.', 'error');
    }
  };

  const handleClickNotification = (notif: NotificationItem) => {
    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === notif.id ? { ...n, unread: false } : n
        ),
      }));
    } else {
      setRealData((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === notif.id ? { ...n, unread: false } : n
        ),
      }));
    }
    handleSelectSection(notif.targetSection);
  };

  const handleMarkAllRead = () => {
    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
      }));
    } else {
      setRealData((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
      }));
    }
  };

  // Loading state while verifying Firebase Auth session
  if (!authReady && !demoMode) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFF9F0] p-6">
        <div className="flex items-center gap-3 rounded-2xl border border-[#E6EAF2] bg-white px-6 py-4 text-sm font-medium text-[#16233F]">
          <Loader2 className="h-5 w-5 animate-spin text-[#173FAD]" />
          <span>Memeriksa sesi autentikasi Balita Center...</span>
        </div>
      </div>
    );
  }

  // Separated Login Screen: Operational Google Login (NO role picker) vs Mode Demo (10-role picker)
  if (!demoMode && !authUser) {
    return (
      <LoginScreen
        selectedDemoRole={selectedLoginDemoRole}
        onSelectDemoRole={setSelectedLoginDemoRole}
        onEnterDemoMode={handleEnterDemoMode}
      />
    );
  }

  // Operational mode: waiting for /userRoles/{email} verification
  if (!demoMode && authUser && !roleCheckReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFF9F0] p-6">
        <div className="flex items-center gap-3 rounded-2xl border border-[#E6EAF2] bg-white px-6 py-4 text-sm font-medium text-[#16233F]">
          <Loader2 className="h-5 w-5 animate-spin text-[#173FAD]" />
          <span>Memeriksa penetapan peran akun sekolah Anda...</span>
        </div>
      </div>
    );
  }

  // Operational mode gate: accounts without an active role CANNOT enter any module
  if (
    !demoMode &&
    authUser &&
    operationalAccess &&
    operationalAccess.status !== 'authorized'
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFF9F0] px-4 py-10">
        <div className="w-full max-w-lg rounded-[24px] border border-[#F3B7B2] bg-white p-8 shadow-[0_18px_48px_rgba(22,35,63,0.08)]">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDECEA] text-[#B3261E]">
            <Lock className="h-6 w-6" />
          </span>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-[#B3261E]">
            Akses Ruang Kerja Operasional Terkunci
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#16233F]">
            {operationalAccess.reason}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#5A6B8A]">
            Pada Mode Operasional, peran tidak dipilih di layar masuk. Akun Google Anda harus diundang dan ditetapkan perannya oleh Super Admin atau Owner melalui modul <strong>Pengguna</strong> sebelum dapat mengakses modul apa pun.
          </p>

          <div className="mt-5 rounded-xl border border-[#E6EAF2] bg-[#FFF9F0] px-4 py-3 text-xs">
            <p className="text-[#5A6B8A]">Akun Google yang sedang masuk:</p>
            <p className="mt-1 font-mono font-semibold text-[#16233F]">
              {authUser.email || '(email tidak tersedia)'}
            </p>
            <p className="mt-1 text-[#5A6B8A]">
              Status penetapan:{' '}
              <strong className="text-[#B3261E]">
                {operationalAccess.status === 'inactive'
                  ? 'Dinonaktifkan oleh admin'
                  : 'Belum memiliki peran'}
              </strong>
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => setRoleRecheckTick((v) => v + 1)}
              className="btn-press inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white hover:bg-[#102C7A]"
            >
              <RefreshCw className="h-4 w-4" />
              Periksa Ulang Peran
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="btn-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#E6EAF2] bg-white px-4 text-sm font-semibold text-[#B3261E] hover:bg-[#FDECEA]"
            >
              <LogOut className="h-4 w-4" />
              Keluar Akun Google
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Loading state while bootstrapping Cloud Firestore workspace on first login
  if (!demoMode && !workspaceReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFF9F0] p-6">
        <div className="flex items-center gap-3 rounded-2xl border border-[#E6EAF2] bg-white px-6 py-4 text-sm font-medium text-[#16233F]">
          <Loader2 className="h-5 w-5 animate-spin text-[#008F83]" />
          <span>Menyiapkan ruang kerja Cloud Firestore Balita Center...</span>
        </div>
      </div>
    );
  }

  const sectionAuthorized = canAccessSection(demoRole, activeSection);

  return (
    <>
      <AppShell
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        demoMode={demoMode}
        demoRole={demoRole}
        onChangeRole={handleChangeRole}
        onExitDemoMode={() => handleToggleDemoMode(false)}
        assignedClasses={effectiveAssignedClasses}
        operationalAccountName={currentPersona.userName}
        branches={branches}
        activeBranchId={activeBranchId}
        onChangeBranch={handleChangeBranch}
        notifications={notifications}
        onClickNotification={handleClickNotification}
        onMarkAllRead={handleMarkAllRead}
        childrenList={roleScopedChildren}
        parentChildLabel={
          parentChild
            ? `${parentChild.fullName} (${parentChild.program})`
            : undefined
        }
        onSelectChildFromSearch={(childId) => {
          handleOpenChildWithAudit(childId);
          handleSelectSection('anak');
        }}
        onLogoutToLogin={() => void handleLogout()}
        authUserEmail={authUser?.email || undefined}
        authUserDisplayName={authUser?.displayName || undefined}
        pageTitle={PAGE_TITLES[activeSection]}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeSection}-${demoRole}-${demoMode ? 'demo' : 'real'}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          >
            {!sectionAuthorized ? (
              <section className="mx-auto max-w-xl rounded-[20px] border border-[#F3B7B2] bg-white p-8 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDECEA] text-[#B3261E]">
                  <ShieldAlert className="h-6 w-6" />
                </span>
                <h2 className="mt-4 font-display text-lg font-bold text-[#16233F]">
                  Akses Modul Ditolak oleh RBAC
                </h2>
                <p className="mt-2 text-sm text-[#5A6B8A]">
                  Peran <strong>{currentPersona.label}</strong> tidak memiliki izin untuk membuka modul{' '}
                  <strong>{PAGE_TITLES[activeSection]}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => handleSelectSection(currentPersona.defaultSection)}
                  className="btn-press mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#173FAD] px-5 text-sm font-semibold text-white hover:bg-[#102C7A]"
                >
                  Kembali ke {PAGE_TITLES[currentPersona.defaultSection]}
                </button>
              </section>
            ) : (
              <>
            {/* Existing 10 Core Modules */}
            {activeSection === 'dasbor' && (
              <DashboardView
                demoMode={demoMode}
                demoRole={demoRole}
                actorName={currentPersona.userName}
                assignedClasses={effectiveAssignedClasses}
                activeBranchId={activeBranchId}
                branches={branches}
                childrenList={roleScopedChildren}
                reports={roleScopedReports}
                invoices={invoices}
                leads={leads}
                leaveRequests={leaveRequests}
                onboardingSetup={onboardingSetup}
                officialFeesKbStatus={officialFeesKbStatus}
                canManageOnboarding={canManageOnboarding}
                onOpenOnboardingWizard={handleOpenOnboardingWizard}
                onNavigate={handleSelectSection}
                onToggleDemoMode={handleToggleDemoMode}
                onCreateDailyReport={() => {
                  if (
                    !requirePermission(
                      PERMISSIONS.DAILY_REPORTS_WRITE,
                      'membuat draf Daily Report baru',
                      'Daily Reports'
                    )
                  ) {
                    return;
                  }
                  setOpenCreateReportTrigger(true);
                  handleSelectSection('daily-reports');
                }}
                onOpenChild={(childId) => {
                  handleOpenChildWithAudit(childId);
                  handleSelectSection('anak');
                }}
              />
            )}

            {activeSection === 'anak' && (
              <ChildrenView
                childrenList={roleScopedChildren}
                branches={branches}
                activeBranchId={activeBranchId}
                selectedChildId={selectedChildId}
                onSelectChild={handleOpenChildWithAudit}
                onAddChild={handleAddChild}
                onToggleAttendance={handleToggleAttendance}
              />
            )}

            {activeSection === 'admission' && (
              <AdmissionView
                leads={leads}
                activeBranchId={activeBranchId}
                onMoveLead={handleMoveLead}
                onAddLead={handleAddLead}
                onConvertLeadToChild={handleConvertLeadToChild}
              />
            )}

            {activeSection === 'daily-reports' && (
              <DailyReportsView
                demoMode={demoMode}
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                branchFeatureToggles={branchFeatureToggles}
                reports={roleScopedReports}
                childrenList={roleScopedChildren}
                staffList={staffList}
                materials={materials}
                openCreateDirectly={openCreateReportTrigger}
                onConsumeOpenCreate={() => setOpenCreateReportTrigger(false)}
                onSaveReport={handleSaveReport}
              />
            )}

            {activeSection === 'akademik' && (
              <AcademicView
                demoMode={demoMode}
                materials={materials}
                anecdotalNotes={roleScopedAnecdotalNotes}
                screenings={roleScopedScreenings}
                childrenList={roleScopedChildren}
                onAddAnecdotal={handleAddAnecdotal}
              />
            )}

            {activeSection === 'keuangan' && (
              <FinanceView
                demoMode={demoMode}
                organizationName={organizationName}
                officialFees={onboardingSetup.officialFees}
                activeBranchId={activeBranchId}
                branches={branches}
                branchFeatureToggles={branchFeatureToggles}
                branchStampConfigs={branchStampConfigs}
                invoices={invoices}
                cashBook={cashBook}
                childrenList={childrenList}
                onConfirmPayment={handleConfirmPayment}
                onCompleteOnlinePayment={handleCompleteOnlinePayment}
                onGenerateBulkSpp={handleGenerateBulkSpp}
                onAddCashBookEntry={handleAddCashBookEntry}
              />
            )}

            {activeSection === 'sdm' && (
              <HrView
                activeBranchId={activeBranchId}
                branches={branches}
                staffList={staffList}
                leaveRequests={leaveRequests}
                cashBook={cashBook}
                onDecideLeave={handleDecideLeave}
                onPostPayrollToCashBook={handlePostPayrollToCashBook}
              />
            )}

            {activeSection === 'balita-connect' && (
              <BalitaConnectView
                demoMode={demoMode}
                organizationName={organizationName}
                branch={parentBranch}
                onlinePaymentEnabled={parentBranchToggles.onlinePaymentEnabled}
                manualPaymentInstruction={parentManualPaymentInstruction}
                stampConfig={parentStampConfig}
                childData={parentChild}
                publishedReports={parentPublishedReports}
                approvedReportCards={parentApprovedReportCards}
                screening={parentScreening}
                anecdotalNotes={parentAnecdotal}
                invoices={parentInvoices}
                messages={parentScopedMessages}
                events={parentScopedEvents}
                announcements={parentScopedAnnouncements}
                onSendMessage={handleSendParentMessage}
                onUpdateRsvp={handleUpdateRsvp}
                onCompleteOnlinePayment={handleCompleteOnlinePayment}
                onOpenSettings={
                  canAccessSection(demoRole, 'pengaturan')
                    ? () => handleSelectSection('pengaturan')
                    : undefined
                }
              />
            )}

            {activeSection === 'ailsa' && (
              <AilsaView
                demoMode={demoMode}
                demoRole={demoRole}
                branchName={activeBranchName}
                workspaceId={activeWorkspaceId || 'demo-sandbox'}
                knowledgeBase={knowledgeBase}
                llmConfig={llmConfig}
                onAddKnowledge={handleAddKnowledge}
                onApproveKnowledge={handleApproveKnowledge}
                onDeactivateKnowledge={handleDeactivateKnowledge}
                onOpenSettings={
                  canAccessSection(demoRole, 'pengaturan')
                    ? () => handleSelectSection('pengaturan')
                    : undefined
                }
              />
            )}

            {activeSection === 'pengaturan' && (
              <SettingsView
                demoMode={demoMode}
                onToggleDemoMode={handleToggleDemoMode}
                demoRole={demoRole}
                branches={branches}
                branchFeatureToggles={branchFeatureToggles}
                branchStampConfigs={branchStampConfigs}
                llmConfig={llmConfig}
                serverGeminiEnvAvailable={serverGeminiEnvAvailable}
                userEmail={authUser?.email || ''}
                onToggleBranchExtraFeature={handleToggleBranchExtraFeature}
                onSaveManualPaymentInstruction={handleSaveManualPaymentInstruction}
                onSaveBranchStampConfig={handleSaveBranchStampConfig}
                onSaveLlmConfig={handleSaveLlmConfig}
                onResetWorkspaceData={handleResetWorkspaceData}
                onTestPermissionEnforcement={handleTestPermissionEnforcement}
              />
            )}

            {/* 20 Standalone PRD v2.0 Modules */}
            {activeSection === 'bahan-ajar' && (
              <BahanAjarView
                demoRole={demoRole}
                materials={materials}
                onAddMaterial={handleAddMaterial}
              />
            )}

            {activeSection === 'anekdotal' && (
              <AnekdotalView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                branches={branches}
                childrenList={roleScopedChildren}
                anecdotalNotes={roleScopedAnecdotalNotes}
                actorName={currentPersona.userName}
                onAddAnecdotal={handleAddAnecdotal}
              />
            )}

            {activeSection === 'minat-bakat' && (
              <MinatBakatView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                branches={branches}
                childrenList={roleScopedChildren}
                observations={roleScopedTalents}
                actorName={currentPersona.userName}
                onAddObservation={handleAddTalentObservation}
              />
            )}

            {activeSection === 'skrining' && (
              <SkriningView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                childrenList={roleScopedChildren}
                screenings={roleScopedScreenings}
                actorName={currentPersona.userName}
                onSaveScreening={handleSaveScreening}
              />
            )}

            {activeSection === 'rapor' && (
              <RaporView
                demoMode={demoMode}
                organizationName={organizationName}
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                branches={branches}
                branchStampConfigs={branchStampConfigs}
                childrenList={roleScopedChildren}
                reports={roleScopedReports}
                anecdotalNotes={roleScopedAnecdotalNotes}
                screenings={roleScopedScreenings}
                reportCards={roleScopedReportCards}
                actorName={currentPersona.userName}
                onSaveReportCard={handleSaveReportCard}
              />
            )}

            {activeSection === 'absensi' && (
              <AbsensiView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                branches={branches}
                childrenList={roleScopedChildren}
                staffList={staffList}
                onToggleChildAttendance={handleToggleAttendance}
                onToggleStaffAttendance={handleToggleStaffAttendance}
              />
            )}

            {activeSection === 'kalender' && (
              <KalenderView
                activeBranchId={activeBranchId}
                branches={branches}
                events={events}
                leads={leads}
                onNavigate={handleSelectSection}
              />
            )}

            {activeSection === 'event' && (
              <EventView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                branches={branches}
                events={events}
                onSaveEvent={handleSaveEvent}
                onDeleteEvent={handleDeleteEvent}
              />
            )}

            {activeSection === 'komunikasi' && (
              <KomunikasiView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                branches={branches}
                childrenList={roleScopedChildren}
                messages={roleScopedMessages}
                announcements={announcements}
                actorName={currentPersona.userName}
                onSendSchoolMessage={handleSendSchoolMessage}
                onAddAnnouncement={handleAddAnnouncement}
              />
            )}

            {activeSection === 'surat' && (
              <SuratView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                branches={branches}
                childrenList={roleScopedChildren}
                letters={letters}
                onSaveLetter={handleSaveLetter}
              />
            )}

            {activeSection === 'peraturan' && (
              <PeraturanView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                branches={branches}
                rules={schoolRules}
                onAddRule={handleAddRule}
                onSyncRuleToAilsa={handleSyncRuleToAilsa}
              />
            )}

            {activeSection === 'masukan' && (
              <MasukanView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                branches={branches}
                childrenList={roleScopedChildren}
                feedbacks={feedbacks}
                actorName={currentPersona.userName}
                onSaveFeedback={handleSaveFeedback}
              />
            )}

            {activeSection === 'refleksi' && (
              <RefleksiView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                branches={branches}
                staffList={staffList}
                reflections={reflections}
                actorName={currentPersona.userName}
                onSaveReflection={handleSaveReflection}
              />
            )}

            {activeSection === 'papan-poin' && (
              <PapanPoinView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                branches={branches}
                childrenList={roleScopedChildren}
                pointAwards={roleScopedPoints}
                actorName={currentPersona.userName}
                onAddPointAward={handleAddPointAward}
              />
            )}

            {activeSection === 'portal-guru' && (
              <PortalGuruView
                demoRole={demoRole}
                assignedClasses={effectiveAssignedClasses}
                activeBranchId={activeBranchId}
                branches={branches}
                childrenList={roleScopedChildren}
                reports={roleScopedReports}
                anecdotalNotes={roleScopedAnecdotalNotes}
                reflections={reflections}
                staffList={staffList}
                actorName={currentPersona.userName}
                onNavigate={handleSelectSection}
                onCreateDailyReport={() => {
                  if (
                    !requirePermission(
                      PERMISSIONS.DAILY_REPORTS_WRITE,
                      'membuat draf Daily Report baru',
                      'Daily Reports'
                    )
                  ) {
                    return;
                  }
                  setOpenCreateReportTrigger(true);
                  handleSelectSection('daily-reports');
                }}
                onOpenChild={(childId) => {
                  handleOpenChildWithAudit(childId);
                  handleSelectSection('anak');
                }}
              />
            )}

            {activeSection === 'laporan' && (
              <LaporanView
                activeBranchId={activeBranchId}
                branches={branches}
                childrenList={childrenList}
                reports={reports}
                reportCards={reportCards}
                leads={leads}
                invoices={invoices}
                cashBook={cashBook}
                staffList={staffList}
                leaveRequests={leaveRequests}
              />
            )}

            {activeSection === 'investor' && (
              <InvestorView
                activeBranchId={activeBranchId}
                branches={branches}
                childrenList={childrenList}
                leads={leads}
                invoices={invoices}
                cashBook={cashBook}
              />
            )}

            {activeSection === 'cabang' && (
              <CabangView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                organizationName={organizationName}
                branches={branches}
                childrenList={childrenList}
                staffList={staffList}
                onSaveBranch={handleSaveBranch}
                onUpdateOrganizationName={handleUpdateOrganizationName}
                onSelectActiveBranch={(id) => {
                  handleChangeBranch(id);
                  const br = branches.find((b) => b.id === id);
                  if (br) showToast(`Filter cabang aktif diubah ke ${br.shortName}.`);
                }}
              />
            )}

            {activeSection === 'pengguna' && (
              <PenggunaView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                branches={branches}
                staffList={staffList}
                onSaveStaff={handleSaveStaff}
              />
            )}

            {activeSection === 'audit' && (
              <AuditView
                activeBranchId={activeBranchId}
                branches={branches}
                auditLogs={auditLogs}
              />
            )}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </AppShell>

      {/* Operational Mode 6-Step Sequential Onboarding Wizard */}
      <AnimatePresence>
        {effectiveOnboardingWizardOpen && (
          <OnboardingWizard
            open={effectiveOnboardingWizardOpen}
            setupState={realData.onboardingSetup}
            initialStep={
              onboardingRequestedStep ||
              getHighestUnlockedStep(realData.onboardingSetup.completedSteps)
            }
            officialFeesKbStatus={officialFeesKbStatus}
            onSaveStep1={handleSaveOnboardingStep1}
            onSaveStep2={handleSaveOnboardingStep2}
            onSaveStep3={handleSaveOnboardingStep3}
            onSaveStep4={handleSaveOnboardingStep4}
            onSaveStep5={handleSaveOnboardingStep5}
            onCompleteOnboarding={handleCompleteOnboarding}
            onPauseForLater={handlePauseOnboarding}
          />
        )}
      </AnimatePresence>

      {/* Immediate Action Feedback Toast (Success or RBAC Error) */}
      <AnimatePresence>
        {toast && (
          <motion.div
            role={toast.tone === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className={
              toast.tone === 'error'
                ? 'fixed bottom-5 right-5 z-50 flex max-w-md items-center gap-3 rounded-2xl border border-[#F3B7B2] bg-[#8C1D18] px-4 py-3.5 text-sm font-medium text-white shadow-[0_14px_34px_rgba(140,29,24,0.32)]'
                : 'fixed bottom-5 right-5 z-50 flex max-w-md items-center gap-3 rounded-2xl border border-[#BCE9D7] bg-[#16233F] px-4 py-3.5 text-sm font-medium text-white shadow-[0_14px_34px_rgba(22,35,63,0.28)]'
            }
          >
            {toast.tone === 'error' ? (
              <ShieldAlert className="h-5 w-5 shrink-0 text-[#FDECEA]" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#BCE9D7]" />
            )}
            <span className="leading-snug">{toast.message}</span>
            <button
              type="button"
              aria-label="Tutup pemberitahuan"
              onClick={() => setToast(null)}
              className="ml-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/80 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function BalitaCenterApp(props: BalitaCenterAppProps = {}) {
  return (
    <ErrorBoundary>
      <BalitaCenterWorkspace {...props} />
    </ErrorBoundary>
  );
}
