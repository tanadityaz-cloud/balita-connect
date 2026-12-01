import type {
  AuditEntityType,
  AuditFieldChange,
  AuditLogEntry,
  CashBookEntry,
  CashBookSourceType,
  DailyReport,
  Invoice,
} from '@/lib/types';

export const ALLOWED_CASHBOOK_SOURCES: readonly CashBookSourceType[] = [
  'manual',
  'tagihan',
  'spp_massal',
  'nota',
  'payroll',
  'konfirmasi_online',
] as const;

export interface PublishRequirementFailure {
  code:
    | 'FACILITATOR_REQUIRED'
    | 'ACTIVITY_REQUIRED'
    | 'STARRED_APPARATUS_REQUIRED'
    | 'PHOTO_REQUIRED';
  label: string;
  detail: string;
}

export interface PublishGateResult {
  ok: boolean;
  hasFacilitator: boolean;
  hasActivity: boolean;
  hasStarredApparatus: boolean;
  photoCount: number;
  unmetRequirements: PublishRequirementFailure[];
}

export function isAllowedCashBookSource(
  value: unknown
): value is CashBookSourceType {
  return (
    typeof value === 'string' &&
    (ALLOWED_CASHBOOK_SOURCES as readonly string[]).includes(value)
  );
}

export function formatServerAuditTimestamp(now: Date = new Date()): {
  display: string;
  iso: string;
  dateYmd: string;
} {
  const iso = now.toISOString();
  const dateYmd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')}`;

  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
  ];
  const dd = String(now.getDate()).padStart(2, '0');
  const mon = months[now.getMonth()] || 'Nov';
  const yyyy = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');

  return {
    display: `${dd} ${mon} ${yyyy}, ${hh}:${mm}`,
    iso,
    dateYmd,
  };
}

/**
 * Server-side authoritative validation for Daily Report publish gate (PRD Bab 05).
 * Returns structured list of every unmet requirement so client UI & logs show exact gaps.
 */
export function validateDailyReportPublishGate(
  report: Partial<DailyReport> | null | undefined
): PublishGateResult {
  const unmetRequirements: PublishRequirementFailure[] = [];

  const facilitatorId =
    typeof report?.facilitatorId === 'string' ? report.facilitatorId.trim() : '';
  const hasFacilitator = facilitatorId.length > 0;
  if (!hasFacilitator) {
    unmetRequirements.push({
      code: 'FACILITATOR_REQUIRED',
      label: 'Fasilitator utama belum dipilih',
      detail: 'Pilih minimal 1 guru pendamping sebagai fasilitator utama hari ini.',
    });
  }

  const activities = Array.isArray(report?.activities) ? report.activities : [];
  const hasActivity = activities.length >= 1;
  if (!hasActivity) {
    unmetRequirements.push({
      code: 'ACTIVITY_REQUIRED',
      label: 'Belum ada aktivitas Montessori yang dicatat',
      detail: 'Tambahkan minimal 1 aktivitas harian anak sebelum menerbitkan laporan.',
    });
  }

  const hasStarredApparatus = activities.some(
    (act) =>
      Boolean(act && act.isStarred === true) &&
      typeof act?.apparatus === 'string' &&
      act.apparatus.trim().length > 0
  );
  if (!hasStarredApparatus) {
    unmetRequirements.push({
      code: 'STARRED_APPARATUS_REQUIRED',
      label: 'Belum ada aktivitas berbintang dengan apparatus terisi',
      detail:
        'Tandai bintang (Aktivitas Utama) pada minimal 1 aktivitas dan pilih apparatus dari katalog Montessori.',
    });
  }

  const photos = Array.isArray(report?.photos) ? report.photos : [];
  const validPhotos = photos.filter(
    (p) => p && typeof p.url === 'string' && p.url.trim().length > 0
  );
  const photoCount = validPhotos.length;
  if (photoCount < 1) {
    unmetRequirements.push({
      code: 'PHOTO_REQUIRED',
      label: 'Belum ada minimal 1 foto dokumentasi terlampir',
      detail: 'Unggah atau lampirkan minimal 1 foto dokumentasi kegiatan anak.',
    });
  }

  return {
    ok: unmetRequirements.length === 0,
    hasFacilitator,
    hasActivity,
    hasStarredApparatus,
    photoCount,
    unmetRequirements,
  };
}

