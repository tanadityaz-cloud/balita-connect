import { formatRupiah } from '@/lib/utils';
import type {
  KnowledgeEntry,
  OnboardingAcademicPeriodData,
  OnboardingInitialUsersData,
  OnboardingOfficialFeesData,
  OnboardingOrgBranchData,
  OnboardingProgramConfig,
  OnboardingSetupState,
  OnboardingStepNumber,
  ProgramLevel,
} from '@/lib/types';

export const ONBOARDING_PROGRAM_LEVELS: ProgramLevel[] = [
  'Toddler',
  'Playgroup',
  'TK A',
  'TK B',
];

export const OFFICIAL_FEES_KB_ID = 'kb-biaya-resmi-penyiapan';

export interface OnboardingStepMeta {
  step: OnboardingStepNumber;
  title: string;
  shortTitle: string;
  subtitle: string;
}

export const ONBOARDING_STEPS: OnboardingStepMeta[] = [
  {
    step: 1,
    title: 'Organisasi & Cabang Pertama',
    shortTitle: 'Organisasi & Cabang',
    subtitle: 'Identitas sekolah induk, lokasi cabang pertama, dan kontak resmi.',
  },
  {
    step: 2,
    title: 'Program & Kelas',
    shortTitle: 'Program & Kelas',
    subtitle: 'Aktifkan jenjang Toddler, Playgroup, TK A, TK B beserta daftar kelasnya.',
  },
  {
    step: 3,
    title: 'Tahun Ajaran & Periode Berjalan',
    shortTitle: 'Tahun Ajaran',
    subtitle: 'Tentukan tahun ajaran, semester berjalan, serta tanggal mulai dan selesai.',
  },
  {
    step: 4,
    title: 'Pengguna Pertama (Kepsek & Keuangan)',
    shortTitle: 'Pengguna Awal',
    subtitle: 'Tetapkan atau undang akun Kepala Sekolah dan Staf Keuangan lewat email Google.',
  },
  {
    step: 5,
    title: 'Biaya Resmi & Bank Pengetahuan Ailsa',
    shortTitle: 'Biaya Resmi',
    subtitle: 'Atur SPP per program dan biaya pendaftaran yang akan diteruskan ke Bank Pengetahuan Ailsa.',
  },
  {
    step: 6,
    title: 'Penyiapan Selesai',
    shortTitle: 'Selesai',
    subtitle: 'Tinjau seluruh pengaturan dan buka dasbor dengan panduan 3 alur pertama.',
  },
];

export function createEmptyOnboardingSetupState(): OnboardingSetupState {
  return {
    status: 'not_started',
    currentStep: 1,
    completedSteps: [],
    pausedForLater: false,
    orgBranch: {
      branchId: '',
      organizationName: '',
      branchName: '',
      shortName: '',
      city: '',
      address: '',
      phone: '',
      contactEmail: '',
    },
    programs: ONBOARDING_PROGRAM_LEVELS.map((program) => ({
      program,
      enabled: false,
      classrooms: [],
    })),
    academicPeriod: {
      academicYear: '',
      semesterLabel: '',
      startDate: '',
      endDate: '',
    },
    initialUsers: {
      kepalaSekolah: {
        staffId: '',
        name: '',
        email: '',
      },
      stafKeuangan: {
        staffId: '',
        name: '',
        email: '',
      },
    },
    officialFees: {
      registrationFee: null,
      sppByProgram: {},
      paymentDueDay: null,
      feeNotes: '',
    },
  };
}

