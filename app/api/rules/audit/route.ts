import { NextRequest, NextResponse } from 'next/server';
import { buildAuditDiffEntryServer } from '@/lib/server-rules';
import type { AuditEntityType, AuditLogEntry } from '@/lib/types';

const ALLOWED_ACTIONS: readonly AuditLogEntry['action'][] = [
  'Buat',
  'Ubah',
  'Setujui',
  'Terbitkan',
  'Akses Data Anak',
  'Hapus',
  'Ditolak RBAC',
];

const ALLOWED_ENTITY_TYPES: readonly AuditEntityType[] = [
  'anak',
  'tagihan',
  'laporan_harian',
  'buku_kas',
  'sistem',
];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body?.action as AuditLogEntry['action'];
    const entityType = body?.entityType as AuditEntityType;

    if (!ALLOWED_ACTIONS.includes(action)) {
      return NextResponse.json(
        { ok: false, error: 'Tipe aksi audit tidak valid.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_ENTITY_TYPES.includes(entityType)) {
      return NextResponse.json(
        { ok: false, error: 'Tipe entitas audit tidak valid.' },
        { status: 400 }
      );
    }

    const auditEntry = buildAuditDiffEntryServer({
      branchId: typeof body?.branchId === 'string' ? body.branchId : 'all',
      actorName: typeof body?.actorName === 'string' ? body.actorName : 'Pengguna',
      actorRole: typeof body?.actorRole === 'string' ? body.actorRole : 'Staf',
      module: typeof body?.module === 'string' ? body.module : 'Sistem',
      action,
      entityType,
      entityId: typeof body?.entityId === 'string' ? body.entityId : undefined,
      targetLabel:
        typeof body?.targetLabel === 'string' ? body.targetLabel : 'Perubahan Data',
      detail: typeof body?.detail === 'string' ? body.detail : undefined,
      before:
        body?.before && typeof body.before === 'object'
          ? (body.before as Record<string, unknown>)
          : null,
      after:
        body?.after && typeof body.after === 'object'
          ? (body.after as Record<string, unknown>)
          : null,
      isChildDataAccess: Boolean(body?.isChildDataAccess),
    });

    return NextResponse.json({
      ok: true,
      auditEntry,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Gagal membangun entri Jejak Audit di server.' },
      { status: 500 }
    );
  }
}