export interface PublishChecklistEvaluation {
  hasFacilitator: boolean;
  hasStarredApparatus: boolean;
  hasPhoto: boolean;
  canPublish: boolean;
  missing: string[];
}

/**
 * Pure 3-requirement checklist evaluator shared between UI and regression tests:
 * (1) main facilitator selected, (2) >= 1 starred activity with apparatus, (3) >= 1 valid photo.
 */
export function evaluatePublishChecklist(
  report: Partial<DailyReport> | null | undefined
): PublishChecklistEvaluation {
  const gate = validateDailyReportPublishGate(report);
  const hasPhoto = gate.photoCount >= 1;
  const missing: string[] = [];
  if (!gate.hasFacilitator) missing.push('Fasilitator utama belum dipilih');
  if (!gate.hasStarredApparatus) {
    missing.push('Belum ada minimal 1 aktivitas berbintang dengan apparatus');
  }
  if (!hasPhoto) missing.push('Belum ada minimal 1 foto dokumentasi terlampir');

  return {
    hasFacilitator: gate.hasFacilitator,
    hasStarredApparatus: gate.hasStarredApparatus,
    hasPhoto,
    canPublish: gate.hasFacilitator && gate.hasStarredApparatus && hasPhoto,
    missing,
  };
}

export interface CashBookValidationResult {
  ok: boolean;
  error?: string;
  allowedSources: readonly CashBookSourceType[];
  normalizedEntry?: CashBookEntry;
}

/**
 * Server-side authoritative validation for Cash Book entries.
 * Strictly enforces the 6 PRD sourceType values.
 */