export function normalizeOnboardingSetupState(raw: unknown): OnboardingSetupState {
  const empty = createEmptyOnboardingSetupState();
  if (!raw || typeof raw !== 'object') return empty;
  const obj = raw as Partial<OnboardingSetupState>;

  const rawPrograms = Array.isArray(obj.programs) ? obj.programs : [];
  const programs: OnboardingProgramConfig[] = ONBOARDING_PROGRAM_LEVELS.map((level) => {
    const found = rawPrograms.find((p) => p && p.program === level);
    if (!found) {
      return { program: level, enabled: false, classrooms: [] };
    }
    return {
      program: level,
      enabled: Boolean(found.enabled),
      classrooms: Array.isArray(found.classrooms)
        ? found.classrooms
            .filter((c) => c && typeof c === 'object')
            .map((c, idx) => ({
              id: typeof c.id === 'string' && c.id ? c.id : `kelas-${level.toLowerCase().replace(/\s+/g, '-')}-${idx + 1}`,
              name: typeof c.name === 'string' ? c.name : '',
              capacity: typeof c.capacity === 'number' && Number.isFinite(c.capacity) ? c.capacity : 0,
            }))
        : [],
    };
  });

  const completedSteps = Array.isArray(obj.completedSteps)
    ? Array.from(
        new Set(
          obj.completedSteps.filter(
            (s): s is OnboardingStepNumber =>
              typeof s === 'number' && [1, 2, 3, 4, 5, 6].includes(s)
          )
        )
      ).sort((a, b) => a - b)
    : [];

  const currentStep: OnboardingStepNumber =
    typeof obj.currentStep === 'number' && [1, 2, 3, 4, 5, 6].includes(obj.currentStep)
      ? obj.currentStep
      : 1;

  const status: OnboardingSetupState['status'] =
    obj.status === 'completed' || obj.status === 'in_progress' || obj.status === 'not_started'
      ? obj.status
      : completedSteps.length > 0
      ? 'in_progress'
      : 'not_started';

  return {
    status,
    currentStep,
    completedSteps,
    pausedForLater: Boolean(obj.pausedForLater),
    orgBranch: {
      branchId: typeof obj.orgBranch?.branchId === 'string' ? obj.orgBranch.branchId : '',
      organizationName:
        typeof obj.orgBranch?.organizationName === 'string'
          ? obj.orgBranch.organizationName
          : '',
      branchName: typeof obj.orgBranch?.branchName === 'string' ? obj.orgBranch.branchName : '',
      shortName: typeof obj.orgBranch?.shortName === 'string' ? obj.orgBranch.shortName : '',
      city: typeof obj.orgBranch?.city === 'string' ? obj.orgBranch.city : '',
      address: typeof obj.orgBranch?.address === 'string' ? obj.orgBranch.address : '',
      phone: typeof obj.orgBranch?.phone === 'string' ? obj.orgBranch.phone : '',
      contactEmail:
        typeof obj.orgBranch?.contactEmail === 'string' ? obj.orgBranch.contactEmail : '',
    },
    programs,
    academicPeriod: {
      academicYear:
        typeof obj.academicPeriod?.academicYear === 'string'
          ? obj.academicPeriod.academicYear
          : '',
      semesterLabel:
        typeof obj.academicPeriod?.semesterLabel === 'string'
          ? obj.academicPeriod.semesterLabel
          : '',
      startDate:
        typeof obj.academicPeriod?.startDate === 'string' ? obj.academicPeriod.startDate : '',
      endDate:
        typeof obj.academicPeriod?.endDate === 'string' ? obj.academicPeriod.endDate : '',
    },
    initialUsers: {
      kepalaSekolah: {
        staffId:
          typeof obj.initialUsers?.kepalaSekolah?.staffId === 'string'
            ? obj.initialUsers.kepalaSekolah.staffId
            : '',
        name:
          typeof obj.initialUsers?.kepalaSekolah?.name === 'string'
            ? obj.initialUsers.kepalaSekolah.name
            : '',
        email:
          typeof obj.initialUsers?.kepalaSekolah?.email === 'string'
            ? obj.initialUsers.kepalaSekolah.email
            : '',
      },
      stafKeuangan: {
        staffId:
          typeof obj.initialUsers?.stafKeuangan?.staffId === 'string'
            ? obj.initialUsers.stafKeuangan.staffId
            : '',
        name:
          typeof obj.initialUsers?.stafKeuangan?.name === 'string'
            ? obj.initialUsers.stafKeuangan.name
            : '',
        email:
          typeof obj.initialUsers?.stafKeuangan?.email === 'string'
            ? obj.initialUsers.stafKeuangan.email
            : '',
      },
    },
    officialFees: {
      registrationFee:
        typeof obj.officialFees?.registrationFee === 'number' &&
        Number.isFinite(obj.officialFees.registrationFee)
          ? obj.officialFees.registrationFee
          : null,
      sppByProgram:
        obj.officialFees?.sppByProgram && typeof obj.officialFees.sppByProgram === 'object'
          ? { ...obj.officialFees.sppByProgram }
          : {},
      paymentDueDay:
        typeof obj.officialFees?.paymentDueDay === 'number' &&
        Number.isFinite(obj.officialFees.paymentDueDay)
          ? obj.officialFees.paymentDueDay
          : null,
      feeNotes:
        typeof obj.officialFees?.feeNotes === 'string' ? obj.officialFees.feeNotes : '',
      knowledgeEntryId:
        typeof obj.officialFees?.knowledgeEntryId === 'string'
          ? obj.officialFees.knowledgeEntryId
          : undefined,
    },
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : undefined,
    completedAt: typeof obj.completedAt === 'string' ? obj.completedAt : undefined,
  };
}

