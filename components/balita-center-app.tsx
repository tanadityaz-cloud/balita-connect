'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import { AppShell, NAV_ITEMS } from '@/components/app-shell';
import { ErrorBoundary } from '@/components/error-boundary';
import { LoginScreen } from '@/components/login-screen';
import type { VerifiedOnlineSettlement } from '@/components/online-payment-modal';
import { DashboardView } from '@/components/modules/dashboard-view';
import { ChildrenView } from '@/components/modules/children-view';
import { AdmissionView } from '@/components/modules/admission-view';
import { DailyReportsView } from '@/components/modules/daily-reports-view';
import { AcademicView } from '@/components/modules/academic-view';
import { FinanceView } from '@/components/modules/finance-view';
import { HrView } from '@/components/modules/hr-view';
import { BalitaConnectView } from '@/components/modules/balita-connect-view';
import { AilsaView } from '@/components/modules/ailsa-view';
import {
  SettingsView,
  type LlmProviderOption,
} from '@/components/modules/settings-view';
import { auth, testConnection } from '@/lib/firebase';
import {
  approveKnowledgeInDb,
  convertLeadToChildInDb,
  createBulkInvoicesInDb,
  ensureWorkspaceSeeded,
  resetWorkspaceSeedData,
  saveAnecdotalNoteInDb,
  saveCashBookEntryInDb,
  saveChildInDb,
  saveLeadInDb,
  saveParentMessageInDb,
  saveReportInDb,
  settleInvoiceAndCashBookInDb,
  subscribeWorkspace,
  updateChildAttendanceInDb,
  updateEventRsvpInDb,
  updateLeadStageInDb,
  updateLeaveStatusInDb,
  updateWorkspaceSettingsInDb,
} from '@/lib/firestore-store';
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
  INITIAL_REPORTS,
  INITIAL_SCREENINGS,
  INITIAL_STAFF,
} from '@/lib/seed-data';
import type {
  AdmissionLead,
  AnecdotalNote,
  CashBookEntry,
  Child,
  DailyReport,
  DemoRole,
  Invoice,
  KnowledgeEntry,
  LeadStage,
  LeaveRequest,
  NavSectionId,
  NotificationItem,
  ParentMessage,
  ProgramLevel,
  SchoolEvent,
} from '@/lib/types';

const PAGE_TITLES: Record<NavSectionId, string> = {
  dasbor: 'Dasbor Operasional',
  anak: 'Data Anak & Profil',
  admission: 'Admission & Pipeline',
  'daily-reports': 'Daily Reports',
  akademik: 'Akademik & Kurikulum Montessori',
  keuangan: 'Keuangan, SPP & Buku Kas',
  sdm: 'SDM, Cuti & Payroll',
  'balita-connect': 'Balita Connect · Portal Orang Tua',
  ailsa: 'Ailsa · Agen WhatsApp AI',
  pengaturan: 'Pengaturan & RBAC',
};

const PARENT_DEMO_CHILD_ID = 'anak-1'; // Alya Putri Maharani

