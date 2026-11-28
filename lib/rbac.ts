import type { DemoRole, NavSectionId, RbacRoleSpec, StaffMember } from '@/lib/types';

/**
 * Daftar email Super Admin terverifikasi tingkat platform.
 * Selaras dengan aturan isAdmin() di firestore.rules.
 */
export const SUPER_ADMIN_EMAILS = ['tanadityaz@gmail.com'] as const;

export function isSuperAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (SUPER_ADMIN_EMAILS as readonly string[]).includes(normalized);
}

export function createPrimarySuperAdminStaff(
  displayName?: string | null,
  email = 'tanadityaz@gmail.com'
): StaffMember {
  return {
    id: 'staf-super-admin-primary',
    branchId: 'all',
    name: displayName?.trim() || 'Super Admin',
    roleLabel: 'Super Admin',
    rbacKey: 'super_admin',
    assignedClasses: [],
    attendanceToday: 'Hadir',
    checkInTime: '07:30',
    baseSalary: 0,
    email: email.trim().toLowerCase(),
    active: true,
  };
}

/**
 * 23 Izin (Permissions) Balita Center — konstanta terpusat untuk penegakan RBAC
 * di level navigasi, tampilan, dan handler aksi.
 */
export const PERMISSIONS = {
  // Sistem & Tata Kelola (4)
  SYSTEM_SETTINGS: 'system.settings',
  BRANCHES_MANAGE: 'branches.manage',
  USERS_MANAGE: 'users.manage',
  AUDIT_VIEW: 'audit.view',

  // Eksekutif & Pelaporan (2)
  REPORTS_VIEW: 'reports.view',
  INVESTOR_VIEW: 'investor.view',

  // Anak & Operasional (4)
  CHILDREN_VIEW: 'children.view',
  CHILDREN_MANAGE: 'children.manage',
  ATTENDANCE_MANAGE: 'attendance.manage',
  ADMISSION_MANAGE: 'admission.manage',

  // Akademik & Montessori (6)
  DAILY_REPORTS_WRITE: 'daily_reports.write',
  DAILY_REPORTS_APPROVE: 'daily_reports.approve',
  CURRICULUM_MANAGE: 'curriculum.manage',
  ASSESSMENT_MANAGE: 'assessment.manage',
  REPORT_CARDS_WRITE: 'report_cards.write',
  REPORT_CARDS_APPROVE: 'report_cards.approve',

  // Keuangan & SDM (4)
  FINANCE_VIEW: 'finance.view',
  FINANCE_MANAGE: 'finance.manage',
  HR_VIEW: 'hr.view',
  HR_MANAGE: 'hr.manage',

  // Komunikasi, Ailsa & Portal Orang Tua (3)
  COMMS_MANAGE: 'comms.manage',
  RULES_AILSA_MANAGE: 'rules_ailsa.manage',
  PARENT_PORTAL_OWN_CHILD: 'parent_portal.own_child',
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export type PermissionDomain =
  | 'Sistem & Tata Kelola'
  | 'Eksekutif & Pelaporan'
  | 'Anak & Operasional'
  | 'Akademik & Montessori'
  | 'Keuangan & SDM'
  | 'Komunikasi & Portal Wali';

export interface PermissionSpec {
  key: PermissionKey;
  label: string;
  domain: PermissionDomain;
  description: string;
}

export const PERMISSION_SPECS: PermissionSpec[] = [
  // Sistem & Tata Kelola (4)
  {
    key: PERMISSIONS.SYSTEM_SETTINGS,
    label: 'Pengaturan Sistem & Reset',
    domain: 'Sistem & Tata Kelola',
    description: 'Mengubah konfigurasi provider AI sistem dan mengatur ulang ruang kerja.',
  },
  {
    key: PERMISSIONS.BRANCHES_MANAGE,
    label: 'Kelola Organisasi & Cabang',
    domain: 'Sistem & Tata Kelola',
    description: 'Mengubah nama organisasi induk serta menambah atau mengedit cabang.',
  },
  {
    key: PERMISSIONS.USERS_MANAGE,
    label: 'Kelola Pengguna & Peran',
    domain: 'Sistem & Tata Kelola',
    description: 'Membuat, mengubah, dan menonaktifkan akun staf beserta peran RBAC.',
  },
  {
    key: PERMISSIONS.AUDIT_VIEW,
    label: 'Lihat Jejak Audit',
    domain: 'Sistem & Tata Kelola',
    description: 'Memeriksa log aktivitas perubahan data, akses data anak, dan penolakan RBAC.',
  },

  // Eksekutif & Pelaporan (2)
  {
    key: PERMISSIONS.REPORTS_VIEW,
    label: 'Lihat Laporan Operasional',
    domain: 'Eksekutif & Pelaporan',
    description: 'Membaca rekap operasional harian, akademik, kehadiran, dan keuangan per cabang.',
  },
  {
    key: PERMISSIONS.INVESTOR_VIEW,
    label: 'Lihat Dasbor Investor',
    domain: 'Eksekutif & Pelaporan',
    description: 'Mengakses dasbor baca-saja pertumbuhan siswa dan pendapatan lintas cabang.',
  },

  // Anak & Operasional (4)
  {
    key: PERMISSIONS.CHILDREN_VIEW,
    label: 'Lihat Data & Profil Anak',
    domain: 'Anak & Operasional',
    description: 'Melihat daftar anak, profil kesehatan/alergi, dan kontak wali cabang.',
  },
  {
    key: PERMISSIONS.CHILDREN_MANAGE,
    label: 'Tambah & Ubah Data Anak',
    domain: 'Anak & Operasional',
    description: 'Mendaftarkan anak baru dan memperbarui profil siswa cabang.',
  },
  {
    key: PERMISSIONS.ATTENDANCE_MANAGE,
    label: 'Catat Absensi Harian',
    domain: 'Anak & Operasional',
    description: 'Mencatat status hadir, izin, atau sakit harian sesuai lingkup peran.',
  },
  {
    key: PERMISSIONS.ADMISSION_MANAGE,
    label: 'Kelola Pipeline Admission',
    domain: 'Anak & Operasional',
    description: 'Menambah lead calon siswa, memindah tahap trial, dan konversi ke data anak.',
  },

  // Akademik & Montessori (6)
  {
    key: PERMISSIONS.DAILY_REPORTS_WRITE,
    label: 'Susun Draf Daily Reports',
    domain: 'Akademik & Montessori',
    description: 'Membuat, melengkapi aktivitas/foto, dan mengirim draf Daily Report untuk review.',
  },
  {
    key: PERMISSIONS.DAILY_REPORTS_APPROVE,
    label: 'Review & Terbitkan Daily Reports',
    domain: 'Akademik & Montessori',
    description: 'Memeriksa draf, meminta revisi, dan menerbitkan Daily Report ke Balita Connect.',
  },
  {
    key: PERMISSIONS.CURRICULUM_MANAGE,
    label: 'Kelola Kurikulum & Bahan Ajar',
    domain: 'Akademik & Montessori',
    description: 'Menambah katalog bahan ajar 5 area Montessori dan mengelola siklus belajar.',
  },
  {
    key: PERMISSIONS.ASSESSMENT_MANAGE,
    label: 'Catat Observasi & Penilaian',
    domain: 'Akademik & Montessori',
    description: 'Mencatat anekdotal, minat & bakat, skrining 6 aspek PAUD, refleksi, dan poin kelas.',
  },
  {
    key: PERMISSIONS.REPORT_CARDS_WRITE,
    label: 'Susun Draf Rapor Anak',
    domain: 'Akademik & Montessori',
    description: 'Menyusun narasi rapor berkala dan mengajukan ke Kepala Sekolah.',
  },
  {
    key: PERMISSIONS.REPORT_CARDS_APPROVE,
    label: 'Setujui & Terbitkan Rapor',
    domain: 'Akademik & Montessori',
    description: 'Menyetujui dan menerbitkan rapor resmi anak ke portal Balita Connect.',
  },

  // Keuangan & SDM (4)
  {
    key: PERMISSIONS.FINANCE_VIEW,
    label: 'Lihat Tagihan SPP & Buku Kas',
    domain: 'Keuangan & SDM',
    description: 'Membaca daftar tagihan SPP, status pelunasan, kwitansi, dan mutasi buku kas.',
  },
  {
    key: PERMISSIONS.FINANCE_MANAGE,
    label: 'Kelola SPP, Pembayaran & Kas',
    domain: 'Keuangan & SDM',
    description: 'Menerbitkan SPP massal, mengonfirmasi pelunasan, dan mencatat payroll ke buku kas.',
  },
  {
    key: PERMISSIONS.HR_VIEW,
    label: 'Lihat Direktori SDM & Payroll',
    domain: 'Keuangan & SDM',
    description: 'Melihat daftar staf, kehadiran staf, daftar cuti, dan rekap gaji cabang.',
  },
  {
    key: PERMISSIONS.HR_MANAGE,
    label: 'Kelola Cuti & Operasional SDM',
    domain: 'Keuangan & SDM',
    description: 'Menyetujui atau menolak pengajuan cuti staf serta mengelola operasional SDM.',
  },

  // Komunikasi & Portal Wali (3)
  {
    key: PERMISSIONS.COMMS_MANAGE,
    label: 'Kelola Komunikasi, Event & Surat',
    domain: 'Komunikasi & Portal Wali',
    description: 'Membalas chat wali, menerbitkan pengumuman, event cabang, surat resmi, dan tindak lanjut masukan.',
  },
  {
    key: PERMISSIONS.RULES_AILSA_MANAGE,
    label: 'Kelola Peraturan & Bank Pengetahuan Ailsa',
    domain: 'Komunikasi & Portal Wali',
    description: 'Menambah peraturan sekolah, menyinkronkan ke Ailsa, dan menyetujui Bank Pengetahuan.',
  },
  {
    key: PERMISSIONS.PARENT_PORTAL_OWN_CHILD,
    label: 'Portal Orang Tua (Khusus Anak Sendiri)',
    domain: 'Komunikasi & Portal Wali',
    description: 'Mengakses Balita Connect hanya untuk anaknya sendiri: laporan terbit, chat wali, RSVP, dan bayar SPP anak sendiri.',
  },
];

export const ROLE_ORDER: DemoRole[] = [
  'super_admin',
  'owner',
  'investor',
  'branch_manager',
  'kepala_sekolah',
  'koordinator_akademik',
  'guru',
  'staf_keuangan',
  'staf_hr',
  'orang_tua',
];

export interface RolePersonaSpec {
  key: DemoRole;
  label: string;
  shortLabel: string;
  userName: string;
  roleTitle: string;
  who: string;
  coreAccess: string;
  scopeNote: string;
  multiBranch: boolean;
  defaultSection: NavSectionId;
  isParentLocked: boolean;
}

export const ROLE_SPECS: Record<DemoRole, RolePersonaSpec> = {
  super_admin: {
    key: 'super_admin',
    label: 'Super Admin',
    shortLabel: 'Super Admin',
    userName: 'Wildan Pratama',
    roleTitle: 'Super Admin · Pengelola Platform',
    who: 'Pengelola platform (RotaLogic)',
    coreAccess: 'Seluruh organisasi, cabang, pengaturan sistem & audit (non-wali)',
    scopeNote: 'Akses platform penuh · Semua cabang',
    multiBranch: true,
    defaultSection: 'dasbor',
    isParentLocked: false,
  },
  owner: {
    key: 'owner',
    label: 'Owner',
    shortLabel: 'Owner',
    userName: 'Ibu Nadia Kartika, M.Pd',
    roleTitle: 'Owner · Semua Cabang',
    who: 'Pemilik jaringan sekolah',
    coreAccess: 'Semua cabang, laporan investor, keuangan konsolidasi, persetujuan akhir',
    scopeNote: 'Konsolidasi lintas cabang',
    multiBranch: true,
    defaultSection: 'dasbor',
    isParentLocked: false,
  },
  investor: {
    key: 'investor',
    label: 'Investor',
    shortLabel: 'Investor',
    userName: 'Bapak Arifin Wijaya',
    roleTitle: 'Investor · Baca-Saja',
    who: 'Investor',
    coreAccess: 'Dasbor investor dan laporan operasional lintas cabang (baca-saja)',
    scopeNote: 'Pertumbuhan & keuangan baca-saja',
    multiBranch: true,
    defaultSection: 'investor',
    isParentLocked: false,
  },
  branch_manager: {
    key: 'branch_manager',
    label: 'Branch Manager',
    shortLabel: 'Branch Mgr',
    userName: 'Bapak Hendra Kusuma, M.M.',
    roleTitle: 'Branch Manager · Cabang Malang',
    who: 'Manajer cabang',
    coreAccess: 'Operasional satu cabang penuh: keuangan, SDM, admission, review & pengguna',
    scopeNote: 'Operasional 1 cabang penuh',
    multiBranch: false,
    defaultSection: 'dasbor',
    isParentLocked: false,
  },
  kepala_sekolah: {
    key: 'kepala_sekolah',
    label: 'Kepala Sekolah',
    shortLabel: 'Kepsek',
    userName: 'Ibu Rini Rahmawati, S.Pd',
    roleTitle: 'Kepala Sekolah · Cabang Malang',
    who: 'Kepala sekolah',
    coreAccess: 'Akademik, review Daily Reports, persetujuan Rapor, cuti SDM & Ailsa cabang',
    scopeNote: 'Akademik, review & SDM cabang',
    multiBranch: false,
    defaultSection: 'dasbor',
    isParentLocked: false,
  },
  koordinator_akademik: {
    key: 'koordinator_akademik',
    label: 'Koordinator Akademik',
    shortLabel: 'Koord. Akad',
    userName: 'Ibu Laila Fitria, S.Psi',
    roleTitle: 'Koordinator Akademik',
    who: 'Koordinator kurikulum',
    coreAccess: 'Siklus belajar, bahan ajar Montessori, skrining, review harian & draf rapor',
    scopeNote: 'Kurikulum, bahan ajar & pembinaan',
    multiBranch: false,
    defaultSection: 'dasbor',
    isParentLocked: false,
  },
  guru: {
    key: 'guru',
    label: 'Guru',
    shortLabel: 'Guru',
    userName: 'Ibu Sari Wulandari',
    roleTitle: 'Guru Playgroup & Toddler',
    who: 'Guru/fasilitator kelas',
    coreAccess: 'Anak kelasnya, susun draf Daily Report, anekdotal, absensi & draf rapor',
    scopeNote: 'Portal Guru & Daily Reports kelas',
    multiBranch: false,
    defaultSection: 'portal-guru',
    isParentLocked: false,
  },
  staf_keuangan: {
    key: 'staf_keuangan',
    label: 'Staf Keuangan',
    shortLabel: 'Keuangan',
    userName: 'Bapak Dimas Prasetyo, S.E.',
    roleTitle: 'Staf Keuangan · Cabang Malang',
    who: 'Staf keuangan',
    coreAccess: 'Tagihan SPP, konfirmasi pembayaran, buku kas, payroll & surat tagihan',
    scopeNote: 'SPP, kwitansi & buku kas',
    multiBranch: false,
    defaultSection: 'keuangan',
    isParentLocked: false,
  },
  staf_hr: {
    key: 'staf_hr',
    label: 'Staf HR',
    shortLabel: 'Staf HR',
    userName: 'Ibu Melati Anggraini, S.Psi',
    roleTitle: 'Staf HR · SDM Cabang',
    who: 'Staf SDM',
    coreAccess: 'Data staf, akun pengguna staf, persetujuan cuti & kehadiran staf',
    scopeNote: 'Kepegawaian, cuti & akun staf',
    multiBranch: false,
    defaultSection: 'sdm',
    isParentLocked: false,
  },
  orang_tua: {
    key: 'orang_tua',
    label: 'Orang Tua',
    shortLabel: 'Orang Tua',
    userName: 'Ibu Ratna Dewi Kusuma',
    roleTitle: 'Wali Alya Putri Maharani',
    who: 'Wali murid',
    coreAccess: 'Balita Connect: terkunci khusus data anaknya sendiri saja',
    scopeNote: 'Terkunci khusus data anak sendiri',
    multiBranch: false,
    defaultSection: 'balita-connect',
    isParentLocked: true,
  },
};

/**
 * 105 pemetaan peran-izin (persis sesuai PRD Bab 03 & Bab 09):
 * 22 + 21 + 2 + 16 + 15 + 10 + 6 + 6 + 6 + 1 = 105 pemetaan.
 */
export const ROLE_PERMISSIONS: Record<DemoRole, readonly PermissionKey[]> = {
  // 22 izin: seluruh izin platform & sekolah, kecuali portal khusus wali murid
  super_admin: [
    PERMISSIONS.SYSTEM_SETTINGS,
    PERMISSIONS.BRANCHES_MANAGE,
    PERMISSIONS.USERS_MANAGE,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.INVESTOR_VIEW,
    PERMISSIONS.CHILDREN_VIEW,
    PERMISSIONS.CHILDREN_MANAGE,
    PERMISSIONS.ATTENDANCE_MANAGE,
    PERMISSIONS.ADMISSION_MANAGE,
    PERMISSIONS.DAILY_REPORTS_WRITE,
    PERMISSIONS.DAILY_REPORTS_APPROVE,
    PERMISSIONS.CURRICULUM_MANAGE,
    PERMISSIONS.ASSESSMENT_MANAGE,
    PERMISSIONS.REPORT_CARDS_WRITE,
    PERMISSIONS.REPORT_CARDS_APPROVE,
    PERMISSIONS.FINANCE_VIEW,
    PERMISSIONS.FINANCE_MANAGE,
    PERMISSIONS.HR_VIEW,
    PERMISSIONS.HR_MANAGE,
    PERMISSIONS.COMMS_MANAGE,
    PERMISSIONS.RULES_AILSA_MANAGE,
  ],

  // 21 izin: semua cabang & konsolidasi, tanpa system.settings & parent_portal
  owner: [
    PERMISSIONS.BRANCHES_MANAGE,
    PERMISSIONS.USERS_MANAGE,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.INVESTOR_VIEW,
    PERMISSIONS.CHILDREN_VIEW,
    PERMISSIONS.CHILDREN_MANAGE,
    PERMISSIONS.ATTENDANCE_MANAGE,
    PERMISSIONS.ADMISSION_MANAGE,
    PERMISSIONS.DAILY_REPORTS_WRITE,
    PERMISSIONS.DAILY_REPORTS_APPROVE,
    PERMISSIONS.CURRICULUM_MANAGE,
    PERMISSIONS.ASSESSMENT_MANAGE,
    PERMISSIONS.REPORT_CARDS_WRITE,
    PERMISSIONS.REPORT_CARDS_APPROVE,
    PERMISSIONS.FINANCE_VIEW,
    PERMISSIONS.FINANCE_MANAGE,
    PERMISSIONS.HR_VIEW,
    PERMISSIONS.HR_MANAGE,
    PERMISSIONS.COMMS_MANAGE,
    PERMISSIONS.RULES_AILSA_MANAGE,
  ],

  // 2 izin: baca-saja eksekutif lintas cabang
  investor: [PERMISSIONS.INVESTOR_VIEW, PERMISSIONS.REPORTS_VIEW],

  // 16 izin: operasional 1 cabang penuh (tanpa multi-cabang/investor/system.settings/draft guru)
  branch_manager: [
    PERMISSIONS.USERS_MANAGE,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.CHILDREN_VIEW,
    PERMISSIONS.CHILDREN_MANAGE,
    PERMISSIONS.ATTENDANCE_MANAGE,
    PERMISSIONS.ADMISSION_MANAGE,
    PERMISSIONS.DAILY_REPORTS_APPROVE,
    PERMISSIONS.CURRICULUM_MANAGE,
    PERMISSIONS.REPORT_CARDS_APPROVE,
    PERMISSIONS.FINANCE_VIEW,
    PERMISSIONS.FINANCE_MANAGE,
    PERMISSIONS.HR_VIEW,
    PERMISSIONS.HR_MANAGE,
    PERMISSIONS.COMMS_MANAGE,
    PERMISSIONS.RULES_AILSA_MANAGE,
  ],

  // 15 izin: akademik, review laporan, persetujuan rapor, SDM cabang & Ailsa (tanpa keuangan/cabang/pengguna)
  kepala_sekolah: [
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.CHILDREN_VIEW,
    PERMISSIONS.CHILDREN_MANAGE,
    PERMISSIONS.ATTENDANCE_MANAGE,
    PERMISSIONS.ADMISSION_MANAGE,
    PERMISSIONS.DAILY_REPORTS_WRITE,
    PERMISSIONS.DAILY_REPORTS_APPROVE,
    PERMISSIONS.CURRICULUM_MANAGE,
    PERMISSIONS.ASSESSMENT_MANAGE,
    PERMISSIONS.REPORT_CARDS_APPROVE,
    PERMISSIONS.HR_VIEW,
    PERMISSIONS.HR_MANAGE,
    PERMISSIONS.COMMS_MANAGE,
    PERMISSIONS.RULES_AILSA_MANAGE,
  ],

  // 10 izin: kurikulum, bahan ajar, skrining, review harian, draf rapor (tanpa terbit rapor/keuangan/SDM)
  koordinator_akademik: [
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.CHILDREN_VIEW,
    PERMISSIONS.ATTENDANCE_MANAGE,
    PERMISSIONS.DAILY_REPORTS_WRITE,
    PERMISSIONS.DAILY_REPORTS_APPROVE,
    PERMISSIONS.CURRICULUM_MANAGE,
    PERMISSIONS.ASSESSMENT_MANAGE,
    PERMISSIONS.REPORT_CARDS_WRITE,
    PERMISSIONS.COMMS_MANAGE,
    PERMISSIONS.RULES_AILSA_MANAGE,
  ],

  // 6 izin: kelasnya, draf daily report, observasi, absensi, draf rapor, chat wali
  guru: [
    PERMISSIONS.CHILDREN_VIEW,
    PERMISSIONS.ATTENDANCE_MANAGE,
    PERMISSIONS.DAILY_REPORTS_WRITE,
    PERMISSIONS.ASSESSMENT_MANAGE,
    PERMISSIONS.REPORT_CARDS_WRITE,
    PERMISSIONS.COMMS_MANAGE,
  ],

  // 6 izin: SPP, pembayaran, buku kas, rekap gaji, laporan & surat tagihan (tanpa persetujuan cuti/akademik)
  staf_keuangan: [
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.CHILDREN_VIEW,
    PERMISSIONS.FINANCE_VIEW,
    PERMISSIONS.FINANCE_MANAGE,
    PERMISSIONS.HR_VIEW,
    PERMISSIONS.COMMS_MANAGE,
  ],

  // 6 izin: staf, akun pengguna, cuti, kehadiran staf, laporan & komunikasi internal (tanpa SPP/anak)
  staf_hr: [
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.ATTENDANCE_MANAGE,
    PERMISSIONS.HR_VIEW,
    PERMISSIONS.HR_MANAGE,
    PERMISSIONS.USERS_MANAGE,
    PERMISSIONS.COMMS_MANAGE,
  ],

  // 1 izin: terkunci ketat ke Balita Connect anaknya sendiri
  orang_tua: [PERMISSIONS.PARENT_PORTAL_OWN_CHILD],
};

/**
 * Pemetaan izin minimum agar suatu modul tampil di navigasi & boleh diakses.
 * Pengguna harus memiliki minimal satu izin yang terdaftar pada modul tersebut.
 */
export const SECTION_REQUIRED_PERMISSIONS: Record<
  NavSectionId,
  readonly PermissionKey[]
> = {
  dasbor: [
    PERMISSIONS.CHILDREN_VIEW,
    PERMISSIONS.FINANCE_VIEW,
    PERMISSIONS.HR_VIEW,
  ],
  'portal-guru': [PERMISSIONS.DAILY_REPORTS_WRITE],
  laporan: [PERMISSIONS.REPORTS_VIEW],
  investor: [PERMISSIONS.INVESTOR_VIEW],
  'daily-reports': [
    PERMISSIONS.DAILY_REPORTS_WRITE,
    PERMISSIONS.DAILY_REPORTS_APPROVE,
  ],
  akademik: [PERMISSIONS.CURRICULUM_MANAGE, PERMISSIONS.ASSESSMENT_MANAGE],
  'bahan-ajar': [PERMISSIONS.CURRICULUM_MANAGE, PERMISSIONS.DAILY_REPORTS_WRITE],
  anekdotal: [PERMISSIONS.ASSESSMENT_MANAGE],
  'minat-bakat': [PERMISSIONS.ASSESSMENT_MANAGE],
  skrining: [PERMISSIONS.ASSESSMENT_MANAGE],
  rapor: [PERMISSIONS.REPORT_CARDS_WRITE, PERMISSIONS.REPORT_CARDS_APPROVE],
  refleksi: [PERMISSIONS.ASSESSMENT_MANAGE],
  'papan-poin': [PERMISSIONS.ASSESSMENT_MANAGE],
  anak: [PERMISSIONS.CHILDREN_VIEW],
  absensi: [PERMISSIONS.ATTENDANCE_MANAGE],
  admission: [PERMISSIONS.ADMISSION_MANAGE],
  kalender: [
    PERMISSIONS.COMMS_MANAGE,
    PERMISSIONS.ADMISSION_MANAGE,
    PERMISSIONS.ATTENDANCE_MANAGE,
  ],
  event: [PERMISSIONS.COMMS_MANAGE],
  keuangan: [PERMISSIONS.FINANCE_VIEW],
  sdm: [PERMISSIONS.HR_VIEW],
  'balita-connect': [PERMISSIONS.PARENT_PORTAL_OWN_CHILD],
  komunikasi: [PERMISSIONS.COMMS_MANAGE],
  surat: [PERMISSIONS.COMMS_MANAGE],
  peraturan: [PERMISSIONS.RULES_AILSA_MANAGE],
  masukan: [PERMISSIONS.COMMS_MANAGE],
  ailsa: [PERMISSIONS.RULES_AILSA_MANAGE],
  cabang: [PERMISSIONS.BRANCHES_MANAGE],
  pengguna: [PERMISSIONS.USERS_MANAGE],
  audit: [PERMISSIONS.AUDIT_VIEW],
  pengaturan: [
    PERMISSIONS.SYSTEM_SETTINGS,
    PERMISSIONS.USERS_MANAGE,
    PERMISSIONS.AUDIT_VIEW,
  ],
};

export const TOTAL_ROLE_PERMISSION_MAPPINGS: number = ROLE_ORDER.reduce(
  (sum, role) => sum + ROLE_PERMISSIONS[role].length,
  0
);

export function hasPermission(
  role: DemoRole,
  permission: PermissionKey
): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function hasAnyPermission(
  role: DemoRole,
  permissions: readonly PermissionKey[]
): boolean {
  return permissions.some((p) => hasPermission(role, p));
}

export function canAccessSection(
  role: DemoRole,
  section: NavSectionId
): boolean {
  if (role === 'orang_tua') {
    return section === 'balita-connect';
  }
  const required = SECTION_REQUIRED_PERMISSIONS[section];
  return hasAnyPermission(role, required);
}

export function canViewAllBranches(role: DemoRole): boolean {
  return ROLE_SPECS[role].multiBranch;
}

export function getRolePermissions(role: DemoRole): readonly PermissionKey[] {
  return ROLE_PERMISSIONS[role];
}

export function getAllowedSections(role: DemoRole): NavSectionId[] {
  return (Object.keys(SECTION_REQUIRED_PERMISSIONS) as NavSectionId[]).filter(
    (sec) => canAccessSection(role, sec)
  );
}

export function getPermissionSpec(
  permission: PermissionKey
): PermissionSpec | undefined {
  return PERMISSION_SPECS.find((p) => p.key === permission);
}

export function getRbacRoleSummaryList(): RbacRoleSpec[] {
  return ROLE_ORDER.map((key) => {
    const spec = ROLE_SPECS[key];
    return {
      key,
      label: spec.label,
      who: spec.who,
      coreAccess: spec.coreAccess,
      permissionCount: ROLE_PERMISSIONS[key].length,
    };
  });
}