/**
 * Strict sequential access gate: Step N can only be opened once Steps 1..(N-1) are all completed.
 */
export function canAccessOnboardingStep(
  step: OnboardingStepNumber,
  completedSteps: OnboardingStepNumber[]
): boolean {
  if (step === 1) return true;
  for (let prev = 1; prev < step; prev += 1) {
    if (!completedSteps.includes(prev as OnboardingStepNumber)) {
      return false;
    }
  }
  return true;
}

export function getHighestUnlockedStep(
  completedSteps: OnboardingStepNumber[]
): OnboardingStepNumber {
  let highest: OnboardingStepNumber = 1;
  for (const step of [2, 3, 4, 5, 6] as OnboardingStepNumber[]) {
    if (canAccessOnboardingStep(step, completedSteps)) {
      highest = step;
    } else {
      break;
    }
  }
  return highest;
}

export function getOnboardingProgressPercent(state: OnboardingSetupState): number {
  if (state.status === 'completed') return 100;
  const coreDone = ([1, 2, 3, 4, 5] as OnboardingStepNumber[]).filter((s) =>
    state.completedSteps.includes(s)
  ).length;
  if (coreDone === 5) return 95;
  return coreDone * 20;
}

export function getCompletedCoreStepsCount(state: OnboardingSetupState): number {
  return ([1, 2, 3, 4, 5] as OnboardingStepNumber[]).filter((s) =>
    state.completedSteps.includes(s)
  ).length;
}

export interface StepValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  summaryError?: string;
}

const EMAIL_PATTERN = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

export function validateOnboardingStep1(
  data: OnboardingOrgBranchData
): StepValidationResult {
  const errors: Record<string, string> = {};
  if (data.organizationName.trim().length < 2) {
    errors.organizationName = 'Isi nama organisasi atau yayasan (minimal 2 karakter).';
  }
  if (data.branchName.trim().length < 2) {
    errors.branchName = 'Isi nama cabang pertama (minimal 2 karakter).';
  }
  if (data.city.trim().length < 2) {
    errors.city = 'Isi nama kota atau kabupaten cabang.';
  }
  if (data.address.trim().length < 5) {
    errors.address = 'Isi alamat lengkap cabang (minimal 5 karakter).';
  }
  const phoneDigits = data.phone.replace(/\D/g, '');
  if (phoneDigits.length < 7) {
    errors.phone = 'Isi nomor telepon atau WhatsApp aktif cabang (minimal 7 digit).';
  }
  if (data.contactEmail.trim() && !EMAIL_PATTERN.test(data.contactEmail.trim())) {
    errors.contactEmail = 'Format email kontak cabang tidak valid.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    summaryError:
      Object.keys(errors).length > 0
        ? 'Lengkapi identitas organisasi, alamat, dan kontak cabang pertama terlebih dahulu.'
        : undefined,
  };
}

