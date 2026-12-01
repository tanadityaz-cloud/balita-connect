import { createEmptyOnboardingSetupState } from '@/lib/onboarding-setup';
import { createPrimarySuperAdminStaff } from '@/lib/rbac';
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
  BranchDocumentStampConfig,
  BranchExtraFeatureToggles,
  CashBookEntry,
  Child,
  ClassPointAward,
  DailyReport,
  DevelopmentalScreening,
  Invoice,
  KnowledgeEntry,
  LeaveRequest,
  NotificationItem,
  OnboardingSetupState,
  ParentFeedback,
  ParentMessage,
  SchoolAnnouncement,
  SchoolEvent,
  SchoolLetter,
  SchoolRuleDoc,
  StaffMember,
  StudentReportCard,
  TalentObservation,
  TeacherReflection,
  TeachingMaterial,
} from '@/lib/types';

export interface DemoWorkspaceSeedBundle {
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

export function createDemoSeedWorkspaceBundle(): DemoWorkspaceSeedBundle {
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
    staffList: [
      createPrimarySuperAdminStaff('Super Admin', 'tanadityaz@gmail.com'),
      ...INITIAL_STAFF,
    ],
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
    onboardingSetup: {
      ...createEmptyOnboardingSetupState(),
      status: 'completed',
      currentStep: 6,
      completedSteps: [1, 2, 3, 4, 5, 6],
    },
    // Strict default: extra features OFF for every branch even in Demo Mode
    branchFeatureToggles: INITIAL_BRANCHES.map((b) => ({
      branchId: b.id,
      onlinePaymentEnabled: false,
      directMediaUploadEnabled: false,
      manualPaymentInstruction: '',
    })),
    branchStampConfigs: INITIAL_BRANCHES.map((b) => ({
      branchId: b.id,
      enabled: true,
      signerName: b.principalName,
      signerTitle: 'Kepala Sekolah',
      stampLabel: b.shortName,
    })),
  };
}