export function validateCashBookEntryServer(
  input: Record<string, unknown> | null | undefined
): CashBookValidationResult {
  if (!input || typeof input !== 'object') {
    return {
      ok: false,
      error: 'Payload transaksi Buku Kas tidak valid.',
      allowedSources: ALLOWED_CASHBOOK_SOURCES,
    };
  }

  const rawSource = input.sourceType;
  if (!isAllowedCashBookSource(rawSource)) {
    const shown =
      typeof rawSource === 'string' && rawSource.trim()
        ? `"${rawSource.trim()}"`
        : '(kosong)';
    return {
      ok: false,
      error: `Sumber buku kas ${shown} ditolak server. Nilai yang diizinkan hanya: ${ALLOWED_CASHBOOK_SOURCES.join(', ')}.`,
      allowedSources: ALLOWED_CASHBOOK_SOURCES,
    };
  }

  const type = input.type;
  if (type !== 'masuk' && type !== 'keluar') {
    return {
      ok: false,
      error: 'Tipe arus kas harus bernilai "masuk" atau "keluar".',
      allowedSources: ALLOWED_CASHBOOK_SOURCES,
    };
  }

  const branchId =
    typeof input.branchId === 'string' ? input.branchId.trim() : '';
  if (!branchId || branchId.length > 64) {
    return {
      ok: false,
      error: 'Cabang transaksi Buku Kas wajib ditentukan.',
      allowedSources: ALLOWED_CASHBOOK_SOURCES,
    };
  }

  const description =
    typeof input.description === 'string' ? input.description.trim() : '';
  if (!description || description.length > 300) {
    return {
      ok: false,
      error: 'Deskripsi transaksi Buku Kas wajib diisi (maks 300 karakter).',
      allowedSources: ALLOWED_CASHBOOK_SOURCES,
    };
  }

  const reference =
    typeof input.reference === 'string' ? input.reference.trim() : '';
  if (!reference || reference.length > 80) {
    return {
      ok: false,
      error: 'Nomor referensi transaksi Buku Kas wajib diisi (maks 80 karakter).',
      allowedSources: ALLOWED_CASHBOOK_SOURCES,
    };
  }

  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 500000000) {
    return {
      ok: false,
      error: 'Nominal Buku Kas harus berupa angka positif hingga Rp500.000.000.',
      allowedSources: ALLOWED_CASHBOOK_SOURCES,
    };
  }

  const { dateYmd } = formatServerAuditTimestamp();
  const date =
    typeof input.date === 'string' && input.date.trim().length >= 8
      ? input.date.trim().slice(0, 32)
      : dateYmd;

  const rawId = typeof input.id === 'string' ? input.id.trim() : '';
  const id =
    rawId && /^[a-zA-Z0-9_-]{1,128}$/.test(rawId)
      ? rawId
      : `kas-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;

  return {
    ok: true,
    allowedSources: ALLOWED_CASHBOOK_SOURCES,
    normalizedEntry: {
      id,
      branchId,
      date,
      type,
      sourceType: rawSource,
      description,
      amount: Math.round(amount),
      reference,
    },
  };
}

export interface SppSettlementResult {
  ok: boolean;
  statusCode: number;
  error?: string;
  settledInvoice?: Invoice;
  cashBookEntry?: CashBookEntry;
}

/**
 * Server-side SPP confirmation rule:
 * Automatically marks invoice as lunas, issues a canonical receipt number,
 * and constructs the matching Cash Book entry with sourceType "tagihan".
 */
export function buildSppSettlementServer(params: {
  invoice: Partial<Invoice> | null | undefined;
  childName?: string;
  paymentMethod?: string;
  sourceType?: CashBookSourceType;
}): SppSettlementResult {
  const { invoice, childName } = params;
  if (!invoice || typeof invoice !== 'object') {
    return {
      ok: false,
      statusCode: 400,
      error: 'Data tagihan SPP tidak ditemukan pada permintaan.',
    };
  }

  if (invoice.status === 'lunas') {
    return {
      ok: false,
      statusCode: 409,
      error: `Tagihan ${invoice.invoiceNumber || invoice.id} sudah berstatus Lunas dan telah memiliki kwitansi ${invoice.receiptNumber || ''}.`,
    };
  }

  const id = typeof invoice.id === 'string' ? invoice.id.trim() : '';
  const invoiceNumber =
    typeof invoice.invoiceNumber === 'string' ? invoice.invoiceNumber.trim() : '';
  const branchId =
    typeof invoice.branchId === 'string' ? invoice.branchId.trim() : '';
  const childId =
    typeof invoice.childId === 'string' ? invoice.childId.trim() : '';
  const period = typeof invoice.period === 'string' ? invoice.period.trim() : '';
  const amount = Number(invoice.amount);

  if (
    !id ||
    !invoiceNumber ||
    !branchId ||
    !childId ||
    !period ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Struktur tagihan SPP tidak lengkap atau nominal tidak valid.',
    };
  }

  const chosenSource: CashBookSourceType = params.sourceType || 'tagihan';
  if (!isAllowedCashBookSource(chosenSource)) {
    return {
      ok: false,
      statusCode: 400,
      error: `Sumber buku kas "${String(chosenSource)}" tidak diizinkan.`,
    };
  }

  const { dateYmd } = formatServerAuditTimestamp();
  const cleanNum = invoiceNumber.replace(/^INV-/, '').replace(/[^a-zA-Z0-9-]/g, '');
  const receiptNumber =
    typeof invoice.receiptNumber === 'string' && invoice.receiptNumber.trim().length >= 3
      ? invoice.receiptNumber.trim()
      : `KWT-${cleanNum || Date.now().toString().slice(-6)}`;

  const paymentMethod =
    typeof params.paymentMethod === 'string' && params.paymentMethod.trim()
      ? params.paymentMethod.trim().slice(0, 80)
      : invoice.paymentMethod || 'Konfirmasi Staf Keuangan';

  const settledInvoice: Invoice = {
    id,
    invoiceNumber,
    branchId,
    childId,
    program: invoice.program || 'Playgroup',
    period,
    amount: Math.round(amount),
    dueDate: invoice.dueDate || dateYmd,
    status: 'lunas',
    paidAt: dateYmd,
    paymentMethod,
    receiptNumber,
  };

  const cashCheck = validateCashBookEntryServer({
    id: `kas-tag-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
    branchId,
    date: dateYmd,
    type: 'masuk',
    sourceType: chosenSource,
    description: `Pelunasan SPP ${period} - ${childName?.trim() || 'Siswa'} (${settledInvoice.program})`,
    amount: settledInvoice.amount,
    reference: receiptNumber,
  });

  if (!cashCheck.ok || !cashCheck.normalizedEntry) {
    return {
      ok: false,
      statusCode: 400,
      error: cashCheck.error || 'Gagal menyusun entri Buku Kas untuk pelunasan SPP.',
    };
  }

  return {
    ok: true,
    statusCode: 200,
    settledInvoice,
    cashBookEntry: cashCheck.normalizedEntry,
  };
}

