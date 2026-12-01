export type DemoRole =
  | 'super_admin'
  | 'owner'
  | 'investor'
  | 'branch_manager'
  | 'kepala_sekolah'
  | 'koordinator_akademik'
  | 'guru'
  | 'staf_keuangan'
  | 'staf_hr'
  | 'orang_tua';

export type NavSectionId =
  | 'dasbor'
  | 'anak'
  | 'admission'
  | 'daily-reports'
  | 'akademik'
  | 'bahan-ajar'
  | 'anekdotal'
  | 'minat-bakat'
  | 'skrining'
  | 'rapor'
  | 'absensi'
  | 'kalender'
  | 'event'
  | 'keuangan'
  | 'sdm'
  | 'balita-connect'
  | 'komunikasi'
  | 'surat'
  | 'peraturan'
  | 'masukan'
  | 'refleksi'
  | 'papan-poin'
  | 'portal-guru'
  | 'laporan'
  | 'investor'
  | 'cabang'
  | 'pengguna'
  | 'audit'
  | 'ailsa'
  | 'pengaturan';

export type ProgramLevel = 'Toddler' | 'Playgroup' | 'TK A' | 'TK B';

export type MontessoriArea =
  | 'Practical Life'
  | 'Sensorial'
  | 'Bahasa'
  | 'Matematika'
  | 'Budaya dan Alam';

export type PaudAspectName =
  | 'Nilai Agama & Moral'
  | 'Fisik-Motorik'
  | 'Kognitif'
  | 'Bahasa'
  | 'Sosial-Emosional'
  | 'Seni';

export interface Branch {
  id: string;
  name: string;
  shortName: string;
  city: string;
  address: string;
  phone: string;
  principalName: string;
  activeYear: string;
}

export interface Guardian {
  name: string;
  relation: 'Ibu' | 'Ayah' | 'Wali';
  phone: string;
  email: string;
  nikMasked: string;
  occupation: string;
  address: string;
}

export interface ChildHealth {
  bloodType: string;
  allergies: string[];
  allergySeverity?: 'Ringan' | 'Sedang' | 'Berat';
  specialNeeds: string;
  immunizations: { name: string; date: string; status: 'Lengkap' | 'Terjadwal' }[];
  medicalChecks: { date: string; heightCm: number; weightKg: number; officer: string; note: string }[];
}

export interface ChildDocument {
  id: string;
  type: 'Akta Kelahiran' | 'Kartu Keluarga' | 'Pas Foto Anak' | 'Catatan Kesehatan';
  fileName: string;
  uploadedAt: string;
  verified: boolean;
}

export interface Child {
  id: string;
  branchId: string;
  fullName: string;
  nickname: string;
  gender: 'L' | 'P';
  birthDate: string;
  ageLabel: string;
  program: ProgramLevel;
  status: 'Aktif' | 'Cuti' | 'Lulus';
  attendanceToday: 'Hadir' | 'Izin' | 'Sakit';
  enrolledDate: string;
  guardian: Guardian;
  health: ChildHealth;
  documents: ChildDocument[];
}

export type LeadStage =
  | 'lead_baru'
  | 'trial_terjadwal'
  | 'tindak_lanjut'
  | 'terdaftar'
  | 'tidak_lanjut';

export interface AdmissionLead {
  id: string;
  branchId: string;
  childName: string;
  ageLabel: string;
  targetProgram: ProgramLevel;
  parentName: string;
  parentPhone: string;
  source: 'WhatsApp Ailsa' | 'Instagram' | 'Referensi Wali' | 'Kunjungan Langsung';
  stage: LeadStage;
  followupDate: string;
  notes: string;
  convertedChildId?: string;
}

export type ReportStatus = 'draft' | 'menunggu_review' | 'revisi' | 'published';

export interface ReportActivity {
  id: string;
  time: string;
  area: MontessoriArea;
  apparatus: string;
  materialId?: string;
  description: string;
  isStarred: boolean;
}

export interface ReportPhoto {
  id: string;
  url: string;
  caption: string;
}

