'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { CheckCircle2, Loader2, ShieldAlert, X } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { ErrorBoundary } from '@/components/error-boundary';
import { LoginScreen } from '@/components/login-screen';
import type { VerifiedOnlineSettlement } from '@/components/online-payment-modal';
import { DashboardView } from '@/components/modules/dashboard-view';
import { ChildrenView } from '@/components/modules/children-view';
import { AdmissionView } from '@/components/modules/admission-view';
import {
  DailyReportsView,
  type SaveReportResult,
} from '@/components/modules/daily-reports-view';
import { AcademicView } from '@/components/modules/academic-view';
import {
  FinanceView,
  type CashBookDraftInput,
} from '@/components/modules/finance-view';
import { HrView } from '@/components/modules/hr-view';
import { BalitaConnectView } from '@/components/modules/balita-connect-view';
import { AilsaView } from '@/components/modules/ailsa-view';
import {
  SettingsView,
  type SaveLlmConfigInput,
} from '@/components/modules/settings-view';
import { BahanAjarView } from '@/components/modules/bahan-ajar-view';
import { AnekdotalView } from '@/components/modules/anekdotal-view';
import { MinatBakatView } from '@/components/modules/minat-bakat-view';
import { SkriningView } from '@/components/modules/skrining-view';
import { RaporView } from '@/components/modules/rapor-view';
import { AbsensiView } from '@/components/modules/absensi-view';
import { KalenderView } from '@/components/modules/kalender-view';
import { EventView } from '@/components/modules/event-view';
import { KomunikasiView } from '@/components/modules/komunikasi-view';
import { SuratView } from '@/components/modules/surat-view';
import { PeraturanView } from '@/components/modules/peraturan-view';
import { MasukanView } from '@/components/modules/masukan-view';
import { RefleksiView } from '@/components/modules/refleksi-view';
import { PapanPoinView } from '@/components/modules/papan-poin-view';
import { PortalGuruView } from '@/components/modules/portal-guru-view';
import { LaporanView } from '@/components/modules/laporan-view';
import { InvestorView } from '@/components/modules/investor-view';
import { CabangView } from '@/components/modules/cabang-view';
import { PenggunaView } from '@/components/modules/pengguna-view';
import { AuditView } from '@/components/modules/audit-view';
import { auth, testConnection } from '@/lib/firebase';
import {
  canAccessSection,
  canViewAllBranches,
  createPrimarySuperAdminStaff,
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
  subscribeWorkspace,
  updateChildAttendanceInDb,
  updateEventRsvpInDb,
  updateLeadStageInDb,
  updateLeaveStatusInDb,
  updateWorkspaceSettingsInDb,
  type ModuleDataKey,
} from '@/lib/firestore-store';
import { buildAuditDiffEntryServer } from '@/lib/server-rules';
import { LLM_PROVIDER_PRESETS } from '@/lib/llm-presets';
import {
  INITIAL_ANECDOTAL_NOTES,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_BRANCHES,
  INITIAL_CASHBOOK,
  INITIAL_CHILDREN,
  INITIAL_EVENTS,
  INITIAL_INVOICES,
  INITIAL_KNOWLEDGE_BASE,
  INITIAL_LEADS,
  INITIAL_LEAVE_REQUESTS,
  INITIAL_MATERIALS,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORGANIZATION,
  INITIAL_REPORTS,
  INITIAL_SCREENINGS,
  INITIAL_STAFF,
} from '@/lib/seed-data';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_LETTERS,
  INITIAL_PARENT_FEEDBACKS,
  INITIAL_POINT_AWARDS,
  INITIAL_REPORT_CARDS,
  INITIAL_SCHOOL_RULES,
  INITIAL_TALENT_OBSERVATIONS,
  INITIAL_TEACHER_REFLECTIONS,
} from '@/lib/extended-seed-data';
import type {
  AdmissionLead,
  AnecdotalNote,
  AuditLogEntry,
  Branch,
  CashBookEntry,
  Child,
  ClassPointAward,
  DailyReport,
  DemoRole,
  DevelopmentalScreening,
  Invoice,
  KnowledgeEntry,
  LeadStage,
  LeaveRequest,
  NavSectionId,
  NotificationItem,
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
  };
}

