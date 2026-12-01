import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import {
  normalizeAccountEmail,
  type UserRoleAssignment,
} from '@/lib/account-access';
import { createPrimarySuperAdminStaff, isSuperAdminEmail } from '@/lib/rbac';
import type {
  AdmissionLead,
  AnecdotalNote,
  AuditLogEntry,
  CashBookEntry,
  Child,
  DailyReport,
  Invoice,
  KnowledgeEntry,
  LeadStage,
  LeaveRequest,
  ParentMessage,
  SchoolEvent,
  StaffMember,
} from '@/lib/types';

export type LlmProviderName =
  | 'Gemini'
  | 'DeepSeek'
  | 'Claude'
  | 'OpenAI'
  | 'Kustom';

export interface WorkspaceDoc {
  ownerUid: string;
  ownerEmail?: string;
  organizationName: string;
  activeBranchId: string;
  seeded: boolean;
  demoMode?: boolean;
  ailsaProvider: LlmProviderName;
  llmBaseUrl?: string;
  llmModel?: string;
  llmKeyMasked?: string;
  llmHasCustomKey?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

/** Strips undefined keys recursively so Firestore rules & SDK never receive undefined values. */
function cleanUndefined<T extends Record<string, unknown>>(obj: T): T {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      result[k] = v;
    }
  }
  return result as T;
}

function serializeChild(uid: string, child: Child) {
  return cleanUndefined({
    id: child.id,
    ownerUid: uid,
    branchId: child.branchId,
    fullName: child.fullName,
    nickname: child.nickname,
    gender: child.gender,
    birthDate: child.birthDate,
    ageLabel: child.ageLabel,
    program: child.program,
    status: child.status,
    attendanceToday: child.attendanceToday,
    enrolledDate: child.enrolledDate,
    guardian: child.guardian,
    health: child.health,
    documents: child.documents,
  });
}

function serializeLead(uid: string, lead: AdmissionLead) {
  return cleanUndefined({
    id: lead.id,
    ownerUid: uid,
    branchId: lead.branchId,
    childName: lead.childName,
    ageLabel: lead.ageLabel,
    targetProgram: lead.targetProgram,
    parentName: lead.parentName,
    parentPhone: lead.parentPhone,
    source: lead.source,
    stage: lead.stage,
    followupDate: lead.followupDate,
    notes: lead.notes,
    convertedChildId: lead.convertedChildId,
  });
}

function serializeReport(uid: string, report: DailyReport) {
  const hasStarredApparatus = report.activities.some(
    (a) => a.isStarred && a.apparatus.trim().length > 0
  );
  return cleanUndefined({
    id: report.id,
    ownerUid: uid,
    branchId: report.branchId,
    childId: report.childId,
    date: report.date,
    facilitatorId: report.facilitatorId,
    status: report.status,
    hasStarredApparatus,
    photoCount: report.photos.length,
    activities: report.activities,
    photos: report.photos,
    condition: report.condition,
    homeActivityId: report.homeActivityId,
    homeActivityTitle: report.homeActivityTitle,
    homeActivityGuide: report.homeActivityGuide,
    reviewerNote: report.reviewerNote,
    reviewedBy: report.reviewedBy,
    publishedAt: report.publishedAt,
  });
}

function serializeInvoice(uid: string, inv: Invoice) {
  return cleanUndefined({
    id: inv.id,
    ownerUid: uid,
    invoiceNumber: inv.invoiceNumber,
    branchId: inv.branchId,
    childId: inv.childId,
    program: inv.program,
    period: inv.period,
    amount: inv.amount,
    dueDate: inv.dueDate,
    status: inv.status,
    paidAt: inv.paidAt,
    paymentMethod: inv.paymentMethod,
    receiptNumber: inv.receiptNumber,
  });
}

function serializeCashBook(uid: string, entry: CashBookEntry) {
  return cleanUndefined({
    id: entry.id,
    ownerUid: uid,
    branchId: entry.branchId,
    date: entry.date,
    type: entry.type,
    sourceType: entry.sourceType,
    description: entry.description,
    amount: entry.amount,
    reference: entry.reference,
  });
}

