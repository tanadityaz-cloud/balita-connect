'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  CheckCircle2,
  CircleAlert,
  CreditCard,
  Eye,
  FileDown,
  Layers,
  Loader2,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import type { VerifiedOnlineSettlement } from '@/components/online-payment-modal';
import {
  EmptyState,
  Modal,
  StatusChip,
  getInvoiceStatusMeta,
} from '@/components/ui-primitives';
import {
  resolveBranchFeatureToggles,
  resolveBranchStampConfig,
} from '@/lib/branch-features';
import { cn, formatRupiah, formatShortDate } from '@/lib/utils';
import type {
  Branch,
  BranchDocumentStampConfig,
  BranchExtraFeatureToggles,
  CashBookEntry,
  CashBookSourceType,
  Child,
  Invoice,
  InvoiceStatus,
  OnboardingOfficialFeesData,
  ProgramLevel,
} from '@/lib/types';

const OnlinePaymentModal = dynamic(
  () =>
    import('@/components/online-payment-modal').then(
      (m) => m.OnlinePaymentModal
    ),
  { ssr: false }
);

export interface CashBookDraftInput {
  branchId: string;
  date: string;
  type: 'masuk' | 'keluar';
  sourceType: string;
  description: string;
  amount: number;
  reference: string;
}

interface FinanceViewProps {
  demoMode?: boolean;
  organizationName: string;
  officialFees?: OnboardingOfficialFeesData;
  activeBranchId: string;
  branches: Branch[];
  branchFeatureToggles: BranchExtraFeatureToggles[];
  branchStampConfigs: BranchDocumentStampConfig[];
  invoices: Invoice[];
  cashBook: CashBookEntry[];
  childrenList: Child[];
  onConfirmPayment: (
    invoiceId: string
  ) => Promise<{ ok: boolean; settledInvoice?: Invoice; error?: string }>;
  onCompleteOnlinePayment: (settlement: VerifiedOnlineSettlement) => Promise<void>;
  onGenerateBulkSpp: (program: ProgramLevel, period: string, amount: number) => void;
  onAddCashBookEntry: (
    entry: CashBookDraftInput
  ) => Promise<{ ok: boolean; error?: string }>;
}

const VALID_CASH_SOURCES: CashBookSourceType[] = [
  'manual',
  'tagihan',
  'spp_massal',
  'nota',
  'payroll',
  'konfirmasi_online',
];

const DEMO_TUITION_BY_PROGRAM: Record<ProgramLevel, number> = {
  Toddler: 1650000,
  Playgroup: 1850000,
  'TK A': 2100000,
  'TK B': 2250000,
};