function createDemoSeedWorkspaceData(): WorkspaceDataBundle {
  return {
    organizationName: INITIAL_ORGANIZATION.name,
    childrenList: [...INITIAL_CHILDREN],
    leads: [...INITIAL_LEADS],
    reports: [...INITIAL_REPORTS],
    invoices: [...INITIAL_INVOICES],
    cashBook: [...INITIAL_CASHBOOK],
    anecdotalNotes: [...INITIAL_ANECDOTAL_NOTES],
    leaveRequests: [...INITIAL_LEAVE_REQUESTS],
    parentMessages: [...INITIAL_MESSAGES],
    events: [...INITIAL_EVENTS],
    knowledgeBase: [...INITIAL_KNOWLEDGE_BASE],
    notifications: [...INITIAL_NOTIFICATIONS],
    branches: [...INITIAL_BRANCHES],
    staffList: [createPrimarySuperAdminStaff('Super Admin', 'tanadityaz@gmail.com'), ...INITIAL_STAFF],
    materials: [...INITIAL_MATERIALS],
    screenings: [...INITIAL_SCREENINGS],
    announcements: [...INITIAL_ANNOUNCEMENTS],
    talentObservations: [...INITIAL_TALENT_OBSERVATIONS],
    reportCards: [...INITIAL_REPORT_CARDS],
    letters: [...INITIAL_LETTERS],
    schoolRules: [...INITIAL_SCHOOL_RULES],
    feedbacks: [...INITIAL_PARENT_FEEDBACKS],
    reflections: [...INITIAL_TEACHER_REFLECTIONS],
    pointAwards: [...INITIAL_POINT_AWARDS],
    auditLogs: [...INITIAL_AUDIT_LOGS],
  };
}