export interface DailyReport {
  id: string;
  branchId: string;
  childId: string;
  date: string;
  facilitatorId: string;
  status: ReportStatus;
  activities: ReportActivity[];
  photos: ReportPhoto[];
  condition: {
    mood: 'Ceria' | 'Tenang' | 'Butuh Pendampingan' | 'Lelah';
    moodNote: string;
    napQuality: 'Nyenyak (60-90 mnt)' | 'Sebentar (30 mnt)' | 'Tidak Tidur Siang';
    mealLevel: 'Habis' | 'Sebagian Besar' | 'Sedikit';
    snackNote: string;
    toiletNote: string;
  };
  homeActivityId: string;
  homeActivityTitle: string;
  homeActivityGuide: string;
  reviewerNote?: string;
  reviewedBy?: string;
  publishedAt?: string;
}

export interface HomeActivityCatalogItem {
  id: string;
  title: string;
  area: MontessoriArea;
  program: ProgramLevel;
  duration: string;
  guide: string;
}

export interface TeachingMaterial {
  id: string;
  name: string;
  area: MontessoriArea;
  program: ProgramLevel;
  apparatus: string;
  paudAspect: string;
  objective: string;
  presentationSteps: string;
}

export interface LearningCycle {
  id: string;
  branchId: string;
  theme: string;
  period: string;
  status: 'Aktif' | 'Berikutnya' | 'Selesai';
  focusSummary: string;
  materialCount: number;
}

export interface AnecdotalNote {
  id: string;
  branchId: string;
  childId: string;
  date: string;
  context: string;
  observedBehavior: string;
  teacherInterpretation: string;
  paudAspect: string;
  authorName: string;
}

export interface DevelopmentalScreening {
  id: string;
  branchId?: string;
  childId: string;
  period: string;
  ageRange?: string;
  assessor: string;
  aspects: {
    name: PaudAspectName;
    status: 'Berkembang Sesuai Harapan' | 'Berkembang Sangat Baik' | 'Perlu Pendampingan';
    note: string;
  }[];
}

export type InvoiceStatus = 'menunggu' | 'terkonfirmasi' | 'lunas' | 'gagal';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  branchId: string;
  childId: string;
  program: ProgramLevel;
  period: string;
  amount: number;
  dueDate: string;
  status: InvoiceStatus;
  paidAt?: string;
  paymentMethod?: string;
  receiptNumber?: string;
}

export type CashBookSourceType =
  | 'manual'
  | 'tagihan'
  | 'spp_massal'
  | 'nota'
  | 'payroll'
  | 'konfirmasi_online';

export interface CashBookEntry {
  id: string;
  branchId: string;
  date: string;
  type: 'masuk' | 'keluar';
  sourceType: CashBookSourceType;
  description: string;
  amount: number;
  reference: string;
}

export interface StaffMember {
  id: string;
  branchId: string;
  name: string;
  roleLabel: string;
  rbacKey: string;
  assignedClasses: ProgramLevel[];
  attendanceToday: 'Hadir' | 'Izin' | 'Sakit';
  checkInTime: string;
  baseSalary: number;
  email: string;
  active?: boolean;
}

export interface LeaveRequest {
  id: string;
  branchId: string;
  staffId: string;
  type: 'Cuti Tahunan' | 'Izin Keluarga' | 'Sakit';
  dateRange: string;
  days: number;
  reason: string;
  status: 'Menunggu' | 'Disetujui' | 'Ditolak';
}

export interface ParentMessage {
  id: string;
  childId: string;
  sender: 'orang_tua' | 'sekolah';
  senderName: string;
  timestamp: string;
  text: string;
}

export interface SchoolEvent {
  id: string;
  branchId: string;
  title: string;
  date: string;
  time: string;
  location: string;
  description: string;
  rsvpStatus: 'belum' | 'hadir' | 'tidak_hadir';
}

export interface SchoolAnnouncement {
  id: string;
  branchId: string;
  title: string;
  date: string;
  target: string;
  body: string;
}