function stringifyAuditValue(val: unknown): string {
  if (val === null || val === undefined || val === '') return '(kosong)';
  if (typeof val === 'boolean') return val ? 'Ya' : 'Tidak';
  if (typeof val === 'number') return String(val);
  if (typeof val === 'string') return val.trim().slice(0, 140) || '(kosong)';
  if (Array.isArray(val)) return `${val.length} item`;
  return String(val).slice(0, 140);
}

/**
 * Computes field-by-field before/after changes and stamps a canonical server AuditLogEntry.
 */
export function buildAuditDiffEntryServer(params: {
  branchId: string;
  actorName: string;
  actorRole: string;
  module: string;
  action: AuditLogEntry['action'];
  entityType: AuditEntityType;
  entityId?: string;
  targetLabel: string;
  detail?: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  isChildDataAccess: boolean;
}): AuditLogEntry {
  const { display, iso } = formatServerAuditTimestamp();
  const beforeObj = params.before && typeof params.before === 'object' ? params.before : null;
  const afterObj = params.after && typeof params.after === 'object' ? params.after : null;

  const keys = Array.from(
    new Set([
      ...(beforeObj ? Object.keys(beforeObj) : []),
      ...(afterObj ? Object.keys(afterObj) : []),
    ])
  ).slice(0, 15);

  const changes: AuditFieldChange[] = [];
  for (const key of keys) {
    const bVal = beforeObj ? stringifyAuditValue(beforeObj[key]) : '(belum ada)';
    const aVal = afterObj ? stringifyAuditValue(afterObj[key]) : '(dihapus)';
    if (bVal !== aVal) {
      changes.push({
        field: key.slice(0, 60),
        before: bVal.slice(0, 160),
        after: aVal.slice(0, 160),
      });
    }
  }

  const beforeSummary = beforeObj
    ? keys
        .slice(0, 5)
        .map((k) => `${k}: ${stringifyAuditValue(beforeObj[k])}`)
        .join(' | ')
        .slice(0, 320)
    : 'Data baru (belum ada sebelumnya)';

  const afterSummary = afterObj
    ? keys
        .slice(0, 5)
        .map((k) => `${k}: ${stringifyAuditValue(afterObj[k])}`)
        .join(' | ')
        .slice(0, 320)
    : 'Data dihapus';

  const autoDetail =
    changes.length > 0
      ? changes
          .slice(0, 3)
          .map((c) => `${c.field}: ${c.before} -> ${c.after}`)
          .join('; ')
      : params.detail || 'Perubahan data tercatat oleh server.';

  return {
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}`,
    branchId: (params.branchId || 'all').slice(0, 64),
    timestamp: display,
    isoTimestamp: iso,
    actorName: (params.actorName || 'Pengguna').slice(0, 120),
    actorRole: (params.actorRole || 'Staf').slice(0, 80),
    module: (params.module || 'Sistem').slice(0, 60),
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId ? params.entityId.slice(0, 128) : undefined,
    targetLabel: (params.targetLabel || 'Entitas').slice(0, 180),
    detail: (params.detail || autoDetail).slice(0, 500),
    beforeSummary,
    afterSummary,
    changes: changes.slice(0, 15),
    isChildDataAccess: Boolean(params.isChildDataAccess),
    verifiedByServer: true,
  };
}
