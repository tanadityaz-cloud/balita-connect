import { NextRequest, NextResponse } from 'next/server';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import {
  buildAuditDiffEntryServer,
  formatServerAuditTimestamp,
  validateDailyReportPublishGate,
} from '@/lib/server-rules';
import type { DailyReport, DemoRole } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const report = body?.report as DailyReport | undefined;
    const previousReport = body?.previousReport as DailyReport | null | undefined;
    const actorName =
      typeof body?.actorName === 'string' && body.actorName.trim()
        ? body.actorName.trim()
        : 'Kepala Sekolah';
    const actorRole =
      typeof body?.actorRole === 'string' && body.actorRole.trim()
        ? body.actorRole.trim()
        : 'Kepala Sekolah';
    const actorRoleKey =
      typeof body?.actorRoleKey === 'string' ? (body.actorRoleKey as DemoRole) : null;
    const childName =
      typeof body?.childName === 'string' && body.childName.trim()
        ? body.childName.trim()
        : report?.childId || 'Siswa';

    if (
      actorRoleKey &&
      !hasPermission(actorRoleKey, PERMISSIONS.DAILY_REPORTS_APPROVE)
    ) {
      return NextResponse.json(
        {
          ok: false,
          error: `Akses ditolak server: peran ${actorRole} tidak memiliki izin daily_reports.approve untuk menerbitkan laporan harian.`,
          unmetRequirements: [],
        },
        { status: 403 }
      );
    }

    if (!report || typeof report !== 'object' || !report.id || !report.childId) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Payload laporan harian tidak lengkap.',
          unmetRequirements: [],
        },
        { status: 400 }
      );
    }

    const gate = validateDailyReportPublishGate(report);
    if (!gate.ok) {
      return NextResponse.json(
        {
          ok: false,
          error: `Laporan harian ditolak server karena ${gate.unmetRequirements.length} syarat terbit belum terpenuhi.`,
          unmetRequirements: gate.unmetRequirements,
        },
        { status: 422 }
      );
    }

    const { display } = formatServerAuditTimestamp();
    const publishedReport: DailyReport = {
      ...report,
      status: 'published',
      reviewedBy: report.reviewedBy || actorName,
      publishedAt: `${display} WIB`,
      reviewerNote: undefined,
    };

    const starredNames = publishedReport.activities
      .filter((a) => a.isStarred && a.apparatus.trim().length > 0)
      .map((a) => a.apparatus.trim())
      .join(', ');

    const auditEntry = buildAuditDiffEntryServer({
      branchId: publishedReport.branchId,
      actorName,
      actorRole,
      module: 'Daily Reports',
      action: 'Terbitkan',
      entityType: 'laporan_harian',
      entityId: publishedReport.id,
      targetLabel: `Daily Report - ${childName} (${publishedReport.date})`,
      detail: `Laporan harian lulus validasi server dan resmi diterbitkan ke Balita Connect (${gate.photoCount} foto, apparatus utama: ${starredNames}).`,
      before: previousReport
        ? {
            Status: previousReport.status,
            Fasilitator: previousReport.facilitatorId || '(kosong)',
            'Jumlah Aktivitas': previousReport.activities.length,
            'Jumlah Foto': previousReport.photos.length,
            'Terbit Pada': previousReport.publishedAt || '(belum terbit)',
          }
        : null,
      after: {
        Status: publishedReport.status,
        Fasilitator: publishedReport.facilitatorId,
        'Jumlah Aktivitas': publishedReport.activities.length,
        'Jumlah Foto': gate.photoCount,
        'Apparatus Utama': starredNames,
        'Terbit Pada': publishedReport.publishedAt,
      },
      isChildDataAccess: true,
    });

    return NextResponse.json({
      ok: true,
      report: publishedReport,
      hasStarredApparatus: gate.hasStarredApparatus,
      photoCount: gate.photoCount,
      auditEntry,
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: 'Gagal memvalidasi syarat terbit laporan harian di server.',
        unmetRequirements: [],
      },
      { status: 500 }
    );
  }
}