export interface KnowledgeEntry {
  id: string;
  title: string;
  category: 'Biaya' | 'Program' | 'Trial' | 'Pendaftaran' | 'Operasional' | 'Layanan';
  status: 'aktif' | 'menunggu_persetujuan';
  keywords: string[];
  content: string;
  updatedAt: string;
  approvedBy?: string;
}

export interface SchoolLlmConfigPublic {
  provider: 'DeepSeek' | 'Gemini' | 'Claude' | 'OpenAI' | 'Kustom';
  baseUrl: string;
  model: string;
  apiKeyMasked: string;
  hasCustomKey: boolean;
  updatedAt?: string;
}

export interface AilsaProcessInfo {
  modelUsed: string;
  intent: string;
  confidence: number;
  guardStatus: 'Lolos' | 'Ditahan';
  citations: string[];
  needsAdmin: boolean;
  escalated: boolean;
  escalationReason?: string;
  rejectionReason?: string;
  conflictingTitles?: string[];
  providerUsed: string;
  keySource?: 'kunci_sekolah' | 'env_server' | 'pra_pengawal';
}

export interface AilsaChatMessage {
  id: string;
  sender: 'user' | 'ailsa';
  text: string;
  timestamp: string;
  process?: AilsaProcessInfo;
}

export interface RbacRoleSpec {
  key: string;
  label: string;
  who: string;
  coreAccess: string;
  permissionCount: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  targetSection: NavSectionId;
  unread: boolean;
}

// -----------------------------------------------------------------------------
// PRD v2.0 Extended Module Entities (20 Standalone Modules)
// -----------------------------------------------------------------------------
export interface TalentObservation {
  id: string;
  branchId: string;
  childId: string;
  date: string;
  dominantArea: MontessoriArea;
  interestCategory:
    | 'Musik & Gerak'
    | 'Konstruksi & Logika'
    | 'Bahasa & Cerita'
    | 'Seni Rupa & Sensorik'
    | 'Alam & Kepedulian'
    | 'Kepemimpinan Sosial';
  chosenApparatus: string;
  evidence: string;
  supportSuggestion: string;
  observerName: string;
}

export type ReportCardStatus = 'draft' | 'menunggu_persetujuan' | 'terbit';

export interface StudentReportCard {
  id: string;
  branchId: string;
  childId: string;
  period: string;
  status: ReportCardStatus;
  teacherName: string;
  summaryHighlight: string;
  milestonesAchieved: string[];
  aspectNarratives: {
    aspect: PaudAspectName;
    narrative: string;
    level: 'Berkembang Sangat Baik' | 'Berkembang Sesuai Harapan' | 'Perlu Pendampingan';
  }[];
  principalNote?: string;
  approvedBy?: string;
  publishedAt?: string;
}

export type LetterTemplateType =
  | 'Surat Keterangan Aktif'
  | 'Undangan Konsultasi Rapor'
  | 'Pemberitahuan Kegiatan Cabang'
  | 'Konfirmasi Protokol Alergi';

export interface SchoolLetter {
  id: string;
  branchId: string;
  letterNumber: string;
  templateType: LetterTemplateType;
  childId?: string;
  recipientName: string;
  date: string;
  subject: string;
  body: string;
  signedBy: string;
  status: 'Draft' | 'Terbit';
}

export interface SchoolRuleDoc {
  id: string;
  branchId: string;
  code: string;
  title: string;
  category: 'Kehadiran' | 'Pembayaran SPP' | 'Kesehatan & Alergi' | 'Penjemputan' | 'Komunikasi';
  effectiveDate: string;
  summary: string;
  content: string;
  referencedByAilsa: boolean;
  linkedKnowledgeId?: string;
}

export type FeedbackStatus = 'Baru' | 'Ditinjau' | 'Ditindaklanjuti' | 'Selesai';

export interface ParentFeedback {
  id: string;
  branchId: string;
  childId: string;
  parentName: string;
  date: string;
  category: 'Akademik' | 'Fasilitas' | 'Camilan & Alergi' | 'Komunikasi' | 'Administrasi';
  priority: 'Rendah' | 'Sedang' | 'Tinggi';
  message: string;
  status: FeedbackStatus;
  followUpNote?: string;
  handlerName?: string;
}