function BalitaCenterWorkspace() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  // Strict Data Honesty: Mode Demo starts OFF by default; operational mode starts completely empty.
  const [demoMode, setDemoMode] = useState<boolean>(false);
  const [demoRole, setDemoRole] = useState<DemoRole>('super_admin');
  const explicitLoginRoleRef = useRef(false);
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

  const activeData = useMemo<WorkspaceDataBundle>(
    () => (demoMode ? demoData ?? createDemoSeedWorkspaceData() : realData),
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
  } = activeData;

  const currentPersona = useMemo(() => {
    const base = ROLE_SPECS[demoRole];
    if (demoRole === 'super_admin' && isSuperAdminEmail(authUser?.email)) {
      return {
        ...base,
        userName: authUser?.displayName?.trim() || 'Super Admin',
      };
    }
    return base;
  }, [demoRole, authUser]);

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
        setWorkspaceReady(false);
        setRealData(createEmptyWorkspaceData());
        setDemoMode(false);
        explicitLoginRoleRef.current = false;
        setDemoRole('super_admin');
      } else if (isSuperAdminEmail(user.email) && !explicitLoginRoleRef.current) {
        setDemoRole('super_admin');
        setActiveBranchId('all');
        setActiveSection('dasbor');
      }
    });
    return () => unsubAuth();
  }, []);

  // Initialize clean empty operational workspace & attach live Firestore onSnapshot listeners
  useEffect(() => {
    if (!authReady || !authUser) return;

    let unsubWorkspace: (() => void) | null = null;
    let unsubModuleData: (() => void) | null = null;
    let cancelled = false;

    const init = async () => {
      try {
        await ensureWorkspaceInitialized(authUser);
        if (cancelled) return;

        unsubWorkspace = subscribeWorkspace(
          authUser.uid,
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
              const persistedDemo = Boolean(ws.demoMode);
              setDemoMode(persistedDemo);
              if (persistedDemo) {
                setDemoData((prev) => prev ?? createDemoSeedWorkspaceData());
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
          authUser.uid,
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
          (err) => setFatalError(err)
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
  }, [authReady, authUser]);

  useEffect(() => {
    if (!authReady || !authUser) return;
    let active = true;
    const syncVault = async () => {
      try {
        const res = await fetch(
          `/api/ailsa/llm-config?workspaceId=${encodeURIComponent(authUser.uid)}`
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
  }, [authReady, authUser]);

  const activeBranchObj = useMemo(
    () => branches.find((b) => b.id === activeBranchId) || null,
    [branches, activeBranchId]
  );

  const activeBranchName =
    activeBranchObj?.name ||
    (branches.length === 1 ? branches[0].name : organizationName || 'Balita Center');

  // Strictly isolated data slice for Balita Connect (NEVER falls back to seed data when Mode Demo is OFF)
  const parentChild = useMemo<Child | null>(() => {
    if (childrenList.length === 0) return null;
    return (
      childrenList.find((c) => c.id === PARENT_DEMO_CHILD_ID) ||
      childrenList[0] ||
      null
    );
  }, [childrenList]);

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

  if (fatalError) {
    throw fatalError;
  }

  const updateDemoSandbox = (
    updater: (prev: WorkspaceDataBundle) => WorkspaceDataBundle
  ) => {
    setDemoData((prev) => updater(prev ?? createDemoSeedWorkspaceData()));
  };

  const runDbAction = async (
    action: () => Promise<void>,
    successMsg?: string
  ) => {
    if (!authUser) return;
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
    if (!authUser) return;
    void runDbAction(
      () => saveModuleDataInDb(authUser.uid, key, nextItems as unknown[]),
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
    if (persistStandalone && authUser) {
      void saveAuditLogInDb(authUser.uid, fullEntry).catch(() => {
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

  const handleToggleDemoMode = (next: boolean) => {
    setSelectedChildId(null);
    if (next) {
      setDemoData((prev) => prev ?? createDemoSeedWorkspaceData());
      setDemoMode(true);
      setActiveBranchId(
        canViewAllBranches(demoRole) ? 'all' : INITIAL_BRANCHES[0]?.id || 'cabang-malang'
      );
      if (authUser) {
        void updateWorkspaceSettingsInDb(authUser.uid, { demoMode: true });
      }
      showToast(
        'Mode Demo dinyalakan: data contoh aktif dan terpisah dari data operasional.'
      );
    } else {
      setDemoMode(false);
      setActiveBranchId(
        canViewAllBranches(demoRole) || realData.branches.length === 0
          ? 'all'
          : realData.branches[0].id
      );
      if (authUser) {
        void updateWorkspaceSettingsInDb(authUser.uid, { demoMode: false });
      }
      showToast(
        'Mode Demo dimatikan: kembali ke ruang kerja operasional Cloud Firestore.'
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
    if (nextBranchId === 'all' && !canViewAllBranches(demoRole)) {
      showToast(
        `Akses ditolak: peran ${currentPersona.label} hanya dapat mengakses satu cabang.`,
        'error'
      );
      return;
    }
    setActiveBranchId(nextBranchId);
    if (authUser && nextBranchId !== 'all') {
      void updateWorkspaceSettingsInDb(authUser.uid, {
        activeBranchId: nextBranchId,
      });
    }
  };

  const handleSaveLlmConfig = async (
    input: SaveLlmConfigInput
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!authUser) {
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
          workspaceId: authUser.uid,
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

      await runDbAction(
        () =>
          updateWorkspaceSettingsInDb(authUser.uid, {
            ailsaProvider: savedConfig.provider,
            llmBaseUrl: savedConfig.baseUrl,
            llmModel: savedConfig.model,
            llmKeyMasked: savedConfig.apiKeyMasked,
            llmHasCustomKey: savedConfig.hasCustomKey,
          }),
        `Kartu Kunci LLM diperbarui ke ${LLM_PROVIDER_PRESETS[savedConfig.provider].label} (${savedConfig.model}).`
      );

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
    setSelectedChildId(childId);
    const child = childrenList.find((c) => c.id === childId);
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
    if (!authUser) return;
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
          () => saveChildInDb(authUser.uid, newChild, auditEntry),
          `Data anak ${newChild.fullName} tersimpan ke Cloud Firestore beserta Jejak Audit.`
        );
      }
    })();
  };

  const handleToggleAttendance = (
    childId: string,
    nextStatus: 'Hadir' | 'Izin' | 'Sakit'
  ) => {
    if (!authUser) return;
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
          () => updateChildAttendanceInDb(authUser.uid, childId, nextStatus, auditEntry),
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
    if (!authUser) return;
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
        () => updateLeadStageInDb(authUser.uid, leadId, nextStage),
        'Tahap lead admission tersimpan di Cloud Firestore.'
      );
    }
  };

  const handleAddLead = (lead: AdmissionLead) => {
    if (!authUser) return;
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
        () => saveLeadInDb(authUser.uid, lead),
        `Lead baru untuk ${lead.childName} masuk ke kolom Lead Baru.`
      );
    }
  };

  const handleConvertLeadToChild = (lead: AdmissionLead) => {
    if (!authUser) return;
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
          () => convertLeadToChildInDb(authUser.uid, lead.id, converted, auditEntry),
          `${lead.childName} resmi dikonversi menjadi Data Anak aktif di kelas ${lead.targetProgram}.`
        );
      }
    })();
  };

  const handleSaveReport = async (
    updated: DailyReport,
    message: string
  ): Promise<SaveReportResult> => {
    if (!authUser) {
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
            () => saveReportInDb(authUser.uid, validatedReport, auditEntry),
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
        () => saveReportInDb(authUser.uid, updated, auditEntry),
        message
      );
    }
    return { ok: true, report: updated };
  };

  const handleConfirmPayment = async (
    invoiceId: string
  ): Promise<{ ok: boolean; settledInvoice?: Invoice; error?: string }> => {
    if (!authUser) {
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
              authUser.uid,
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
    if (!authUser) return;
    const target = invoices.find((i) => i.id === settlement.invoiceId);
    if (!target || target.status === 'lunas') return;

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
          authUser.uid,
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
    if (!authUser) return;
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
          () => createBulkInvoicesInDb(authUser.uid, newInvoices, auditEntry),
          `${newInvoices.length} tagihan SPP massal untuk kelas ${program} (${period}) berhasil diterbitkan ke Cloud Firestore.`
        );
      }
    })();
  };

  const handleAddCashBookEntry = async (
    draft: CashBookDraftInput
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!authUser) {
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
          () => saveCashBookEntryInDb(authUser.uid, validatedEntry, auditEntry),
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
    if (!authUser) return;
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
        () => updateLeaveStatusInDb(authUser.uid, leaveId, status),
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
    if (!authUser) return;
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
    if (demoMode) {
      updateDemoSandbox((prev) => ({
        ...prev,
        anecdotalNotes: [note, ...prev.anecdotalNotes],
      }));
      showToast('Catatan anekdotal observasi disimpan (Mode Demo).');
    } else {
      void runDbAction(
        () => saveAnecdotalNoteInDb(authUser.uid, note),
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
    if (!authUser || !parentChild) return;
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
        () => saveParentMessageInDb(authUser.uid, nextMsg),
        `Pesan terkirim ke guru kelas ${parentChild.program}.`
      );
    }
  };

  const handleSendSchoolMessage = (childId: string, text: string) => {
    if (!authUser) return;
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
        () => saveParentMessageInDb(authUser.uid, nextMsg),
        `Balasan terkirim ke wali ${child?.fullName || 'anak'} dan tampil di Balita Connect.`
      );
    }
  };

  const handleUpdateRsvp = (
    eventId: string,
    rsvpStatus: 'hadir' | 'tidak_hadir'
  ) => {
    if (!authUser) return;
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
        () => updateEventRsvpInDb(authUser.uid, eventId, rsvpStatus),
        rsvpStatus === 'hadir'
          ? 'Konfirmasi kehadiran (RSVP Hadir) tercatat.'
          : 'Status RSVP diperbarui menjadi Berhalangan.'
      );
    }
  };

  const handleSaveEvent = (ev: SchoolEvent) => {
    if (!authUser) return;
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
        () => saveEventInDb(authUser.uid, ev),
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
    if (!authUser) return;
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
        () => deleteEventInDb(authUser.uid, eventId),
        `Event "${ev?.title || ''}" berhasil dihapus.`
      );
    }
  };

  const handleAddKnowledge = (entry: KnowledgeEntry) => {
    if (!authUser) return;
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
        () => saveKnowledgeEntryInDb(authUser.uid, pendingEntry),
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
    if (!authUser) return;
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
            authUser.uid,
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
    if (!authUser) return;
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
        () => setKnowledgePendingInDb(authUser.uid, entryId),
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
    if (!authUser) return;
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
        await saveKnowledgeEntryInDb(authUser.uid, kbEntry);
        await saveModuleDataInDb(authUser.uid, 'rules', nextRules);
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
    if (authUser) {
      void runDbAction(
        () =>
          updateWorkspaceSettingsInDb(authUser.uid, {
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
        isNew ? `menambah akun staf (${member.name})` : `memperbarui akun staf (${member.name})`,
        'Pengguna',
        member.branchId
      )
    ) {
      return;
    }
    const existingTarget = !isNew
      ? staffList.find((s) => s.id === member.id)
      : undefined;
    const isProtectedSuperAdmin =
      isSuperAdminEmail(member.email) || isSuperAdminEmail(existingTarget?.email);
    if (
      isProtectedSuperAdmin &&
      (member.rbacKey !== 'super_admin' || member.active === false)
    ) {
      showToast(
        'Akun Super Admin utama (tanadityaz@gmail.com) terproteksi dan tidak dapat diturunkan perannya atau dinonaktifkan.',
        'error'
      );
      return;
    }
    const next = isNew
      ? [...staffList, member]
      : staffList.map((s) => (s.id === member.id ? member : s));
    persistModuleBucket(
      'staffUsers',
      'staffList',
      next,
      isNew
        ? `Akun staf ${member.name} (${member.roleLabel}) berhasil dibuat.`
        : `Akun staf ${member.name} berhasil diperbarui.`
    );
    recordAuditLog({
      branchId: member.branchId,
      module: 'Pengguna',
      action: isNew ? 'Buat' : 'Ubah',
      targetLabel: `${member.name} · ${member.roleLabel}`,
      detail: `Email ${member.email}, status ${member.active === false ? 'Nonaktif' : 'Aktif'}.`,
      isChildDataAccess: false,
    });
  };

  const handleResetWorkspaceData = async () => {
    if (demoMode) {
      setDemoData(createDemoSeedWorkspaceData());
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
      setRealData(createEmptyWorkspaceData());
      setActiveBranchId('all');
    }, 'Seluruh data operasional berhasil dikosongkan ke kondisi nol.');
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
    try {
      await signOut(auth);
      showToast('Anda telah keluar dari akun Google.');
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
  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFF9F0] p-6">
        <div className="flex items-center gap-3 rounded-2xl border border-[#E6EAF2] bg-white px-6 py-4 text-sm font-medium text-[#16233F]">
          <Loader2 className="h-5 w-5 animate-spin text-[#173FAD]" />
          <span>Memeriksa sesi autentikasi Balita Center...</span>
        </div>
      </div>
    );
  }

  // Real Google OAuth 2.0 Login Screen with 10-Role PRD Selector
  if (!authUser) {
    return (
      <LoginScreen
        selectedRole={demoRole}
        onSelectRole={(role) => {
          explicitLoginRoleRef.current = true;
          applyRoleContext(role, true);
        }}
      />
    );
  }

  // Loading state while bootstrapping Cloud Firestore workspace on first login
  if (!workspaceReady) {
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
        branches={branches}
        activeBranchId={activeBranchId}
        onChangeBranch={handleChangeBranch}
        notifications={notifications}
        onClickNotification={handleClickNotification}
        onMarkAllRead={handleMarkAllRead}
        childrenList={
          demoRole === 'orang_tua'
            ? parentChild
              ? [parentChild]
              : []
            : childrenList
        }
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
        authUserEmail={authUser.email || undefined}
        authUserDisplayName={authUser.displayName || undefined}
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
                activeBranchId={activeBranchId}
                branches={branches}
                childrenList={childrenList}
                reports={reports}
                invoices={invoices}
                leads={leads}
                leaveRequests={leaveRequests}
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
                childrenList={childrenList}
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
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                reports={reports}
                childrenList={childrenList}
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
                anecdotalNotes={anecdotalNotes}
                screenings={screenings}
                childrenList={childrenList}
                onAddAnecdotal={handleAddAnecdotal}
              />
            )}

            {activeSection === 'keuangan' && (
              <FinanceView
                activeBranchId={activeBranchId}
                branches={branches}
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
                childData={parentChild}
                publishedReports={parentPublishedReports}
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
                workspaceId={authUser.uid}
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
                llmConfig={llmConfig}
                serverGeminiEnvAvailable={serverGeminiEnvAvailable}
                userEmail={authUser.email || ''}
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
                childrenList={childrenList}
                anecdotalNotes={anecdotalNotes}
                actorName={currentPersona.userName}
                onAddAnecdotal={handleAddAnecdotal}
              />
            )}

            {activeSection === 'minat-bakat' && (
              <MinatBakatView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                branches={branches}
                childrenList={childrenList}
                observations={talentObservations}
                actorName={currentPersona.userName}
                onAddObservation={handleAddTalentObservation}
              />
            )}

            {activeSection === 'skrining' && (
              <SkriningView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                childrenList={childrenList}
                screenings={screenings}
                actorName={currentPersona.userName}
                onSaveScreening={handleSaveScreening}
              />
            )}

            {activeSection === 'rapor' && (
              <RaporView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                branches={branches}
                childrenList={childrenList}
                reports={reports}
                anecdotalNotes={anecdotalNotes}
                screenings={screenings}
                reportCards={reportCards}
                actorName={currentPersona.userName}
                onSaveReportCard={handleSaveReportCard}
              />
            )}

            {activeSection === 'absensi' && (
              <AbsensiView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                branches={branches}
                childrenList={childrenList}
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
                childrenList={childrenList}
                messages={parentMessages}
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
                childrenList={childrenList}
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
                childrenList={childrenList}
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
                childrenList={childrenList}
                pointAwards={pointAwards}
                actorName={currentPersona.userName}
                onAddPointAward={handleAddPointAward}
              />
            )}

            {activeSection === 'portal-guru' && (
              <PortalGuruView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                branches={branches}
                childrenList={childrenList}
                reports={reports}
                anecdotalNotes={anecdotalNotes}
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

export function BalitaCenterApp() {
  return (
    <ErrorBoundary>
      <BalitaCenterWorkspace />
    </ErrorBoundary>
  );
}