function serializeAnecdotal(uid: string, note: AnecdotalNote) {
  return cleanUndefined({
    id: note.id,
    ownerUid: uid,
    branchId: note.branchId,
    childId: note.childId,
    date: note.date,
    context: note.context,
    observedBehavior: note.observedBehavior,
    teacherInterpretation: note.teacherInterpretation,
    paudAspect: note.paudAspect,
    authorName: note.authorName,
  });
}

function serializeLeave(uid: string, leave: LeaveRequest) {
  return cleanUndefined({
    id: leave.id,
    ownerUid: uid,
    branchId: leave.branchId,
    staffId: leave.staffId,
    type: leave.type,
    dateRange: leave.dateRange,
    days: leave.days,
    reason: leave.reason,
    status: leave.status,
  });
}

function serializeParentMessage(uid: string, msg: ParentMessage) {
  return cleanUndefined({
    id: msg.id,
    ownerUid: uid,
    childId: msg.childId,
    sender: msg.sender,
    senderName: msg.senderName,
    timestamp: msg.timestamp,
    text: msg.text,
  });
}

function serializeEvent(uid: string, ev: SchoolEvent) {
  return cleanUndefined({
    id: ev.id,
    ownerUid: uid,
    branchId: ev.branchId,
    title: ev.title,
    date: ev.date,
    time: ev.time,
    location: ev.location,
    description: ev.description,
    rsvpStatus: ev.rsvpStatus,
  });
}

function serializeKnowledge(uid: string, entry: KnowledgeEntry) {
  return cleanUndefined({
    id: entry.id,
    ownerUid: uid,
    title: entry.title,
    category: entry.category,
    status: entry.status,
    keywords: entry.keywords,
    content: entry.content,
    updatedAt: entry.updatedAt,
    approvedBy: entry.approvedBy,
  });
}

function serializeAuditLog(uid: string, entry: AuditLogEntry) {
  return cleanUndefined({
    id: entry.id,
    ownerUid: uid,
    branchId: (entry.branchId || 'all').slice(0, 64),
    timestamp: entry.timestamp.slice(0, 64),
    isoTimestamp: entry.isoTimestamp?.slice(0, 64),
    actorName: entry.actorName.slice(0, 120),
    actorRole: entry.actorRole.slice(0, 80),
    module: entry.module.slice(0, 60),
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId?.slice(0, 128),
    targetLabel: entry.targetLabel.slice(0, 180),
    detail: entry.detail.slice(0, 500),
    beforeSummary: entry.beforeSummary?.slice(0, 360),
    afterSummary: entry.afterSummary?.slice(0, 360),
    changes: entry.changes ? entry.changes.slice(0, 20) : undefined,
    isChildDataAccess: Boolean(entry.isChildDataAccess),
    verifiedByServer: entry.verifiedByServer,
  });
}

const WORKSPACE_SUBCOLLECTIONS = [
  'children',
  'leads',
  'reports',
  'invoices',
  'cashBook',
  'anecdotalNotes',
  'leaveRequests',
  'parentMessages',
  'events',
  'knowledgeBase',
  'moduleData',
] as const;

async function deleteAllWorkspaceSubcollections(uid: string): Promise<void> {
  const deleteBatch = writeBatch(db);
  let hasDeletions = false;
  for (const sub of WORKSPACE_SUBCOLLECTIONS) {
    const snap = await getDocs(collection(db, 'workspaces', uid, sub));
    snap.docs.forEach((d) => {
      deleteBatch.delete(d.ref);
      hasDeletions = true;
    });
  }
  if (hasDeletions) {
    await deleteBatch.commit();
  }
}

/**
 * Ensures the authenticated user's operational workspace exists in Cloud Firestore
 * WITHOUT writing any sample/seed records. Existing legacy auto-seeded workspaces
 * (where demoMode was never configured) are cleaned once so operational mode
 * starts strictly empty and honest.
 */
