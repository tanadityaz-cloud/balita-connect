'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Loader2,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { Modal, StatusChip } from '@/components/ui-primitives';
import { formatRupiah } from '@/lib/utils';
import type { Invoice } from '@/lib/types';

type PaymentChannel = 'QRIS' | 'VA_BCA' | 'VA_MANDIRI' | 'VA_BRI';

export interface VerifiedOnlineSettlement {
  invoiceId: string;
  paidAt: string;
  paymentMethod: string;
  receiptNumber: string;
  transactionId: string;
}

interface CheckoutSession {
  transactionId: string;
  invoiceId: string;
  invoiceNumber: string;
  amount: number;
  channel: PaymentChannel;
  channelLabel: string;
  channelNote: string;
  paymentCode: string;
  expiresAt: string;
  signature: string;
}

interface OnlinePaymentModalProps {
  invoice: Invoice | null;
  childName: string;
  onClose: () => void;
  onSettled: (settlement: VerifiedOnlineSettlement) => Promise<void> | void;
}

const CHANNEL_OPTIONS: { id: PaymentChannel; label: string; desc: string }[] = [
  { id: 'QRIS', label: 'QRIS', desc: 'Mobile banking & e-wallet' },
  { id: 'VA_BCA', label: 'VA BCA', desc: 'Virtual Account BCA' },
  { id: 'VA_MANDIRI', label: 'VA Mandiri', desc: 'Virtual Account Mandiri' },
  { id: 'VA_BRI', label: 'VA BRI', desc: 'Virtual Account BRI' },
];