export interface TeacherReflection {
  id: string;
  branchId: string;
  staffId: string;
  teacherName: string;
  program: ProgramLevel;
  periodLabel: string;
  date: string;
  wentWell: string;
  classChallenge: string;
  environmentAdjustment: string;
  nextPlan: string;
  principalFeedback?: string;
}

export interface ClassPointAward {
  id: string;
  branchId: string;
  childId: string;
  date: string;
  valueTag:
    | 'Grace & Courtesy'
    | 'Kemandirian'
    | 'Kerapian Apparatus'
    | 'Empati Teman'
    | 'Fokus Kerja';
  points: number;
  reason: string;
  givenBy: string;
}

export interface AuditFieldChange {
  field: string;
  before: string;
  after: string;
}

export type AuditEntityType =
  | 'anak'
  | 'tagihan'
  | 'laporan_harian'
  | 'buku_kas'
  | 'sistem';

export interface AuditLogEntry {
  id: string;
  branchId: string;
  timestamp: string;
  isoTimestamp?: string;
  actorName: string;
  actorRole: string;
  module: string;
  action:
    | 'Buat'
    | 'Ubah'
    | 'Setujui'
    | 'Terbitkan'
    | 'Akses Data Anak'
    | 'Hapus'
    | 'Ditolak RBAC';
  entityType?: AuditEntityType;
  entityId?: string;
  targetLabel: string;
  detail: string;
  beforeSummary?: string;
  afterSummary?: string;
  changes?: AuditFieldChange[];
  isChildDataAccess: boolean;
  verifiedByServer?: boolean;
}

export type OnboardingStepNumber = 1 | 2 | 3 | 4 | 5 | 6;

export interface OnboardingOrgBranchData {
  branchId: string;
  organizationName: string;
  branchName: string;
  shortName: string;
  city: string;
  address: string;
  phone: string;
  contactEmail: string;
}

export interface OnboardingProgramClassroom {
  id: string;
  name: string;
  capacity: number;
}

export interface OnboardingProgramConfig {
  program: ProgramLevel;
  enabled: boolean;
  classrooms: OnboardingProgramClassroom[];
}

export interface OnboardingAcademicPeriodData {
  academicYear: string;
  semesterLabel: string;
  startDate: string;
  endDate: string;
}

export interface OnboardingStaffInvite {
  staffId: string;
  name: string;
  email: string;
}

export interface OnboardingInitialUsersData {
  kepalaSekolah: OnboardingStaffInvite;
  stafKeuangan: OnboardingStaffInvite;
}

export interface OnboardingOfficialFeesData {
  registrationFee: number | null;
  sppByProgram: Partial<Record<ProgramLevel, number>>;
  paymentDueDay: number | null;
  feeNotes: string;
  knowledgeEntryId?: string;
}

export interface OnboardingSetupState {
  status: 'not_started' | 'in_progress' | 'completed';
  currentStep: OnboardingStepNumber;
  completedSteps: OnboardingStepNumber[];
  pausedForLater: boolean;
  orgBranch: OnboardingOrgBranchData;
  programs: OnboardingProgramConfig[];
  academicPeriod: OnboardingAcademicPeriodData;
  initialUsers: OnboardingInitialUsersData;
  officialFees: OnboardingOfficialFeesData;
  updatedAt?: string;
  completedAt?: string;
}

export type ExtraFeatureToggleKey =
  | 'onlinePaymentEnabled'
  | 'directMediaUploadEnabled';

export interface BranchExtraFeatureToggles {
  branchId: string;
  /** Default false (MATI). Extra feature outside PRD Balita Center v2.0. */
  onlinePaymentEnabled: boolean;
  /** Default false (MATI). Extra feature outside PRD Balita Center v2.0. */
  directMediaUploadEnabled: boolean;
  /** Optional branch-specific manual payment instruction shown when online payment is OFF. */
  manualPaymentInstruction?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface BranchDocumentStampConfig {
  branchId: string;
  enabled: boolean;
  signerName: string;
  signerTitle: string;
  stampLabel: string;
  updatedAt?: string;
}