export function FinanceView({
  demoMode = false,
  organizationName,
  officialFees,
  activeBranchId,
  branches,
  branchFeatureToggles,
  branchStampConfigs,
  invoices,
  cashBook,
  childrenList,
  onConfirmPayment,
  onCompleteOnlinePayment,
  onGenerateBulkSpp,
  onAddCashBookEntry,
}: FinanceViewProps) {
  const resolveDefaultTariff = (prog: ProgramLevel): number => {
    const official = officialFees?.sppByProgram?.[prog];
    if (typeof official === 'number' && official > 0) return official;
    return demoMode ? DEMO_TUITION_BY_PROGRAM[prog] : 0;
  };

  const [statusFilter, setStatusFilter] = useState<'semua' | InvoiceStatus>('semua');
  const [receiptInvoice, setReceiptInvoice] = useState<Invoice | null>(null);
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState('');
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkProgram, setBulkProgram] = useState<ProgramLevel>('Playgroup');
  const [bulkPeriod, setBulkPeriod] = useState('Desember 2026');
  const [bulkAmount, setBulkAmount] = useState(() =>
    resolveDefaultTariff('Playgroup')
  );

  const handleDownloadReceiptPdf = async (inv: Invoice) => {
    setConfirmError('');
    setDownloadingPdfId(inv.id);
    try {
      const { downloadReceiptPdf } = await import('@/lib/pdf-export');
      const child = childrenList.find((c) => c.id === inv.childId) || null;
      const branch = branches.find((b) => b.id === inv.branchId) || null;
      const stampConfig = resolveBranchStampConfig(branch, branchStampConfigs);
      await downloadReceiptPdf({
        organizationName,
        branch,
        invoice: inv,
        child,
        stampConfig,
        demoMode,
      });
    } catch (err) {
      setConfirmError(
        err instanceof Error
          ? err.message
          : 'Gagal membuat berkas PDF kwitansi SPP.'
      );
    } finally {
      setDownloadingPdfId(null);
    }
  };

  // Buku Kas server-validated modal state
  const [cashModalOpen, setCashModalOpen] = useState(false);
  const [cashType, setCashType] = useState<'masuk' | 'keluar'>('masuk');
  const [cashSource, setCashSource] = useState<string>('manual');
  const [customSourceMode, setCustomSourceMode] = useState(false);
  const [cashDescription, setCashDescription] = useState('');
  const [cashAmount, setCashAmount] = useState(250000);
  const [cashReference, setCashReference] = useState('');
  const [cashSubmitting, setCashSubmitting] = useState(false);
  const [cashServerError, setCashServerError] = useState('');

  const scopedInvoices = useMemo(
    () =>
      invoices.filter((inv) => {
        const branchOk = activeBranchId === 'all' || inv.branchId === activeBranchId;
        const statusOk = statusFilter === 'semua' || inv.status === statusFilter;
        return branchOk && statusOk;
      }),
    [invoices, activeBranchId, statusFilter]
  );

  const allBranchInvoices = useMemo(
    () =>
      invoices.filter(
        (inv) => activeBranchId === 'all' || inv.branchId === activeBranchId
      ),
    [invoices, activeBranchId]
  );

  const scopedCashBook = useMemo(
    () =>
      cashBook.filter(
        (entry) =>
          (activeBranchId === 'all' || entry.branchId === activeBranchId) &&
          VALID_CASH_SOURCES.includes(entry.sourceType)
      ),
    [cashBook, activeBranchId]
  );

  const totalLunas = allBranchInvoices
    .filter((i) => i.status === 'lunas')
    .reduce((s, i) => s + i.amount, 0);
  const totalMenunggu = allBranchInvoices
    .filter((i) => i.status === 'menunggu' || i.status === 'gagal')
    .reduce((s, i) => s + i.amount, 0);
  const totalTerkonfirmasi = allBranchInvoices
    .filter((i) => i.status === 'terkonfirmasi')
    .reduce((s, i) => s + i.amount, 0);

  const eligibleBulkCount = childrenList.filter(
    (c) =>
      c.status === 'Aktif' &&
      c.program === bulkProgram &&
      (activeBranchId === 'all' || c.branchId === activeBranchId)
  ).length;

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerateBulkSpp(bulkProgram, bulkPeriod.trim() || 'Desember 2026', bulkAmount);
    setBulkModalOpen(false);
  };

  const handleConfirmClick = async (invoiceId: string) => {
    setConfirmError('');
    setConfirmingId(invoiceId);
    try {
      const result = await onConfirmPayment(invoiceId);
      if (!result.ok) {
        setConfirmError(result.error || 'Gagal mengonfirmasi pembayaran SPP di server.');
      } else if (result.settledInvoice) {
        setReceiptInvoice(result.settledInvoice);
      }
    } finally {
      setConfirmingId(null);
    }
  };

  const handleCashBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCashServerError('');
    setCashSubmitting(true);
    try {
      const targetBranch =
        activeBranchId === 'all'
          ? branches[0]?.id || (demoMode ? 'cabang-malang' : '')
          : activeBranchId;
      const result = await onAddCashBookEntry({
        branchId: targetBranch,
        date: new Date().toISOString().slice(0, 10),
        type: cashType,
        sourceType: cashSource.trim(),
        description: cashDescription.trim(),
        amount: Number(cashAmount),
        reference: cashReference.trim(),
      });
      if (!result.ok) {
        setCashServerError(
          result.error || 'Entri Buku Kas ditolak oleh validasi server.'
        );
        return;
      }
      setCashDescription('');
      setCashReference('');
      setCashSource('manual');
      setCustomSourceMode(false);
      setCashModalOpen(false);
    } finally {
      setCashSubmitting(false);
    }
  };

  const receiptChild = receiptInvoice
    ? childrenList.find((c) => c.id === receiptInvoice.childId)
    : null;
  const receiptBranch = receiptInvoice
    ? branches.find((b) => b.id === receiptInvoice.branchId)
    : null;

  return (
    <div className="space-y-6">
      {/* Varied Summary Strip */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="rounded-[20px] border border-[#BCE9D7] bg-[#F2FBF7] p-6 md:col-span-5">
          <p className="text-xs font-semibold text-[#0E4D45]">
            Total SPP Lunas
          </p>
          <p className="mt-2 font-display text-3xl font-extrabold tabular-nums text-[#16233F]">
            {formatRupiah(totalLunas)}
          </p>
          <p className="mt-1.5 text-xs text-[#5A6B8A]">
            {allBranchInvoices.filter((i) => i.status === 'lunas').length} tagihan sudah tercatat masuk ke Buku Kas.
          </p>
        </div>

        <div className="rounded-[20px] border border-[#E6EAF2] bg-white p-6 md:col-span-4">
          <p className="text-xs font-semibold text-[#5A6B8A]">
            Menunggu / Gagal Bayar
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#B3261E]">
            {formatRupiah(totalMenunggu)}
          </p>
          <p className="mt-1.5 text-xs text-[#5A6B8A]">
            {allBranchInvoices.filter((i) => i.status === 'menunggu' || i.status === 'gagal').length}{' '}
            tagihan perlu penagihan atau verifikasi ulang.
          </p>
        </div>

        <div className="rounded-[20px] border border-[#E6EAF2] bg-white p-6 md:col-span-3">
          <p className="text-xs font-semibold text-[#5A6B8A]">
            Perlu Konfirmasi Staf
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#173FAD]">
            {formatRupiah(totalTerkonfirmasi)}
          </p>
          <p className="mt-1.5 text-xs text-[#5A6B8A]">
            Bukti transfer diterima, menunggu pencatatan lunas.
          </p>
        </div>
      </div>

      {/* Server error alert for SPP confirmation */}
      {confirmError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-[#F6C5C0] bg-[#FDECEA] px-4 py-3 text-sm text-[#B3261E]"
        >
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{confirmError}</span>
        </div>
      )}

      {/* Action Toolbar */}
      <div className="flex flex-col gap-4 rounded-[20px] border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'semua', label: 'Semua' },
              { id: 'menunggu', label: 'Belum Lunas' },
              { id: 'terkonfirmasi', label: 'Terkonfirmasi' },
              { id: 'lunas', label: 'Lunas' },
              { id: 'gagal', label: 'Gagal' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={cn(
                'btn-press min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors',
                statusFilter === f.id
                  ? 'bg-[#173FAD] text-white'
                  : 'border border-[#E6EAF2] bg-white text-[#5A6B8A] hover:text-[#16233F]'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setBulkAmount(resolveDefaultTariff(bulkProgram));
            setBulkModalOpen(true);
          }}
          className="btn-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-4 py-2 text-sm font-semibold text-white hover:bg-[#102C7A] whitespace-nowrap"
        >
          <Layers className="h-4 w-4" />
          Buat Tagihan Massal
        </button>
      </div>

      {/* Invoices Table (Desktop) + Stacked Cards (Mobile) */}
      {scopedInvoices.length === 0 ? (
        <EmptyState
          title="Tidak ada tagihan pada filter ini"
          description="Pilih status lain atau buat tagihan massal untuk periode berikutnya."
          actionLabel="Tampilkan Semua Tagihan"
          onAction={() => setStatusFilter('semua')}
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-[20px] border border-[#E6EAF2] bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E6EAF2] bg-[#FFF9F0]/70 text-xs font-semibold text-[#5A6B8A]">
                    <th className="px-5 py-3.5">No. Tagihan &amp; Anak</th>
                    <th className="px-4 py-3.5">Kelas</th>
                    <th className="px-4 py-3.5">Periode</th>
                    <th className="px-4 py-3.5 text-right">Jumlah</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EAF2]">
                  {scopedInvoices.map((inv) => {
                    const child = childrenList.find((c) => c.id === inv.childId);
                    const meta = getInvoiceStatusMeta(inv.status);
                    const branchToggle = resolveBranchFeatureToggles(
                      inv.branchId,
                      branchFeatureToggles
                    );
                    return (
                      <tr key={inv.id} className="hover:bg-[#FFF9F0]/45">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-[#16233F]">
                            {child?.fullName || 'Anak'}
                          </p>
                          <p className="font-mono text-xs text-[#5A6B8A]">
                            {inv.invoiceNumber}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-[#16233F]">{inv.program}</td>
                        <td className="px-4 py-3.5 text-[#5A6B8A]">{inv.period}</td>
                        <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-[#16233F]">
                          {formatRupiah(inv.amount)}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusChip label={meta.label} tone={meta.tone} />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {inv.status === 'lunas' ? (
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setReceiptInvoice(inv)}
                                className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E6EAF2] bg-white px-3 py-1.5 text-xs font-semibold text-[#16233F] hover:bg-[#FFF9F0]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Lihat
                              </button>
                              <button
                                type="button"
                                disabled={downloadingPdfId === inv.id}
                                onClick={() => void handleDownloadReceiptPdf(inv)}
                                className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#BCE9D7] bg-[#F2FBF7] px-3 py-1.5 text-xs font-semibold text-[#0E4D45] hover:bg-[#DCF4EA] disabled:opacity-60"
                              >
                                {downloadingPdfId === inv.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <FileDown className="h-3.5 w-3.5" />
                                )}
                                {downloadingPdfId === inv.id
                                  ? 'Membuat PDF...'
                                  : 'Unduh PDF'}
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              {branchToggle.onlinePaymentEnabled && (
                                <button
                                  type="button"
                                  onClick={() => setPayingInvoice(inv)}
                                  className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#173FAD]/30 bg-[#E8EEFC] px-3 py-1.5 text-xs font-semibold text-[#173FAD] hover:bg-[#dce6fb]"
                                >
                                  <CreditCard className="h-3.5 w-3.5" />
                                  Bayar Online
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={confirmingId === inv.id}
                                onClick={() => void handleConfirmClick(inv.id)}
                                className="btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#008F83] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#00776D] disabled:opacity-60"
                              >
                                {confirmingId === inv.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                )}
                                {confirmingId === inv.id
                                  ? 'Memproses...'
                                  : 'Konfirmasi Lunas'}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="space-y-3 md:hidden">
            {scopedInvoices.map((inv) => {
              const child = childrenList.find((c) => c.id === inv.childId);
              const meta = getInvoiceStatusMeta(inv.status);
              const branchToggle = resolveBranchFeatureToggles(
                inv.branchId,
                branchFeatureToggles
              );
              return (
                <article
                  key={inv.id}
                  className="rounded-2xl border border-[#E6EAF2] bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-sm font-bold text-[#16233F]">
                        {child?.fullName || 'Anak'}
                      </p>
                      <p className="text-xs text-[#5A6B8A]">
                        {inv.program} · {inv.period}
                      </p>
                    </div>
                    <StatusChip label={meta.label} tone={meta.tone} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6EAF2] pt-3">
                    <span className="font-display text-base font-extrabold tabular-nums text-[#16233F]">
                      {formatRupiah(inv.amount)}
                    </span>
                    {inv.status === 'lunas' ? (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setReceiptInvoice(inv)}
                          className="btn-press inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E6EAF2] bg-white px-3 py-2 text-xs font-semibold text-[#16233F]"
                        >
                          <Eye className="h-4 w-4" />
                          Lihat
                        </button>
                        <button
                          type="button"
                          disabled={downloadingPdfId === inv.id}
                          onClick={() => void handleDownloadReceiptPdf(inv)}
                          className="btn-press inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#BCE9D7] bg-[#F2FBF7] px-3.5 py-2 text-xs font-semibold text-[#0E4D45] disabled:opacity-60"
                        >
                          {downloadingPdfId === inv.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <FileDown className="h-4 w-4" />
                          )}
                          Unduh PDF
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {branchToggle.onlinePaymentEnabled && (
                          <button
                            type="button"
                            onClick={() => setPayingInvoice(inv)}
                            className="btn-press inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#173FAD]/30 bg-[#E8EEFC] px-3 py-2 text-xs font-semibold text-[#173FAD]"
                          >
                            <CreditCard className="h-4 w-4" />
                            Bayar Online
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={confirmingId === inv.id}
                          onClick={() => void handleConfirmClick(inv.id)}
                          className="btn-press inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#008F83] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-60"
                        >
                          {confirmingId === inv.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4" />
                          )}
                          {confirmingId === inv.id
                            ? 'Memproses...'
                            : 'Konfirmasi Lunas'}
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Buku Kas Section */}
      <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[#16233F]">
              Buku Kas Operasional
            </h3>
            <p className="mt-0.5 text-xs text-[#5A6B8A]">
              Sumber buku kas divalidasi ulang di server dan aturan Firestore: hanya manual, tagihan, spp_massal, nota, payroll, dan konfirmasi_online.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusChip label={`${scopedCashBook.length} transaksi`} tone="neutral" />
            <button
              type="button"
              onClick={() => {
                setCashServerError('');
                setCashModalOpen(true);
              }}
              className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#173FAD]/30 bg-[#E8EEFC] px-3.5 py-2 text-xs font-semibold text-[#173FAD] hover:bg-[#dce6fb]"
            >
              <Plus className="h-4 w-4" />
              Catat Buku Kas
            </button>
          </div>
        </div>

        <div className="mt-4 divide-y divide-[#E6EAF2]">
          {scopedCashBook.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusChip
                    label={`sumber: ${entry.sourceType}`}
                    tone={entry.type === 'masuk' ? 'sage' : 'neutral'}
                  />
                  <span className="text-xs text-[#5A6B8A]">
                    {formatShortDate(entry.date)} · {entry.reference}
                  </span>
                </div>
                <p className="mt-1 text-sm font-medium text-[#16233F]">
                  {entry.description}
                </p>
              </div>
              <p
                className={cn(
                  'shrink-0 font-display text-sm font-bold tabular-nums',
                  entry.type === 'masuk' ? 'text-[#008F83]' : 'text-[#B3261E]'
                )}
              >
                {entry.type === 'masuk' ? '+' : '-'}{' '}
                {formatRupiah(entry.amount)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Modal Buat Tagihan Massal */}
      <Modal
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        title="Buat Tagihan SPP Massal"
        subtitle="Terbitkan tagihan untuk seluruh anak aktif di satu kelas dalam sekali aksi."
      >
        <form onSubmit={handleBulkSubmit} className="space-y-4">
          <div>
            <label htmlFor="bulk-prog" className="block text-sm font-semibold text-[#16233F]">
              Pilih Kelas / Program
            </label>
            <select
              id="bulk-prog"
              value={bulkProgram}
              onChange={(e) => {
                const next = e.target.value as ProgramLevel;
                setBulkProgram(next);
                setBulkAmount(resolveDefaultTariff(next));
              }}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm"
            >
              <option value="Toddler">Toddler</option>
              <option value="Playgroup">Playgroup</option>
              <option value="TK A">TK A</option>
              <option value="TK B">TK B</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="bulk-period" className="block text-sm font-semibold text-[#16233F]">
                Periode Tagihan
              </label>
              <input
                id="bulk-period"
                type="text"
                value={bulkPeriod}
                onChange={(e) => setBulkPeriod(e.target.value)}
                placeholder="Contoh: Desember 2026"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="bulk-amt" className="block text-sm font-semibold text-[#16233F]">
                Nominal SPP (Rp)
              </label>
              <input
                id="bulk-amt"
                type="number"
                min={100000}
                step={50000}
                value={bulkAmount}
                onChange={(e) => setBulkAmount(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#F2FBF7] p-3.5 text-xs text-[#0E4D45]">
            Akan membuat <strong>{eligibleBulkCount} tagihan baru</strong> untuk seluruh anak aktif di kelas <strong>{bulkProgram}</strong> dengan nominal {formatRupiah(bulkAmount)} per anak.
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E6EAF2] pt-4">
            <button
              type="button"
              onClick={() => setBulkModalOpen(false)}
              className="btn-press min-h-[44px] rounded-xl border border-[#E6EAF2] px-4 py-2 text-sm font-semibold text-[#16233F]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={eligibleBulkCount === 0 || bulkAmount <= 0}
              className="btn-press min-h-[44px] rounded-xl bg-[#173FAD] px-5 py-2 text-sm font-semibold text-white hover:bg-[#102C7A] disabled:opacity-40"
            >
              Terbitkan {eligibleBulkCount} Tagihan
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Kwitansi SPP (Printable) */}
      <Modal
        open={Boolean(receiptInvoice)}
        onClose={() => setReceiptInvoice(null)}
        title="Kwitansi Pembayaran SPP"
        subtitle={
          demoMode
            ? 'Bukti pelunasan SPP (Mode Demo)'
            : 'Bukti resmi pelunasan SPP'
        }
      >
        {receiptInvoice && (
          <div className="space-y-5">
            <div className="print-receipt rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/40 p-6">
              <div className="flex items-start justify-between border-b border-[#E6EAF2] pb-4">
                <div>
                  <p className="font-display text-lg font-extrabold text-[#173FAD]">
                    {receiptBranch?.name || 'Balita Center'}
                  </p>
                  <p className="text-xs text-[#5A6B8A]">
                    {receiptBranch?.address}
                  </p>
                </div>
                <StatusChip label="LUNAS" tone="teal" />
              </div>

              <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-[#5A6B8A]">Nomor Kwitansi</dt>
                  <dd className="font-mono font-semibold text-[#16233F]">
                    {receiptInvoice.receiptNumber || receiptInvoice.invoiceNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5A6B8A]">Tanggal Pelunasan</dt>
                  <dd className="font-semibold text-[#16233F]">
                    {formatShortDate(receiptInvoice.paidAt || '2026-11-27')}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5A6B8A]">Nama Siswa</dt>
                  <dd className="font-semibold text-[#16233F]">
                    {receiptChild?.fullName} ({receiptInvoice.program})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5A6B8A]">Wali Murid</dt>
                  <dd className="font-semibold text-[#16233F]">
                    {receiptChild?.guardian.name}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5A6B8A]">Periode Pembayaran</dt>
                  <dd className="font-semibold text-[#16233F]">
                    SPP Bulanan · {receiptInvoice.period}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5A6B8A]">Metode Pencatatan</dt>
                  <dd className="font-semibold text-[#16233F]">
                    {receiptInvoice.paymentMethod || 'Konfirmasi Staf Keuangan'}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 flex items-center justify-between rounded-xl bg-white p-4 border border-[#E6EAF2]">
                <span className="text-sm font-semibold text-[#5A6B8A]">
                  Total Diterima
                </span>
                <span className="font-display text-xl font-extrabold tabular-nums text-[#173FAD]">
                  {formatRupiah(receiptInvoice.amount)}
                </span>
              </div>

              <p className="mt-4 text-[11px] text-[#5A6B8A]">
                {demoMode
                  ? 'Kwitansi ini diterbitkan dari Mode Demo (data contoh) setelah pembayaran dikonfirmasi.'
                  : `Kwitansi resmi ${organizationName || 'Balita Center'} diterbitkan otomatis setelah pembayaran dikonfirmasi staf keuangan.`}
              </p>
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setReceiptInvoice(null)}
                className="btn-press min-h-[44px] rounded-xl border border-[#E6EAF2] px-4 py-2 text-sm font-semibold text-[#16233F]"
              >
                Tutup
              </button>
              <button
                type="button"
                disabled={downloadingPdfId === receiptInvoice.id}
                onClick={() => void handleDownloadReceiptPdf(receiptInvoice)}
                className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-5 py-2 text-sm font-semibold text-white hover:bg-[#102C7A] disabled:opacity-60"
              >
                {downloadingPdfId === receiptInvoice.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileDown className="h-4 w-4" />
                )}
                {downloadingPdfId === receiptInvoice.id
                  ? 'Menyiapkan PDF...'
                  : 'Unduh Kwitansi PDF'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Catat Buku Kas (Validasi Server) */}
      <Modal
        open={cashModalOpen}
        onClose={() => setCashModalOpen(false)}
        title="Catat Entri Buku Kas"
        subtitle="Sumber buku kas diverifikasi oleh server dan Firestore rules sebelum disimpan."
      >
        <form onSubmit={(e) => void handleCashBookSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cash-type"
                className="block text-sm font-semibold text-[#16233F]"
              >
                Arus Kas
              </label>
              <select
                id="cash-type"
                value={cashType}
                onChange={(e) => setCashType(e.target.value as 'masuk' | 'keluar')}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm"
              >
                <option value="masuk">Kas Masuk (+)</option>
                <option value="keluar">Kas Keluar (-)</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="cash-source"
                  className="block text-sm font-semibold text-[#16233F]"
                >
                  Sumber Buku Kas
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setCustomSourceMode((prev) => {
                      const next = !prev;
                      setCashSource(next ? 'sumber_tidak_sah' : 'manual');
                      setCashServerError('');
                      return next;
                    });
                  }}
                  className="text-[11px] font-semibold text-[#173FAD] hover:underline"
                >
                  {customSourceMode ? 'Pakai daftar sah' : 'Uji nilai kustom'}
                </button>
              </div>
              {customSourceMode ? (
                <input
                  id="cash-source"
                  type="text"
                  value={cashSource}
                  onChange={(e) => setCashSource(e.target.value)}
                  placeholder="Contoh: donasi_lain (akan ditolak server)"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 font-mono text-sm"
                />
              ) : (
                <select
                  id="cash-source"
                  value={cashSource}
                  onChange={(e) => setCashSource(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm"
                >
                  {VALID_CASH_SOURCES.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cash-amount"
                className="block text-sm font-semibold text-[#16233F]"
              >
                Nominal (Rp)
              </label>
              <input
                id="cash-amount"
                type="number"
                min={1000}
                step={1000}
                required
                value={cashAmount}
                onChange={(e) => setCashAmount(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="cash-ref"
                className="block text-sm font-semibold text-[#16233F]"
              >
                Nomor Referensi / Nota
              </label>
              <input
                id="cash-ref"
                type="text"
                required
                value={cashReference}
                onChange={(e) => setCashReference(e.target.value)}
                placeholder="Contoh: NOTA-202611-09"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="cash-desc"
              className="block text-sm font-semibold text-[#16233F]"
            >
              Deskripsi Transaksi
            </label>
            <input
              id="cash-desc"
              type="text"
              required
              value={cashDescription}
              onChange={(e) => setCashDescription(e.target.value)}
              placeholder="Contoh: Pembelian kertas lipat dan cat air kelas Playgroup"
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm"
            />
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-[#F2FBF7] p-3 text-xs text-[#0E4D45]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#008F83]" />
            <span>
              Validasi server hanya menerima 6 sumber sah: manual, tagihan, spp_massal, nota, payroll, dan konfirmasi_online. Nilai lain ditolak dengan status 400.
            </span>
          </div>

          {cashServerError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#F6C5C0] bg-[#FDECEA] p-3 text-xs font-medium text-[#B3261E]"
            >
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{cashServerError}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[#E6EAF2] pt-4">
            <button
              type="button"
              onClick={() => setCashModalOpen(false)}
              className="btn-press min-h-[44px] rounded-xl border border-[#E6EAF2] px-4 py-2 text-sm font-semibold text-[#16233F]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={cashSubmitting}
              className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-5 py-2 text-sm font-semibold text-white hover:bg-[#102C7A] disabled:opacity-60"
            >
              {cashSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {cashSubmitting ? 'Memvalidasi di Server...' : 'Simpan ke Buku Kas'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Pembayaran Online SPP (only mounted when enabled & active) */}
      {payingInvoice && (
        <OnlinePaymentModal
          invoice={payingInvoice}
          childName={
            childrenList.find((c) => c.id === payingInvoice.childId)?.fullName ||
            'Siswa'
          }
          onClose={() => setPayingInvoice(null)}
          onSettled={onCompleteOnlinePayment}
        />
      )}
    </div>
  );
}