export function OnlinePaymentModal({
  invoice,
  childName,
  onClose,
  onSettled,
}: OnlinePaymentModalProps) {
  const [selectedChannel, setSelectedChannel] = useState<PaymentChannel>('QRIS');
  const [session, setSession] = useState<CheckoutSession | null>(null);
  const [loadingStep, setLoadingStep] = useState<'idle' | 'checkout' | 'webhook'>('idle');
  const [error, setError] = useState('');

  const handleClose = () => {
    setSession(null);
    setError('');
    setLoadingStep('idle');
    onClose();
  };

  const handleCreateCheckout = async () => {
    if (!invoice) return;
    setError('');
    setLoadingStep('checkout');
    try {
      const res = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          amount: invoice.amount,
          childName,
          period: invoice.period,
          channel: selectedChannel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal membuat kode pembayaran.');
      }
      setSession(data as CheckoutSession);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menghubungi server pembayaran.'
      );
    } finally {
      setLoadingStep('idle');
    }
  };

  const handleVerifyAndSettle = async () => {
    if (!session) return;
    setError('');
    setLoadingStep('webhook');
    try {
      const res = await fetch('/api/payments/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactionId: session.transactionId,
          invoiceId: session.invoiceId,
          invoiceNumber: session.invoiceNumber,
          amount: session.amount,
          channel: session.channel,
          status: 'SETTLED',
          signature: session.signature,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.verified) {
        throw new Error(
          data.error || 'Verifikasi webhook pembayaran ditolak oleh server.'
        );
      }

      await onSettled({
        invoiceId: data.invoiceId,
        paidAt: data.paidAt,
        paymentMethod: data.paymentMethod,
        receiptNumber: data.receiptNumber,
        transactionId: data.transactionId,
      });
      handleClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal menyelesaikan pelunasan tagihan.'
      );
    } finally {
      setLoadingStep('idle');
    }
  };

  return (
    <Modal
      open={Boolean(invoice)}
      onClose={handleClose}
      title="Pembayaran SPP Online"
      subtitle="Sesi checkout & verifikasi webhook HMAC-SHA256 langsung ke Buku Kas"
    >
      {invoice && (
        <div className="space-y-5">
          {/* Invoice Summary */}
          <div className="rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0] p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs text-[#5A6B8A]">
                  {invoice.invoiceNumber} · {invoice.period}
                </p>
                <p className="mt-0.5 font-display text-base font-bold text-[#16233F]">
                  {childName} ({invoice.program})
                </p>
              </div>
              <StatusChip label="Belum Lunas" tone="amber" />
            </div>
            <p className="mt-3 font-display text-2xl font-extrabold tabular-nums text-[#173FAD]">
              {formatRupiah(invoice.amount)}
            </p>
          </div>

          {!session ? (
            <>
              <div>
                <p className="text-sm font-semibold text-[#16233F]">
                  Pilih Kanal Pembayaran
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  {CHANNEL_OPTIONS.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setSelectedChannel(ch.id)}
                      className={`btn-press rounded-xl border p-3 text-left transition-colors ${
                        selectedChannel === ch.id
                          ? 'border-[#173FAD] bg-[#E8EEFC]/60 text-[#173FAD]'
                          : 'border-[#E6EAF2] bg-white text-[#16233F] hover:bg-[#FFF9F0]'
                      }`}
                    >
                      <p className="text-sm font-bold">{ch.label}</p>
                      <p className="mt-0.5 text-xs text-[#5A6B8A]">{ch.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-[#F6C5C0] bg-[#FDECEA] p-3 text-xs text-[#B3261E]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex justify-end gap-2.5 border-t border-[#E6EAF2] pt-4">
                <button
                  type="button"
                  onClick={handleClose}
                  className="btn-press min-h-[44px] rounded-xl border border-[#E6EAF2] px-4 py-2 text-sm font-semibold text-[#16233F]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={loadingStep !== 'idle'}
                  onClick={handleCreateCheckout}
                  className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-5 py-2 text-sm font-semibold text-white hover:bg-[#102C7A] disabled:opacity-50"
                >
                  {loadingStep === 'checkout' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CreditCard className="h-4 w-4" />
                  )}
                  Buat Kode Pembayaran
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-3 rounded-2xl border border-[#BCE9D7] bg-[#F2FBF7] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0E4D45]">
                    <QrCode className="h-4 w-4 text-[#008F83]" />
                    <span>{session.channelLabel}</span>
                  </div>
                  <StatusChip label="Menunggu Pelunasan" tone="teal" />
                </div>

                <div className="rounded-xl border border-[#BCE9D7] bg-white p-3.5">
                  <p className="text-[11px] font-medium text-[#5A6B8A]">
                    {session.channel === 'QRIS'
                      ? 'Kode Referensi QRIS'
                      : 'Nomor Virtual Account'}
                  </p>
                  <p className="mt-1 font-mono text-base font-bold tracking-wider text-[#16233F]">
                    {session.paymentCode}
                  </p>
                  <p className="mt-1.5 text-[11px] text-[#5A6B8A]">
                    ID Transaksi: <span className="font-mono">{session.transactionId}</span>
                  </p>
                </div>

                <div className="flex items-start gap-2 text-xs text-[#0E4D45]">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#008F83]" />
                  <span>
                    {session.channelNote} Setelah menekan tombol pelunasan, server akan memverifikasi tanda tangan HMAC-SHA256 webhook dan mencatat transaksi ke Buku Kas sebagai{' '}
                    <code className="font-mono font-semibold">konfirmasi_online</code>.
                  </span>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-[#F6C5C0] bg-[#FDECEA] p-3 text-xs text-[#B3261E]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#E6EAF2] pt-4">
                <button
                  type="button"
                  disabled={loadingStep !== 'idle'}
                  onClick={() => setSession(null)}
                  className="btn-press min-h-[44px] rounded-xl border border-[#E6EAF2] px-4 py-2 text-sm font-semibold text-[#16233F]"
                >
                  Ganti Kanal
                </button>
                <button
                  type="button"
                  disabled={loadingStep !== 'idle'}
                  onClick={handleVerifyAndSettle}
                  className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#008F83] px-5 py-2 text-sm font-semibold text-white hover:bg-[#00776D] disabled:opacity-50"
                >
                  {loadingStep === 'webhook' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Konfirmasi &amp; Verifikasi Pelunasan
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