export function validateOnboardingStep2(
  programs: OnboardingProgramConfig[]
): StepValidationResult {
  const errors: Record<string, string> = {};
  const enabledPrograms = programs.filter((p) => p.enabled);

  if (enabledPrograms.length === 0) {
    errors.programs = 'Aktifkan minimal 1 program (Toddler, Playgroup, TK A, atau TK B).';
  }

  for (const prog of enabledPrograms) {
    if (prog.classrooms.length === 0) {
      errors[`program-${prog.program}`] = `Tambahkan minimal 1 kelas untuk program ${prog.program}.`;
      continue;
    }
    const invalidRoom = prog.classrooms.find((c) => c.name.trim().length < 2);
    if (invalidRoom) {
      errors[`program-${prog.program}`] = `Setiap kelas di program ${prog.program} wajib memiliki nama kelas (minimal 2 karakter).`;
      continue;
    }
    const invalidCapacity = prog.classrooms.find(
      (c) => !Number.isFinite(c.capacity) || c.capacity < 1 || c.capacity > 60
    );
    if (invalidCapacity) {
      errors[`program-${prog.program}`] = `Kapasitas kelas di program ${prog.program} harus antara 1 sampai 60 anak.`;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    summaryError:
      Object.keys(errors).length > 0
        ? 'Pilih minimal satu program dan pastikan setiap program aktif memiliki minimal satu kelas.'
        : undefined,
  };
}

export function validateOnboardingStep3(
  data: OnboardingAcademicPeriodData
): StepValidationResult {
  const errors: Record<string, string> = {};
  if (data.academicYear.trim().length < 4) {
    errors.academicYear = 'Isi tahun ajaran berjalan (format contoh: 2026/2027).';
  }
  if (!data.semesterLabel.trim()) {
    errors.semesterLabel = 'Pilih periode atau semester yang sedang berjalan.';
  }
  if (!data.startDate) {
    errors.startDate = 'Pilih tanggal mulai periode ajaran.';
  }
  if (!data.endDate) {
    errors.endDate = 'Pilih tanggal berakhir periode ajaran.';
  }
  if (data.startDate && data.endDate && data.endDate <= data.startDate) {
    errors.endDate = 'Tanggal berakhir harus lebih akhir dari tanggal mulai.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    summaryError:
      Object.keys(errors).length > 0
        ? 'Lengkapi tahun ajaran, semester berjalan, dan rentang tanggal periode.'
        : undefined,
  };
}

export function validateOnboardingStep4(
  data: OnboardingInitialUsersData
): StepValidationResult {
  const errors: Record<string, string> = {};
  const ksEmail = data.kepalaSekolah.email.trim().toLowerCase();
  const finEmail = data.stafKeuangan.email.trim().toLowerCase();

  if (data.kepalaSekolah.name.trim().length < 2) {
    errors.kepalaSekolahName = 'Isi nama lengkap Kepala Sekolah.';
  }
  if (!EMAIL_PATTERN.test(ksEmail)) {
    errors.kepalaSekolahEmail = 'Isi alamat email Google yang valid untuk Kepala Sekolah.';
  }

  if (data.stafKeuangan.name.trim().length < 2) {
    errors.stafKeuanganName = 'Isi nama lengkap Staf Keuangan.';
  }
  if (!EMAIL_PATTERN.test(finEmail)) {
    errors.stafKeuanganEmail = 'Isi alamat email Google yang valid untuk Staf Keuangan.';
  }

  if (ksEmail && finEmail && ksEmail === finEmail) {
    errors.stafKeuanganEmail =
      'Gunakan email berbeda untuk Kepala Sekolah dan Staf Keuangan agar pemisahan peran jelas.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    summaryError:
      Object.keys(errors).length > 0
        ? 'Lengkapi nama dan email Google untuk Kepala Sekolah serta Staf Keuangan.'
        : undefined,
  };
}

export function validateOnboardingStep5(
  data: OnboardingOfficialFeesData,
  enabledPrograms: ProgramLevel[]
): StepValidationResult {
  const errors: Record<string, string> = {};

  if (enabledPrograms.length === 0) {
    errors.programs = 'Selesaikan Langkah 2 (Program & Kelas) terlebih dahulu.';
  }

  if (
    data.registrationFee === null ||
    !Number.isFinite(data.registrationFee) ||
    data.registrationFee < 0
  ) {
    errors.registrationFee = 'Isi nominal biaya pendaftaran resmi (angka >= 0).';
  }

  for (const prog of enabledPrograms) {
    const val = data.sppByProgram[prog];
    if (typeof val !== 'number' || !Number.isFinite(val) || val <= 0) {
      errors[`spp-${prog}`] = `Isi nominal SPP bulanan resmi untuk program ${prog} (lebih dari Rp 0).`;
    }
  }

  if (
    data.paymentDueDay !== null &&
    (!Number.isInteger(data.paymentDueDay) || data.paymentDueDay < 1 || data.paymentDueDay > 28)
  ) {
    errors.paymentDueDay = 'Tanggal jatuh tempo bulanan harus antara tanggal 1 sampai 28.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    summaryError:
      Object.keys(errors).length > 0
        ? 'Lengkapi biaya pendaftaran dan nominal SPP resmi untuk seluruh program aktif.'
        : undefined,
  };
}

/**
 * Generates the official Ailsa Knowledge Base document from Step 5 official fees.
 * Always starts with status 'menunggu_persetujuan' per Bab 08 governance.
 */
export function buildOfficialFeesKnowledgeEntry(
  state: OnboardingSetupState
): KnowledgeEntry {
  const branchName =
    state.orgBranch.branchName.trim() ||
    state.orgBranch.organizationName.trim() ||
    'Sekolah';
  const orgName = state.orgBranch.organizationName.trim() || branchName;
  const periodLabel = [
    state.academicPeriod.academicYear.trim(),
    state.academicPeriod.semesterLabel.trim(),
  ]
    .filter(Boolean)
    .join(' · ');

  const enabledConfigs = state.programs.filter((p) => p.enabled);
  const sppLines = enabledConfigs.map((cfg) => {
    const amount = state.officialFees.sppByProgram[cfg.program] || 0;
    const roomNames = cfg.classrooms.map((c) => c.name.trim()).filter(Boolean);
    const roomSuffix = roomNames.length > 0 ? ` (Kelas: ${roomNames.join(', ')})` : '';
    return `- Program ${cfg.program}${roomSuffix}: SPP ${formatRupiah(amount)} per bulan`;
  });

  const regFee = state.officialFees.registrationFee ?? 0;
  const dueLine = state.officialFees.paymentDueDay
    ? `Jatuh tempo pembayaran SPP setiap tanggal ${state.officialFees.paymentDueDay} setiap bulan.`
    : '';
  const notesLine = state.officialFees.feeNotes.trim()
    ? `Ketentuan tambahan: ${state.officialFees.feeNotes.trim()}`
    : '';

  const contentParts = [
    `Informasi biaya resmi ${orgName} (${branchName})${periodLabel ? ` untuk tahun ajaran ${periodLabel}` : ''}.`,
    `Biaya pendaftaran resmi: ${formatRupiah(regFee)}.`,
    'Rincian SPP bulanan per program:',
    ...sppLines,
    dueLine,
    notesLine,
    state.orgBranch.phone.trim()
      ? `Kontak administrasi cabang: ${state.orgBranch.phone.trim()}.`
      : '',
  ].filter(Boolean);

  const keywords = Array.from(
    new Set(
      [
        'biaya',
        'spp',
        'pendaftaran',
        'uang pangkal',
        'tarif',
        ...enabledConfigs.map((c) => c.program.toLowerCase()),
        ...branchName
          .toLowerCase()
          .split(/\s+/)
          .filter((w) => w.length >= 3),
      ].slice(0, 20)
    )
  );

  return {
    id: OFFICIAL_FEES_KB_ID,
    title: `Biaya Resmi dan SPP ${branchName}${
      state.academicPeriod.academicYear.trim()
        ? ` (${state.academicPeriod.academicYear.trim()})`
        : ''
    }`.slice(0, 180),
    category: 'Biaya',
    status: 'menunggu_persetujuan',
    keywords,
    content: contentParts.join('\n').slice(0, 1950),
    updatedAt: new Date().toISOString().slice(0, 10),
    approvedBy: undefined,
  };
}

export function slugifyBranchId(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
  return cleaned ? `cabang-${cleaned}` : `cabang-${Date.now()}`;
}
