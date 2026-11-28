export type DemoRole =
  | 'owner'
  | 'kepala_sekolah'
  | 'guru'
  | 'staf_keuangan'
  | 'orang_tua';

export type NavSectionId =
  | 'dasbor'
  | 'anak'
  | 'admission'
  | 'daily-reports'
  | 'akademik'
  | 'keuangan'
  | 'sdm'
  | 'balita-connect'
  | 'ailsa'
  | 'pengaturan';

export type ProgramLevel = 'Toddler' | 'Playgroup' | 'TK A' | 'TK B';

export type MontessoriArea =
  | 'Practical Life'
  | 'Sensorial'
  | 'Bahasa'
  | 'Matematika'
  | 'Budaya dan Alam';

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
  childId: string;
  period: string;
  assessor: string;
  aspects: {
    name:
      | 'Nilai Agama & Moral'
      | 'Fisik-Motorik'
      | 'Kognitif'
      | 'Bahasa'
      | 'Sosial-Emosional'
      | 'Seni';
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

export interface AilsaProcessInfo {
  intent: string;
  confidence: number;
  guardStatus: 'Lolos' | 'Ditahan';
  citations: string[];
  needsAdmin: boolean;
  rejectionReason?: string;
  providerUsed: string;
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
