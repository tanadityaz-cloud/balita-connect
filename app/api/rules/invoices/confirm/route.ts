import { NextRequest, NextResponse } from 'next/server';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import {
  buildAuditDiffEntryServer,
  buildSppSettlementServer,
} from '@/lib/server-rules';
import type { DemoRole, Invoice } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const invoice = body?.invoice as Partial<Invoice> | undefined;
    const childName =
      typeof body?.childName === 'string' && body.childName.trim()
        ? body.childName.trim()
        : 'Siswa';
    const paymentMethod =
      typeof body?.paymentMethod === 'string' && body.paymentMethod.trim()
        ? body.paymentMethod.trim()
        : undefined;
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
          error: `Akses ditolak server: peran ${actorRole} tidak memiliki izin finance.manage untuk mengonfirmasi pelunasan SPP.`,
        },
        { status: 403 }
      );
    }

    // Manual SPP confirmation strictly writes Cash Book with sourceType: "tagihan"
    // and issues an official receiptNumber when transitioning to "lunas".
    const settlement = buildSppSettlementServer({
      invoice,
      childName,
      paymentMethod,
      sourceType: 'tagihan',
    });

    if (!settlement.ok || !settlement.settledInvoice || !settlement.cashBookEntry) {
      return NextResponse.json(
        {
          ok: false,
          error: settlement.error || 'Gagal mengonfirmasi pembayaran SPP.',
        },
        { status: settlement.statusCode }
      );
    }

    const { settledInvoice, cashBookEntry } = settlement;

    const auditEntry = buildAuditDiffEntryServer({
      branchId: settledInvoice.branchId,
      actorName,
      actorRole,
      module: 'Keuangan',
      action: 'Setujui',
      entityType: 'tagihan',
      entityId: settledInvoice.id,
      targetLabel: `${settledInvoice.invoiceNumber} - ${childName}`,
      detail: `Konfirmasi pembayaran SPP otomatis mencatat Buku Kas (sumber: tagihan) sebesar Rp${settledInvoice.amount.toLocaleString('id-ID')} dan menerbitkan kwitansi ${settledInvoice.receiptNumber}.`,
      before: {
        Status: invoice?.status || 'menunggu',
        'No. Kwitansi': invoice?.receiptNumber || '(belum terbit)',
        'Tanggal Lunas': invoice?.paidAt || '(belum lunas)',
        'Metode Bayar': invoice?.paymentMethod || '(belum tercatat)',
      },
      after: {
        Status: settledInvoice.status,
        'No. Kwitansi': settledInvoice.receiptNumber,
        'Tanggal Lunas': settledInvoice.paidAt,
        'Metode Bayar': settledInvoice.paymentMethod,
        'Buku Kas': `masuk Rp${cashBookEntry.amount.toLocaleString('id-ID')} (sumber: ${cashBookEntry.sourceType})`,
      },
      isChildDataAccess: false,
    });

    return NextResponse.json({
      ok: true,
      settledInvoice,
      cashBookEntry,
      auditEntry,
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: 'Gagal memproses konfirmasi pembayaran SPP di server.',
      },
      { status: 500 }
    );
  }
}
