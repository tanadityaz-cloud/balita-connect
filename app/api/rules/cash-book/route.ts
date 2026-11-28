import { NextRequest, NextResponse } from 'next/server';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import {
  ALLOWED_CASHBOOK_SOURCES,
  buildAuditDiffEntryServer,
  validateCashBookEntryServer,
} from '@/lib/server-rules';
import type { DemoRole } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawEntry = body?.entry as Record<string, unknown> | undefined;
    const actorName =
      typeof body?.actorName === 'string' && body.actorName.trim()
        ? body.actorName.trim()
        : 'Staf Keuangan';
    const actorRole =
      typeof body?.actorRole === 'string' && body.actorRole.trim()
        ? body.actorRole.trim()
        : 'Staf Keuangan';
    const actorRoleKey =
      typeof body?.actorRoleKey === 'string' ? (body.actorRoleKey as DemoRole) : null;

    if (
      actorRoleKey &&
      !hasPermission(actorRoleKey, PERMISSIONS.FINANCE_MANAGE)
    ) {
      return NextResponse.json(
        {
          ok: false,
          error: `Akses ditolak server: peran ${actorRole} tidak memiliki izin finance.manage untuk mencatat Buku Kas.`,
          allowedSources: ALLOWED_CASHBOOK_SOURCES,
        },
        { status: 403 }
      );
    }

    const validation = validateCashBookEntryServer(rawEntry);
    if (!validation.ok || !validation.normalizedEntry) {
      return NextResponse.json(
        {
          ok: false,
          error: validation.error,
          allowedSources: validation.allowedSources,
        },
        { status: 400 }
      );
    }

    const entry = validation.normalizedEntry;
    const auditEntry = buildAuditDiffEntryServer({
      branchId: entry.branchId,
      actorName,
      actorRole,
      module: 'Keuangan',
      action: 'Buat',
      entityType: 'buku_kas',
      entityId: entry.id,
      targetLabel: `Buku Kas (${entry.sourceType}) - ${entry.reference}`,
      detail: `Entri Buku Kas ${entry.type} sebesar Rp${entry.amount.toLocaleString('id-ID')} lolos validasi sumber "${entry.sourceType}" di server.`,
      before: null,
      after: {
        Tipe: entry.type,
        Sumber: entry.sourceType,
        Nominal: `Rp${entry.amount.toLocaleString('id-ID')}`,
        Referensi: entry.reference,
        Deskripsi: entry.description,
      },
      isChildDataAccess: false,
    });

    return NextResponse.json({
      ok: true,
      entry,
      auditEntry,
      allowedSources: ALLOWED_CASHBOOK_SOURCES,
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: 'Gagal memvalidasi entri Buku Kas di server.',
        allowedSources: ALLOWED_CASHBOOK_SOURCES,
      },
      { status: 500 }
    );
  }
}