export async function getUserRoleAssignmentInDb(
  email: string
): Promise<UserRoleAssignment | null> {
  const normalized = normalizeAccountEmail(email);
  if (!normalized) return null;
  const path = `userRoles/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'userRoles', normalized));
    if (!snap.exists()) return null;
    return snap.data() as UserRoleAssignment;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

export function subscribeUserRoleAssignment(
  email: string,
  onAssignment: (assignment: UserRoleAssignment | null) => void,
  onError?: (err: Error) => void
): () => void {
  const normalized = normalizeAccountEmail(email);
  if (!normalized) return () => {};
  return onSnapshot(
    doc(db, 'userRoles', normalized),
    (snap) => {
      onAssignment(snap.exists() ? (snap.data() as UserRoleAssignment) : null);
    },
    (err) => {
      if (onError) {
        onError(
          err instanceof Error
            ? err
            : new Error(`Gagal membaca userRoles/${normalized}: ${String(err)}`)
        );
      }
    }
  );
}

export async function upsertUserRoleAssignmentInDb(
  assignment: UserRoleAssignment
): Promise<void> {
  const normalized = normalizeAccountEmail(assignment.email);
  if (!normalized) return;
  const path = `userRoles/${normalized}`;
  try {
    await setDoc(
      doc(db, 'userRoles', normalized),
      cleanUndefined({
        email: normalized,
        workspaceId: assignment.workspaceId,
        staffId: assignment.staffId.slice(0, 128),
        name: assignment.name.slice(0, 120),
        role: assignment.role,
        branchId: (assignment.branchId || 'all').slice(0, 64),
        assignedClasses: Array.isArray(assignment.assignedClasses)
          ? assignment.assignedClasses.slice(0, 10)
          : [],
        active: Boolean(assignment.active),
        invitedBy: assignment.invitedBy?.slice(0, 254),
        updatedAt: assignment.updatedAt || new Date().toISOString(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

async function ensureSuperAdminStaffInDb(user: User, workspaceId: string): Promise<void> {
  if (!isSuperAdminEmail(user.email)) return;
  const staffRef = doc(db, 'workspaces', workspaceId, 'moduleData', 'staffUsers');
  const nowIso = new Date().toISOString();
  const primaryRecord = createPrimarySuperAdminStaff(
    user.displayName,
    user.email || 'tanadityaz@gmail.com'
  );

  // Also ensure /userRoles/{email} exists for primary Super Admin
  await upsertUserRoleAssignmentInDb({
    email: primaryRecord.email,
    workspaceId,
    staffId: primaryRecord.id,
    name: primaryRecord.name,
    role: 'super_admin',
    branchId: 'all',
    assignedClasses: [],
    active: true,
    invitedBy: primaryRecord.email,
    updatedAt: nowIso,
  });

  const snap = await getDoc(staffRef);
  const existingItems: StaffMember[] =
    snap.exists() && Array.isArray(snap.data()?.items)
      ? (snap.data().items as StaffMember[])
      : [];

  const existingIdx = existingItems.findIndex(
    (item) => item.email?.trim().toLowerCase() === primaryRecord.email
  );

  if (existingIdx >= 0) {
    const existing = existingItems[existingIdx];
    if (
      existing.rbacKey === 'super_admin' &&
      existing.roleLabel === 'Super Admin' &&
      existing.active !== false
    ) {
      return;
    }
    const updated = existingItems.map((item, idx) =>
      idx === existingIdx
        ? {
            ...item,
            name: item.name || primaryRecord.name,
            roleLabel: 'Super Admin',
            rbacKey: 'super_admin',
            branchId: item.branchId || 'all',
            active: true,
          }
        : item
    );
    await setDoc(staffRef, {
      ownerUid: workspaceId,
      moduleKey: 'staffUsers',
      items: updated.slice(0, 200),
      updatedAt: nowIso,
    });
    return;
  }

  await setDoc(staffRef, {
    ownerUid: workspaceId,
    moduleKey: 'staffUsers',
    items: [primaryRecord, ...existingItems].slice(0, 200),
    updatedAt: nowIso,
  });
}

export async function ensureWorkspaceInitialized(
  user: User,
  workspaceId = user.uid
): Promise<void> {
  const path = `workspaces/${workspaceId}`;
  const wsRef = doc(db, 'workspaces', workspaceId);
  const nowIso = new Date().toISOString();

  try {
    const wsSnap = await getDoc(wsRef);
    if (!wsSnap.exists()) {
      await setDoc(
        wsRef,
        cleanUndefined({
          ownerUid: workspaceId,
          ownerEmail: user.email || undefined,
          organizationName: 'Balita Center',
          activeBranchId: 'all',
          seeded: false,
          demoMode: false,
          ailsaProvider: 'Gemini' as LlmProviderName,
          createdAt: nowIso,
          updatedAt: nowIso,
        })
      );
      await ensureSuperAdminStaffInDb(user, workspaceId);
      return;
    }

    const data = wsSnap.data() as WorkspaceDoc;
    // One-time cleanup for legacy workspaces that auto-seeded fake data before demoMode separation
    if (data.demoMode === undefined && data.seeded === true) {
      await deleteAllWorkspaceSubcollections(workspaceId);
      await updateDoc(wsRef, {
        organizationName: 'Balita Center',
        activeBranchId: 'all',
        seeded: false,
        demoMode: false,
        updatedAt: nowIso,
      });
    }

    await ensureSuperAdminStaffInDb(user, workspaceId);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearWorkspaceOperationalData(user: User): Promise<void> {
  const uid = user.uid;
  const nowIso = new Date().toISOString();
  try {
    await deleteAllWorkspaceSubcollections(uid);
    await updateDoc(doc(db, 'workspaces', uid), {
      organizationName: 'Balita Center',
      activeBranchId: 'all',
      seeded: false,
      ailsaProvider: 'Gemini' as LlmProviderName,
      updatedAt: nowIso,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `workspaces/${uid}`);
  }
}

export interface WorkspaceCallbacks {
  onWorkspace: (ws: WorkspaceDoc) => void;
  onChildren: (items: Child[]) => void;
  onLeads: (items: AdmissionLead[]) => void;
  onReports: (items: DailyReport[]) => void;
  onInvoices: (items: Invoice[]) => void;
  onCashBook: (items: CashBookEntry[]) => void;
  onAnecdotalNotes: (items: AnecdotalNote[]) => void;
  onLeaveRequests: (items: LeaveRequest[]) => void;
  onParentMessages: (items: ParentMessage[]) => void;
  onEvents: (items: SchoolEvent[]) => void;
  onKnowledgeBase: (items: KnowledgeEntry[]) => void;
  onAuditLogs?: (items: AuditLogEntry[]) => void;
}

export function subscribeWorkspace(
  uid: string,
  cb: WorkspaceCallbacks,
  onFatalError: (err: Error) => void
): () => void {
  const unsubs: Unsubscribe[] = [];

  const handleSubError = (path: string, op: OperationType) => (err: Error) => {
    try {
      handleFirestoreError(err, op, path);
    } catch (wrapped) {
      onFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  unsubs.push(
    onSnapshot(
      doc(db, 'workspaces', uid),
      (snap) => {
        if (snap.exists()) {
          cb.onWorkspace(snap.data() as WorkspaceDoc);
        }
      },
      handleSubError(`workspaces/${uid}`, OperationType.GET)
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'workspaces', uid, 'children'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Child);
        list.sort((a, b) => a.fullName.localeCompare(b.fullName, 'id'));
        cb.onChildren(list);
      },
      handleSubError(`workspaces/${uid}/children`, OperationType.LIST)
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'workspaces', uid, 'leads'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as AdmissionLead);
        list.sort((a, b) => b.followupDate.localeCompare(a.followupDate));
        cb.onLeads(list);
      },
      handleSubError(`workspaces/${uid}/leads`, OperationType.LIST)
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'workspaces', uid, 'reports'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as DailyReport);
        list.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
        cb.onReports(list);
      },
      handleSubError(`workspaces/${uid}/reports`, OperationType.LIST)
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'workspaces', uid, 'invoices'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Invoice);
        list.sort((a, b) => b.dueDate.localeCompare(a.dueDate) || b.id.localeCompare(a.id));
        cb.onInvoices(list);
      },
      handleSubError(`workspaces/${uid}/invoices`, OperationType.LIST)
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'workspaces', uid, 'cashBook'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as CashBookEntry);
        list.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
        cb.onCashBook(list);
      },
      handleSubError(`workspaces/${uid}/cashBook`, OperationType.LIST)
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'workspaces', uid, 'anecdotalNotes'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as AnecdotalNote);
        list.sort((a, b) => b.date.localeCompare(a.date));
        cb.onAnecdotalNotes(list);
      },
      handleSubError(`workspaces/${uid}/anecdotalNotes`, OperationType.LIST)
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'workspaces', uid, 'leaveRequests'),
      (snap) => {
        cb.onLeaveRequests(snap.docs.map((d) => d.data() as LeaveRequest));
      },
      handleSubError(`workspaces/${uid}/leaveRequests`, OperationType.LIST)
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'workspaces', uid, 'parentMessages'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ParentMessage);
        list.sort((a, b) => a.id.localeCompare(b.id));
        cb.onParentMessages(list);
      },
      handleSubError(`workspaces/${uid}/parentMessages`, OperationType.LIST)
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'workspaces', uid, 'events'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as SchoolEvent);
        list.sort((a, b) => a.date.localeCompare(b.date));
        cb.onEvents(list);
      },
      handleSubError(`workspaces/${uid}/events`, OperationType.LIST)
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'workspaces', uid, 'knowledgeBase'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as KnowledgeEntry);
        list.sort((a, b) => a.id.localeCompare(b.id));
        cb.onKnowledgeBase(list);
      },
      handleSubError(`workspaces/${uid}/knowledgeBase`, OperationType.LIST)
    )
  );

  if (cb.onAuditLogs) {
    const onAuditLogs = cb.onAuditLogs;
    unsubs.push(
      onSnapshot(
        collection(db, 'workspaces', uid, 'auditLogs'),
        (snap) => {
          const list = snap.docs.map((d) => d.data() as AuditLogEntry);
          list.sort((a, b) => {
            const aKey = a.isoTimestamp || a.id;
            const bKey = b.isoTimestamp || b.id;
            return bKey.localeCompare(aKey);
          });
          onAuditLogs(list);
        },
        handleSubError(`workspaces/${uid}/auditLogs`, OperationType.LIST)
      )
    );
  }

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

// -----------------------------------------------------------------------------
// Typed CRUD Operations
// -----------------------------------------------------------------------------
export async function updateWorkspaceSettingsInDb(
  uid: string,
  patch: Partial<
    Pick<
      WorkspaceDoc,
      | 'activeBranchId'
      | 'ailsaProvider'
      | 'organizationName'
      | 'demoMode'
      | 'llmBaseUrl'
      | 'llmModel'
      | 'llmKeyMasked'
      | 'llmHasCustomKey'
    >
  >
): Promise<void> {
  const path = `workspaces/${uid}`;
  try {
    await updateDoc(doc(db, 'workspaces', uid), {
      ...cleanUndefined(patch as Record<string, unknown>),
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveAuditLogInDb(
  uid: string,
  entry: AuditLogEntry
): Promise<void> {
  const path = `workspaces/${uid}/auditLogs/${entry.id}`;
  try {
    await setDoc(
      doc(db, 'workspaces', uid, 'auditLogs', entry.id),
      serializeAuditLog(uid, entry)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveChildInDb(
  uid: string,
  child: Child,
  auditEntry?: AuditLogEntry
): Promise<void> {
  const path = `workspaces/${uid}/children/${child.id}`;
  try {
    if (auditEntry) {
      const batch = writeBatch(db);
      batch.set(
        doc(db, 'workspaces', uid, 'children', child.id),
        serializeChild(uid, child)
      );
      batch.set(
        doc(db, 'workspaces', uid, 'auditLogs', auditEntry.id),
        serializeAuditLog(uid, auditEntry)
      );
      await batch.commit();
      return;
    }
    await setDoc(doc(db, 'workspaces', uid, 'children', child.id), serializeChild(uid, child));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateChildAttendanceInDb(
  uid: string,
  childId: string,
  attendanceToday: 'Hadir' | 'Izin' | 'Sakit',
  auditEntry?: AuditLogEntry
): Promise<void> {
  const path = `workspaces/${uid}/children/${childId}`;
  try {
    if (auditEntry) {
      const batch = writeBatch(db);
      batch.update(doc(db, 'workspaces', uid, 'children', childId), {
        attendanceToday,
      });
      batch.set(
        doc(db, 'workspaces', uid, 'auditLogs', auditEntry.id),
        serializeAuditLog(uid, auditEntry)
      );
      await batch.commit();
      return;
    }
    await updateDoc(doc(db, 'workspaces', uid, 'children', childId), {
      attendanceToday,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveLeadInDb(uid: string, lead: AdmissionLead): Promise<void> {
  const path = `workspaces/${uid}/leads/${lead.id}`;
  try {
    await setDoc(doc(db, 'workspaces', uid, 'leads', lead.id), serializeLead(uid, lead));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateLeadStageInDb(
  uid: string,
  leadId: string,
  stage: LeadStage
): Promise<void> {
  const path = `workspaces/${uid}/leads/${leadId}`;
  try {
    await updateDoc(doc(db, 'workspaces', uid, 'leads', leadId), { stage });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function convertLeadToChildInDb(
  uid: string,
  leadId: string,
  newChild: Child,
  auditEntry?: AuditLogEntry
): Promise<void> {
  const path = `workspaces/${uid}/leads/${leadId}`;
  try {
    const batch = writeBatch(db);
    batch.set(
      doc(db, 'workspaces', uid, 'children', newChild.id),
      serializeChild(uid, newChild)
    );
    batch.update(doc(db, 'workspaces', uid, 'leads', leadId), {
      convertedChildId: newChild.id,
    });
    if (auditEntry) {
      batch.set(
        doc(db, 'workspaces', uid, 'auditLogs', auditEntry.id),
        serializeAuditLog(uid, auditEntry)
      );
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveReportInDb(
  uid: string,
  report: DailyReport,
  auditEntry?: AuditLogEntry
): Promise<void> {
  const path = `workspaces/${uid}/reports/${report.id}`;
  try {
    if (auditEntry) {
      const batch = writeBatch(db);
      batch.set(
        doc(db, 'workspaces', uid, 'reports', report.id),
        serializeReport(uid, report)
      );
      batch.set(
        doc(db, 'workspaces', uid, 'auditLogs', auditEntry.id),
        serializeAuditLog(uid, auditEntry)
      );
      await batch.commit();
      return;
    }
    await setDoc(
      doc(db, 'workspaces', uid, 'reports', report.id),
      serializeReport(uid, report)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function settleInvoiceAndCashBookInDb(
  uid: string,
  invoiceId: string,
  settlement: {
    paidAt: string;
    paymentMethod: string;
    receiptNumber: string;
  },
  cashEntry: CashBookEntry,
  auditEntry?: AuditLogEntry
): Promise<void> {
  const path = `workspaces/${uid}/invoices/${invoiceId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'workspaces', uid, 'invoices', invoiceId), {
      status: 'lunas',
      paidAt: settlement.paidAt,
      paymentMethod: settlement.paymentMethod,
      receiptNumber: settlement.receiptNumber,
    });
    batch.set(
      doc(db, 'workspaces', uid, 'cashBook', cashEntry.id),
      serializeCashBook(uid, cashEntry)
    );
    if (auditEntry) {
      batch.set(
        doc(db, 'workspaces', uid, 'auditLogs', auditEntry.id),
        serializeAuditLog(uid, auditEntry)
      );
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createBulkInvoicesInDb(
  uid: string,
  newInvoices: Invoice[],
  auditEntry?: AuditLogEntry
): Promise<void> {
  const path = `workspaces/${uid}/invoices`;
  try {
    const batch = writeBatch(db);
    for (const inv of newInvoices) {
      batch.set(
        doc(db, 'workspaces', uid, 'invoices', inv.id),
        serializeInvoice(uid, inv)
      );
    }
    if (auditEntry) {
      batch.set(
        doc(db, 'workspaces', uid, 'auditLogs', auditEntry.id),
        serializeAuditLog(uid, auditEntry)
      );
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCashBookEntryInDb(
  uid: string,
  entry: CashBookEntry,
  auditEntry?: AuditLogEntry
): Promise<void> {
  const path = `workspaces/${uid}/cashBook/${entry.id}`;
  try {
    if (auditEntry) {
      const batch = writeBatch(db);
      batch.set(
        doc(db, 'workspaces', uid, 'cashBook', entry.id),
        serializeCashBook(uid, entry)
      );
      batch.set(
        doc(db, 'workspaces', uid, 'auditLogs', auditEntry.id),
        serializeAuditLog(uid, auditEntry)
      );
      await batch.commit();
      return;
    }
    await setDoc(
      doc(db, 'workspaces', uid, 'cashBook', entry.id),
      serializeCashBook(uid, entry)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveAnecdotalNoteInDb(
  uid: string,
  note: AnecdotalNote
): Promise<void> {
  const path = `workspaces/${uid}/anecdotalNotes/${note.id}`;
  try {
    await setDoc(
      doc(db, 'workspaces', uid, 'anecdotalNotes', note.id),
      serializeAnecdotal(uid, note)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateLeaveStatusInDb(
  uid: string,
  leaveId: string,
  status: 'Disetujui' | 'Ditolak'
): Promise<void> {
  const path = `workspaces/${uid}/leaveRequests/${leaveId}`;
  try {
    await updateDoc(doc(db, 'workspaces', uid, 'leaveRequests', leaveId), {
      status,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveParentMessageInDb(
  uid: string,
  message: ParentMessage
): Promise<void> {
  const path = `workspaces/${uid}/parentMessages/${message.id}`;
  try {
    await setDoc(
      doc(db, 'workspaces', uid, 'parentMessages', message.id),
      serializeParentMessage(uid, message)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEventRsvpInDb(
  uid: string,
  eventId: string,
  rsvpStatus: 'hadir' | 'tidak_hadir'
): Promise<void> {
  const path = `workspaces/${uid}/events/${eventId}`;
  try {
    await updateDoc(doc(db, 'workspaces', uid, 'events', eventId), {
      rsvpStatus,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function approveKnowledgeInDb(
  uid: string,
  entryId: string,
  approvedBy: string
): Promise<void> {
  const path = `workspaces/${uid}/knowledgeBase/${entryId}`;
  try {
    await updateDoc(doc(db, 'workspaces', uid, 'knowledgeBase', entryId), {
      status: 'aktif',
      approvedBy,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setKnowledgePendingInDb(
  uid: string,
  entryId: string
): Promise<void> {
  const path = `workspaces/${uid}/knowledgeBase/${entryId}`;
  try {
    await updateDoc(doc(db, 'workspaces', uid, 'knowledgeBase', entryId), {
      status: 'menunggu_persetujuan',
      approvedBy: '',
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveKnowledgeEntryInDb(
  uid: string,
  entry: KnowledgeEntry
): Promise<void> {
  const path = `workspaces/${uid}/knowledgeBase/${entry.id}`;
  try {
    await setDoc(
      doc(db, 'workspaces', uid, 'knowledgeBase', entry.id),
      serializeKnowledge(uid, entry)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveEventInDb(
  uid: string,
  ev: SchoolEvent
): Promise<void> {
  const path = `workspaces/${uid}/events/${ev.id}`;
  try {
    await setDoc(
      doc(db, 'workspaces', uid, 'events', ev.id),
      serializeEvent(uid, ev)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteEventInDb(
  uid: string,
  eventId: string
): Promise<void> {
  const path = `workspaces/${uid}/events/${eventId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', uid, 'events', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export type ModuleDataKey =
  | 'materials'
  | 'talents'
  | 'screenings'
  | 'reportCards'
  | 'announcements'
  | 'letters'
  | 'rules'
  | 'feedbacks'
  | 'reflections'
  | 'points'
  | 'branches'
  | 'staffUsers'
  | 'auditLogs'
  | 'onboardingSetup'
  | 'branchFeatureToggles'
  | 'branchStampConfigs';

export async function saveModuleDataInDb<T>(
  uid: string,
  moduleKey: ModuleDataKey,
  items: T[]
): Promise<void> {
  const path = `workspaces/${uid}/moduleData/${moduleKey}`;
  try {
    const cleaned = items.slice(0, 200).map((item) =>
      typeof item === 'object' && item !== null
        ? cleanUndefined(item as Record<string, unknown>)
        : item
    );
    await setDoc(doc(db, 'workspaces', uid, 'moduleData', moduleKey), {
      ownerUid: uid,
      moduleKey,
      items: cleaned,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeModuleData(
  uid: string,
  onModuleData: (key: ModuleDataKey, items: unknown[]) => void,
  onFatalError: (err: Error) => void,
  onInitialLoaded?: () => void
): () => void {
  const path = `workspaces/${uid}/moduleData`;
  let initialNotified = false;
  return onSnapshot(
    collection(db, 'workspaces', uid, 'moduleData'),
    (snap) => {
      snap.docs.forEach((d) => {
        const data = d.data();
        if (data && typeof data.moduleKey === 'string' && Array.isArray(data.items)) {
          onModuleData(data.moduleKey as ModuleDataKey, data.items);
        }
      });
      if (!initialNotified) {
        initialNotified = true;
        onInitialLoaded?.();
      }
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

