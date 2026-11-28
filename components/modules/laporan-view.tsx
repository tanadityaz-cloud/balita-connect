'use client';

import React, { useMemo, useState } from 'react';
import {
  Download,
  Printer,
} from 'lucide-react';
import { StatusChip } from '@/components/ui-primitives';
import { cn, formatRupiah } from '@/lib/utils';
import type {
  AdmissionLead,
  Branch,
  CashBookEntry,
  Child,
  DailyReport,
  Invoice,
  LeaveRequest,
  StaffMember,
  StudentReportCard,
} from '@/lib/types';

interface LaporanViewProps {
  activeBranchId: string;
  branches: Branch[];
  childrenList: Child[];
  reports: DailyReport[];
  reportCards: StudentReportCard[];
  leads: AdmissionLead[];
  invoices: Invoice[];
  cashBook: CashBookEntry[];
  staffList: StaffMember[];
  leaveRequests: LeaveRequest[];
}

type ReportTab = 'operasional' | 'akademik' | 'admission' | 'keuangan' | 'sdm';

export function LaporanView({
  activeBranchId,
  branches,
  childrenList,
  reports,
  reportCards,
  leads,
  invoices,
  cashBook,
  staffList,
  leaveRequests,
}: LaporanViewProps) {
  const [tab, setTab] = useState<ReportTab>('operasional');

  const scopedBranches = useMemo(
    () =>
      activeBranchId === 'all'
        ? branches
        : branches.filter((b) => b.id === activeBranchId),
    [branches, activeBranchId]
  );

  const branchMetrics = useMemo(() => {
    return scopedBranches.map((br) => {
      const kids = childrenList.filter((c) => c.branchId === br.id && c.status === 'Aktif');
      const hadir = kids.filter((c) => c.attendanceToday === 'Hadir').length;
      const brReports = reports.filter((r) => r.branchId === br.id);
      const publishedReports = brReports.filter((r) => r.status === 'published').length;
      const brRapors = reportCards.filter((r) => r.branchId === br.id);
      const brLeads = leads.filter((l) => l.branchId === br.id);
      const convertedLeads = brLeads.filter((l) => l.stage === 'terdaftar').length;
      const brInvoices = invoices.filter((i) => i.branchId === br.id);
      const paidInvoices = brInvoices.filter((i) => i.status === 'lunas');
      const billedTotal = brInvoices.reduce((s, i) => s + i.amount, 0);
      const paidTotal = paidInvoices.reduce((s, i) => s + i.amount, 0);
      const brCash = cashBook.filter((c) => c.branchId === br.id);
      const cashIn = brCash
        .filter((c) => c.type === 'masuk')
        .reduce((s, c) => s + c.amount, 0);
      const cashOut = brCash
        .filter((c) => c.type === 'keluar')
        .reduce((s, c) => s + c.amount, 0);
      const brStaff = staffList.filter((s) => s.branchId === br.id && s.active !== false);
      const staffHadir = brStaff.filter((s) => s.attendanceToday === 'Hadir').length;
      const pendingLeave = leaveRequests.filter(
        (l) => l.branchId === br.id && l.status === 'Menunggu'
      ).length;

      return {
        branch: br,
        activeKids: kids.length,
        hadirKids: hadir,
        attendanceRate: kids.length ? Math.round((hadir / kids.length) * 100) : 0,
        totalReports: brReports.length,
        publishedReports,
        raporTerbit: brRapors.filter((r) => r.status === 'terbit').length,
        totalLeads: brLeads.length,
        convertedLeads,
        conversionRate: brLeads.length
          ? Math.round((convertedLeads / brLeads.length) * 100)
          : 0,
        billedTotal,
        paidTotal,
        collectionRate: billedTotal ? Math.round((paidTotal / billedTotal) * 100) : 0,
        cashIn,
        cashOut,
        netCash: cashIn - cashOut,
        staffCount: brStaff.length,
        staffHadir,
        pendingLeave,
      };
    });
  }, [
    scopedBranches,
    childrenList,
    reports,
    reportCards,
    leads,
    invoices,
    cashBook,
    staffList,
    leaveRequests,
  ]);

  const handleExportCsv = () => {
    const header = [
      'Cabang',
      'Siswa Aktif',
      'Kehadiran (%)',
      'Daily Reports Terbit',
      'Total Lead',
      'Konversi (%)',
      'Tagihan SPP (Rp)',
      'SPP Lunas (Rp)',
      'Kolektibilitas (%)',
      'Arus Kas Bersih (Rp)',
      'Jumlah Staf',
    ];
    const rows = branchMetrics.map((m) => [
      m.branch.shortName,
      m.activeKids,
      m.attendanceRate,
      m.publishedReports,
      m.totalLeads,
      m.conversionRate,
      m.billedTotal,
      m.paidTotal,
      m.collectionRate,
      m.netCash,
      m.staffCount,
    ]);
    const csv = [header, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-balita-center-${activeBranchId}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const tabs: { id: ReportTab; label: string }[] = [
    { id: 'operasional', label: 'Ringkasan Cabang' },
    { id: 'akademik', label: 'Akademik & Reports' },
    { id: 'admission', label: 'Admission' },
    { id: 'keuangan', label: 'Keuangan & Kas' },
    { id: 'sdm', label: 'SDM & Kehadiran' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
            Rekapitulasi Lintas Modul
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
            Laporan Operasional per Modul & per Cabang
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Seluruh angka dihitung langsung dari data ruang kerja cabang yang aktif saat ini.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E6EAF2] bg-white px-4 text-xs font-semibold text-[#16233F] hover:bg-[#FFF9F0]"
          >
            <Download className="h-4 w-4 text-[#008F83]" />
            Unduh CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-4 text-xs font-semibold text-white hover:bg-[#102C7A]"
          >
            <Printer className="h-4 w-4" />
            Cetak Laporan
          </button>
        </div>
      </section>

      {/* Module Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              'min-h-[42px] rounded-xl border px-4 text-xs font-semibold transition-colors',
              tab === t.id
                ? 'border-[#173FAD] bg-[#173FAD] text-white'
                : 'border-[#E6EAF2] bg-white text-[#16233F] hover:bg-[#FFF9F0]'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Table per Selected Module */}
      <section className="overflow-hidden rounded-2xl border border-[#E6EAF2] bg-white">
        <div className="border-b border-[#E6EAF2] px-5 py-4">
          <h3 className="font-display text-base font-bold text-[#16233F]">
            {tab === 'operasional'
              ? 'Bagaimana kinerja operasional gabungan tiap cabang?'
              : tab === 'akademik'
              ? 'Berapa capaian Daily Reports dan Rapor tiap cabang?'
              : tab === 'admission'
              ? 'Seberapa efektif konversi pipeline Admission per cabang?'
              : tab === 'keuangan'
              ? 'Bagaimana realisasi SPP dan arus kas bersih per cabang?'
              : 'Bagaimana kehadiran staf dan pengajuan cuti per cabang?'}
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-[#FFF9F0] text-xs font-semibold text-[#5A6B8A]">
              <tr>
                <th className="px-5 py-3">Cabang</th>
                {tab === 'operasional' && (
                  <>
                    <th className="px-4 py-3">Siswa Aktif</th>
                    <th className="px-4 py-3">Kehadiran Anak</th>
                    <th className="px-4 py-3">Daily Reports Terbit</th>
                    <th className="px-4 py-3">Kolektibilitas SPP</th>
                    <th className="px-4 py-3">Arus Kas Bersih</th>
                  </>
                )}
                {tab === 'akademik' && (
                  <>
                    <th className="px-4 py-3">Siswa Aktif</th>
                    <th className="px-4 py-3">Total Daily Reports</th>
                    <th className="px-4 py-3">Terbit ke Orang Tua</th>
                    <th className="px-4 py-3">Rapor Semester Terbit</th>
                  </>
                )}
                {tab === 'admission' && (
                  <>
                    <th className="px-4 py-3">Total Lead</th>
                    <th className="px-4 py-3">Terdaftar</th>
                    <th className="px-4 py-3">Rasio Konversi</th>
                    <th className="px-4 py-3">Kepala Cabang</th>
                  </>
                )}
                {tab === 'keuangan' && (
                  <>
                    <th className="px-4 py-3">Total Tagihan SPP</th>
                    <th className="px-4 py-3">SPP Terbayar</th>
                    <th className="px-4 py-3">Kas Masuk</th>
                    <th className="px-4 py-3">Kas Keluar</th>
                    <th className="px-4 py-3">Saldo Bersih</th>
                  </>
                )}
                {tab === 'sdm' && (
                  <>
                    <th className="px-4 py-3">Total Staf Aktif</th>
                    <th className="px-4 py-3">Staf Hadir Hari Ini</th>
                    <th className="px-4 py-3">Cuti Menunggu</th>
                    <th className="px-4 py-3">Kepala Sekolah</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EAF2]">
              {branchMetrics.map((m) => (
                <tr key={m.branch.id} className="hover:bg-[#FFF9F0]/50">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-[#16233F]">{m.branch.shortName}</p>
                    <p className="text-xs text-[#5A6B8A]">{m.branch.city}</p>
                  </td>

                  {tab === 'operasional' && (
                    <>
                      <td className="px-4 py-4 font-mono font-semibold text-[#16233F]">
                        {m.activeKids} anak
                      </td>
                      <td className="px-4 py-4">
                        <StatusChip
                          label={`${m.attendanceRate}% (${m.hadirKids}/${m.activeKids})`}
                          tone={m.attendanceRate >= 80 ? 'teal' : 'amber'}
                        />
                      </td>
                      <td className="px-4 py-4 font-mono text-[#16233F]">
                        {m.publishedReports} / {m.totalReports}
                      </td>
                      <td className="px-4 py-4">
                        <StatusChip
                          label={`${m.collectionRate}%`}
                          tone={m.collectionRate >= 70 ? 'teal' : 'amber'}
                        />
                      </td>
                      <td className="px-4 py-4 font-mono font-semibold text-[#16233F]">
                        {formatRupiah(m.netCash)}
                      </td>
                    </>
                  )}

                  {tab === 'akademik' && (
                    <>
                      <td className="px-4 py-4 font-mono text-[#16233F]">{m.activeKids}</td>
                      <td className="px-4 py-4 font-mono text-[#16233F]">{m.totalReports}</td>
                      <td className="px-4 py-4">
                        <StatusChip label={`${m.publishedReports} terbit`} tone="teal" />
                      </td>
                      <td className="px-4 py-4 font-mono text-[#16233F]">{m.raporTerbit}</td>
                    </>
                  )}

                  {tab === 'admission' && (
                    <>
                      <td className="px-4 py-4 font-mono text-[#16233F]">{m.totalLeads}</td>
                      <td className="px-4 py-4 font-mono font-semibold text-[#008F83]">
                        {m.convertedLeads}
                      </td>
                      <td className="px-4 py-4">
                        <StatusChip label={`${m.conversionRate}%`} tone="blue" />
                      </td>
                      <td className="px-4 py-4 text-xs text-[#5A6B8A]">
                        {m.branch.principalName}
                      </td>
                    </>
                  )}

                  {tab === 'keuangan' && (
                    <>
                      <td className="px-4 py-4 font-mono text-[#16233F]">
                        {formatRupiah(m.billedTotal)}
                      </td>
                      <td className="px-4 py-4 font-mono font-semibold text-[#008F83]">
                        {formatRupiah(m.paidTotal)}
                      </td>
                      <td className="px-4 py-4 font-mono text-[#16233F]">
                        {formatRupiah(m.cashIn)}
                      </td>
                      <td className="px-4 py-4 font-mono text-[#B3261E]">
                        {formatRupiah(m.cashOut)}
                      </td>
                      <td className="px-4 py-4 font-mono font-bold text-[#173FAD]">
                        {formatRupiah(m.netCash)}
                      </td>
                    </>
                  )}

                  {tab === 'sdm' && (
                    <>
                      <td className="px-4 py-4 font-mono text-[#16233F]">{m.staffCount}</td>
                      <td className="px-4 py-4">
                        <StatusChip
                          label={`${m.staffHadir} / ${m.staffCount} hadir`}
                          tone="teal"
                        />
                      </td>
                      <td className="px-4 py-4">
                        <StatusChip
                          label={`${m.pendingLeave} menunggu`}
                          tone={m.pendingLeave > 0 ? 'amber' : 'neutral'}
                        />
                      </td>
                      <td className="px-4 py-4 text-xs text-[#5A6B8A]">
                        {m.branch.principalName}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