function BalitaCenterWorkspace() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [demoRole, setDemoRole] = useState<DemoRole>('kepala_sekolah');
  const [activeBranchId, setActiveBranchId] = useState<string>('cabang-malang');
  const [activeSection, setActiveSection] = useState<NavSectionId>('dasbor');
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
  const [openCreateReportTrigger, setOpenCreateReportTrigger] = useState(false);

  // Live Cloud Firestore state across all 10 modules
  const [childrenList, setChildrenList] = useState<Child[]>(INITIAL_CHILDREN);
  const [leads, setLeads] = useState<AdmissionLead[]>(INITIAL_LEADS);
  const [reports, setReports] = useState<DailyReport[]>(INITIAL_REPORTS);
  const [invoices, setInvoices] = useState<Invoice[]>(INITIAL_INVOICES);
  const [cashBook, setCashBook] = useState<CashBookEntry[]>(INITIAL_CASHBOOK);
  const [anecdotalNotes, setAnecdotalNotes] = useState<AnecdotalNote[]>(
    INITIAL_ANECDOTAL_NOTES
  );
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>(
    INITIAL_LEAVE_REQUESTS
  );
  const [parentMessages, setParentMessages] =
    useState<ParentMessage[]>(INITIAL_MESSAGES);
  const [events, setEvents] = useState<SchoolEvent[]>(INITIAL_EVENTS);
  const [knowledgeBase, setKnowledgeBase] = useState<KnowledgeEntry[]>(
    INITIAL_KNOWLEDGE_BASE
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS
  );
  const [ailsaProvider, setAilsaProvider] = useState<LlmProviderOption>('Gemini');

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 4500);
  };

  // Run connection check once and subscribe to real Firebase Auth state
  useEffect(() => {
    void testConnection();
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setWorkspaceReady(false);
      }
    });
    return () => unsubAuth();
  }, []);

  // Bootstrap workspace seed data if new user & attach live Firestore onSnapshot listeners
  useEffect(() => {
    if (!authReady || !authUser) return;

    let unsubWorkspace: (() => void) | null = null;
    let cancelled = false;

    const init = async () => {
      try {
        await ensureWorkspaceSeeded(authUser);
        if (cancelled) return;

        unsubWorkspace = subscribeWorkspace(
          authUser.uid,
          {
            onWorkspace: (ws) => {
              if (ws.ailsaProvider) {
                setAilsaProvider(ws.ailsaProvider);
              }
            },
            onChildren: setChildrenList,
            onLeads: setLeads,
            onReports: setReports,
            onInvoices: setInvoices,
            onCashBook: setCashBook,
            onAnecdotalNotes: setAnecdotalNotes,
            onLeaveRequests: setLeaveRequests,
            onParentMessages: setParentMessages,
            onEvents: setEvents,
            onKnowledgeBase: setKnowledgeBase,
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
    };
  }, [authReady, authUser]);

  if (fatalError) {
    throw fatalError;
  }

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

  const handleChangeRole = (nextRole: DemoRole) => {
    setDemoRole(nextRole);
    setSelectedChildId(null);

    if (nextRole === 'orang_tua') {
      setActiveSection('balita-connect');
      setActiveBranchId('cabang-malang');
      showToast('Masuk sebagai Orang Tua (Ibu Ratna Dewi · Wali Alya Putri Maharani).');
      return;
    }

    if (nextRole === 'owner') {
      setActiveBranchId('all');
    } else if (activeBranchId === 'all') {
      setActiveBranchId('cabang-malang');
    }

    const allowedSections = NAV_ITEMS.filter((i) =>
      i.allowedRoles.includes(nextRole)
    ).map((i) => i.id);

    if (!allowedSections.includes(activeSection)) {
      setActiveSection(allowedSections[0] || 'dasbor');
    }

    showToast(
      `Tampilan diubah ke peran ${
        nextRole === 'owner'
          ? 'Owner (Konsolidasi 3 Cabang)'
          : nextRole === 'kepala_sekolah'
          ? 'Kepala Sekolah'
          : nextRole === 'guru'
          ? 'Guru Kelas (Playgroup & Toddler)'
          : 'Staf Keuangan'
      }.`
    );
  };

  const handleChangeBranch = (nextBranchId: string) => {
    setActiveBranchId(nextBranchId);
    if (authUser && nextBranchId !== 'all') {
      void updateWorkspaceSettingsInDb(authUser.uid, {
        activeBranchId: nextBranchId,
      });
    }
  };

  const handleChangeProvider = (nextProvider: LlmProviderOption) => {
    setAilsaProvider(nextProvider);
    if (authUser) {
      void runDbAction(() =>
        updateWorkspaceSettingsInDb(authUser.uid, {
          ailsaProvider: nextProvider,
        })
      );
    }
  };

  const handleAddChild = (newChild: Child) => {
    if (!authUser) return;
    void runDbAction(
      () => saveChildInDb(authUser.uid, newChild),
      `Data anak ${newChild.fullName} tersimpan ke Cloud Firestore (kelas ${newChild.program}).`
    );
  };

  const handleToggleAttendance = (
    childId: string,
    nextStatus: 'Hadir' | 'Izin' | 'Sakit'
  ) => {
    if (!authUser) return;
    void runDbAction(
      () => updateChildAttendanceInDb(authUser.uid, childId, nextStatus),
      `Status kehadiran anak diperbarui menjadi ${nextStatus}.`
    );
  };

  const handleMoveLead = (leadId: string, nextStage: LeadStage) => {
    if (!authUser) return;
    void runDbAction(
      () => updateLeadStageInDb(authUser.uid, leadId, nextStage),
      'Tahap lead admission tersimpan di Cloud Firestore.'
    );
  };

  const handleAddLead = (lead: AdmissionLead) => {
    if (!authUser) return;
    void runDbAction(
      () => saveLeadInDb(authUser.uid, lead),
      `Lead baru untuk ${lead.childName} masuk ke kolom Lead Baru.`
    );
  };

  const handleConvertLeadToChild = (lead: AdmissionLead) => {
    if (!authUser) return;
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
        email: 'wali.baru@keluarga.contoh',
        nikMasked: '3573••••••••0088',
        occupation: 'Wiraswasta',
        address: 'Kota Malang (dikonversi dari Admission)',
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

    void runDbAction(
      () => convertLeadToChildInDb(authUser.uid, lead.id, converted),
      `${lead.childName} resmi dikonversi menjadi Data Anak aktif di kelas ${lead.targetProgram}.`
    );
  };

  const handleSaveReport = (updated: DailyReport, message: string) => {
    if (!authUser) return;
    void runDbAction(
      () => saveReportInDb(authUser.uid, updated),
      message
    );
  };

  const handleConfirmPayment = (invoiceId: string) => {
    if (!authUser) return;
    const target = invoices.find((i) => i.id === invoiceId);
    if (!target || target.status === 'lunas') return;

    const child = childrenList.find((c) => c.id === target.childId);
    const receiptNo = `KWT-${target.invoiceNumber.replace('INV-', '')}`;

    const newCashEntry: CashBookEntry = {
      id: `kas-${Date.now()}`,
      branchId: target.branchId,
      date: '2026-11-27',
      type: 'masuk',
      sourceType: 'tagihan',
      description: `Pelunasan SPP ${target.period} · ${child?.fullName || 'Siswa'} (${target.program})`,
      amount: target.amount,
      reference: receiptNo,
    };

    void runDbAction(
      () =>
        settleInvoiceAndCashBookInDb(
          authUser.uid,
          invoiceId,
          {
            paidAt: '2026-11-27',
            paymentMethod: target.paymentMethod || 'Konfirmasi Staf Keuangan',
            receiptNumber: receiptNo,
          },
          newCashEntry
        ),
      `Pembayaran ${child?.fullName || ''} dikonfirmasi Lunas, masuk ke Buku Kas, dan kwitansi siap diunduh.`
    );
  };

  const handleCompleteOnlinePayment = async (
    settlement: VerifiedOnlineSettlement
  ) => {
    if (!authUser) return;
    const target = invoices.find((i) => i.id === settlement.invoiceId);
    if (!target || target.status === 'lunas') return;

    const child = childrenList.find((c) => c.id === target.childId);
    const newCashEntry: CashBookEntry = {
      id: `kas-onl-${Date.now()}`,
      branchId: target.branchId,
      date: settlement.paidAt,
      type: 'masuk',
      sourceType: 'konfirmasi_online',
      description: `Pelunasan Online SPP ${target.period} · ${child?.fullName || 'Siswa'} (${target.program})`,
      amount: target.amount,
      reference: settlement.receiptNumber,
    };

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
          newCashEntry
        ),
      `Pembayaran online ${child?.fullName || ''} terverifikasi Lunas dan tercatat ke Buku Kas (sumber: konfirmasi_online).`
    );
  };

  const handleGenerateBulkSpp = (
    program: ProgramLevel,
    period: string,
    amount: number
  ) => {
    if (!authUser) return;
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

    void runDbAction(
      () => createBulkInvoicesInDb(authUser.uid, newInvoices),
      `${newInvoices.length} tagihan SPP massal untuk kelas ${program} (${period}) berhasil diterbitkan ke Cloud Firestore.`
    );
  };

  const handleDecideLeave = (
    leaveId: string,
    status: 'Disetujui' | 'Ditolak'
  ) => {
    if (!authUser) return;
    void runDbAction(
      () => updateLeaveStatusInDb(authUser.uid, leaveId, status),
      `Pengajuan cuti staf telah diubah menjadi ${status}.`
    );
  };

  const handlePostPayrollToCashBook = (totalAmount: number, branchId: string) => {
    if (!authUser) return;
    const entry: CashBookEntry = {
      id: `kas-pay-${Date.now()}`,
      branchId,
      date: '2026-11-27',
      type: 'keluar',
      sourceType: 'payroll',
      description: 'Pencatatan Payroll Staf Penuh · Periode November 2026',
      amount: totalAmount,
      reference: 'PAY-FULL-202611',
    };
    void runDbAction(
      () => saveCashBookEntryInDb(authUser.uid, entry),
      'Payroll bulanan berhasil dicatat ke Buku Kas (sumber: payroll).'
    );
  };

  const handleAddAnecdotal = (note: AnecdotalNote) => {
    if (!authUser) return;
    void runDbAction(
      () => saveAnecdotalNoteInDb(authUser.uid, note),
      'Catatan anekdotal observasi berhasil disimpan ke Cloud Firestore.'
    );
  };

  const handleSendParentMessage = (text: string) => {
    if (!authUser) return;
    const now = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const nextMsg: ParentMessage = {
      id: `msg-${Date.now()}`,
      childId: PARENT_DEMO_CHILD_ID,
      sender: 'orang_tua',
      senderName: 'Ibu Ratna Dewi Kusuma',
      timestamp: `27 Nov, ${now}`,
      text,
    };
    void runDbAction(
      () => saveParentMessageInDb(authUser.uid, nextMsg),
      'Pesan terkirim ke guru kelas Playgroup.'
    );
  };

  const handleUpdateRsvp = (
    eventId: string,
    rsvpStatus: 'hadir' | 'tidak_hadir'
  ) => {
    if (!authUser) return;
    void runDbAction(
      () => updateEventRsvpInDb(authUser.uid, eventId, rsvpStatus),
      rsvpStatus === 'hadir'
        ? 'Konfirmasi kehadiran (RSVP Hadir) tercatat.'
        : 'Status RSVP diperbarui menjadi Berhalangan.'
    );
  };

  const handleApproveKnowledge = (entryId: string) => {
    if (!authUser) return;
    void runDbAction(
      () =>
        approveKnowledgeInDb(
          authUser.uid,
          entryId,
          authUser.displayName || 'Ibu Rini Rahmawati, S.Pd'
        ),
      'Entri Bank Pengetahuan disetujui & aktif. Ailsa kini dapat mengutip informasi ini.'
    );
  };

  const handleResetWorkspaceData = async () => {
    if (!authUser) return;
    await runDbAction(
      () => resetWorkspaceSeedData(authUser),
      'Ruang kerja berhasil diatur ulang ke Data Contoh awal.'
    );
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      showToast('Anda telah keluar dari akun Google.');
    } catch {
      showToast('Gagal keluar dari sesi. Silakan muat ulang halaman.');
    }
  };

  const handleClickNotification = (notif: NotificationItem) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, unread: false } : n))
    );
    setActiveSection(notif.targetSection);
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  // Strictly isolated data slice for Balita Connect (ONLY Alya Putri Maharani!)
  const parentChild = useMemo(
    () =>
      childrenList.find((c) => c.id === PARENT_DEMO_CHILD_ID) ||
      childrenList[0] ||
      INITIAL_CHILDREN[0],
    [childrenList]
  );
  const parentPublishedReports = useMemo(
    () =>
      reports.filter(
        (r) => r.childId === parentChild.id && r.status === 'published'
      ),
    [reports, parentChild.id]
  );
  const parentInvoices = useMemo(
    () => invoices.filter((inv) => inv.childId === parentChild.id),
    [invoices, parentChild.id]
  );
  const parentAnecdotal = useMemo(
    () => anecdotalNotes.filter((a) => a.childId === parentChild.id),
    [anecdotalNotes, parentChild.id]
  );
  const parentScreening = useMemo(
    () => INITIAL_SCREENINGS.find((s) => s.childId === parentChild.id),
    [parentChild.id]
  );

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

  // Real Google OAuth 2.0 Login Screen when unauthenticated
  if (!authUser) {
    return <LoginScreen />;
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

  return (
    <>
      <AppShell
        activeSection={activeSection}
        onSelectSection={(sec) => {
          setActiveSection(sec);
          if (sec !== 'anak') setSelectedChildId(null);
        }}
        demoRole={demoRole}
        onChangeRole={handleChangeRole}
        branches={INITIAL_BRANCHES}
        activeBranchId={activeBranchId}
        onChangeBranch={handleChangeBranch}
        notifications={notifications}
        onClickNotification={handleClickNotification}
        onMarkAllRead={handleMarkAllRead}
        childrenList={childrenList}
        onSelectChildFromSearch={(childId) => {
          setSelectedChildId(childId);
          setActiveSection('anak');
        }}
        onLogoutToLogin={() => void handleLogout()}
        authUserEmail={authUser.email || undefined}
        pageTitle={PAGE_TITLES[activeSection]}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeSection}-${demoRole}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeSection === 'dasbor' && (
              <DashboardView
                demoRole={demoRole}
                activeBranchId={activeBranchId}
                branches={INITIAL_BRANCHES}
                childrenList={childrenList}
                reports={reports}
                invoices={invoices}
                leads={leads}
                leaveRequests={leaveRequests}
                onNavigate={setActiveSection}
                onCreateDailyReport={() => {
                  setOpenCreateReportTrigger(true);
                  setActiveSection('daily-reports');
                }}
                onOpenChild={(childId) => {
                  setSelectedChildId(childId);
                  setActiveSection('anak');
                }}
              />
            )}

            {activeSection === 'anak' && (
              <ChildrenView
                childrenList={childrenList}
                branches={INITIAL_BRANCHES}
                activeBranchId={activeBranchId}
                selectedChildId={selectedChildId}
                onSelectChild={setSelectedChildId}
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
                staffList={INITIAL_STAFF}
                materials={INITIAL_MATERIALS}
                openCreateDirectly={openCreateReportTrigger}
                onConsumeOpenCreate={() => setOpenCreateReportTrigger(false)}
                onSaveReport={handleSaveReport}
              />
            )}

            {activeSection === 'akademik' && (
              <AcademicView
                materials={INITIAL_MATERIALS}
                anecdotalNotes={anecdotalNotes}
                screenings={INITIAL_SCREENINGS}
                childrenList={childrenList}
                onAddAnecdotal={handleAddAnecdotal}
              />
            )}

            {activeSection === 'keuangan' && (
              <FinanceView
                activeBranchId={activeBranchId}
                branches={INITIAL_BRANCHES}
                invoices={invoices}
                cashBook={cashBook}
                childrenList={childrenList}
                onConfirmPayment={handleConfirmPayment}
                onCompleteOnlinePayment={handleCompleteOnlinePayment}
                onGenerateBulkSpp={handleGenerateBulkSpp}
              />
            )}

            {activeSection === 'sdm' && (
              <HrView
                activeBranchId={activeBranchId}
                branches={INITIAL_BRANCHES}
                staffList={INITIAL_STAFF}
                leaveRequests={leaveRequests}
                cashBook={cashBook}
                onDecideLeave={handleDecideLeave}
                onPostPayrollToCashBook={handlePostPayrollToCashBook}
              />
            )}

            {activeSection === 'balita-connect' && (
              <BalitaConnectView
                childData={parentChild}
                publishedReports={parentPublishedReports}
                screening={parentScreening}
                anecdotalNotes={parentAnecdotal}
                invoices={parentInvoices}
                messages={parentMessages}
                events={events}
                announcements={INITIAL_ANNOUNCEMENTS}
                onSendMessage={handleSendParentMessage}
                onUpdateRsvp={handleUpdateRsvp}
                onCompleteOnlinePayment={handleCompleteOnlinePayment}
              />
            )}

            {activeSection === 'ailsa' && (
              <AilsaView
                knowledgeBase={knowledgeBase}
                activeProvider={ailsaProvider}
                onApproveKnowledge={handleApproveKnowledge}
              />
            )}

            {activeSection === 'pengaturan' && (
              <SettingsView
                branches={INITIAL_BRANCHES}
                activeProvider={ailsaProvider}
                userEmail={authUser.email || ''}
                onChangeProvider={handleChangeProvider}
                onResetWorkspaceData={handleResetWorkspaceData}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </AppShell>

      {/* Immediate Action Feedback Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className="fixed bottom-5 right-5 z-50 flex max-w-md items-center gap-3 rounded-2xl border border-[#BCE9D7] bg-[#16233F] px-4 py-3.5 text-sm font-medium text-white shadow-[0_14px_34px_rgba(22,35,63,0.28)]"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#BCE9D7]" />
            <span className="leading-snug">{toast}</span>
            <button
              type="button"
              aria-label="Tutup pemberitahuan"
              onClick={() => setToast(null)}
              className="ml-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#C7D6F5] hover:bg-white/10"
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
