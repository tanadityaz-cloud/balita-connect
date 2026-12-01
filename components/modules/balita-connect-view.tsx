'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import {
  AlertTriangle,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Eye,
  FileDown,
  FileText,
  HeartPulse,
  Home,
  Loader2,
  Lock,
  MessageCircle,
  Send,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type { VerifiedOnlineSettlement } from '@/components/online-payment-modal';
import {
  ChildAvatar,
  Modal,
  StatusChip,
  getInvoiceStatusMeta,
} from '@/components/ui-primitives';
import { cn, formatRupiah, formatShortDate } from '@/lib/utils';
import type {
  AnecdotalNote,
  Branch,
  BranchDocumentStampConfig,
  Child,
  DailyReport,
  DevelopmentalScreening,
  Invoice,
  ParentMessage,
  SchoolAnnouncement,
  SchoolEvent,
  StudentReportCard,
} from '@/lib/types';

const OnlinePaymentModal = dynamic(
  () =>
    import('@/components/online-payment-modal').then(
      (m) => m.OnlinePaymentModal
    ),
  { ssr: false }
);

type ConnectSection =
  | 'beranda'
  | 'laporan'
  | 'perkembangan'
  | 'kesehatan'
  | 'tagihan'
  | 'pesan'
  | 'event'
  | 'pengumuman'
  | 'dokumen';

interface BalitaConnectViewProps {
  demoMode: boolean;
  organizationName: string;
  branch: Branch | null;
  onlinePaymentEnabled: boolean;
  manualPaymentInstruction: string;
  stampConfig?: BranchDocumentStampConfig | null;
  childData: Child | null; // Strictly 1 child scoped for parent isolation (null when empty operational mode)
  publishedReports: DailyReport[]; // Strictly published reports for this 1 child!
  approvedReportCards: StudentReportCard[];
  screening?: DevelopmentalScreening;
  anecdotalNotes: AnecdotalNote[];
  invoices: Invoice[];
  messages: ParentMessage[];
  events: SchoolEvent[];
  announcements: SchoolAnnouncement[];
  onSendMessage: (text: string) => void;
  onUpdateRsvp: (eventId: string, status: 'hadir' | 'tidak_hadir') => void;
  onCompleteOnlinePayment: (settlement: VerifiedOnlineSettlement) => Promise<void>;
  onOpenSettings?: () => void;
}

const CONNECT_TABS: {
  id: ConnectSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'beranda', label: 'Beranda', icon: Home },
  { id: 'laporan', label: 'Laporan', icon: ClipboardList },
  { id: 'perkembangan', label: 'Rapor', icon: TrendingUp },
  { id: 'kesehatan', label: 'Kesehatan', icon: HeartPulse },
  { id: 'tagihan', label: 'Tagihan', icon: Wallet },
  { id: 'pesan', label: 'Pesan', icon: MessageCircle },
  { id: 'event', label: 'Event', icon: Calendar },
  { id: 'pengumuman', label: 'Info', icon: Bell },
  { id: 'dokumen', label: 'Dokumen', icon: FileText },
];

export function BalitaConnectView({
  demoMode,
  organizationName,
  branch,
  onlinePaymentEnabled,
  manualPaymentInstruction,
  stampConfig,
  childData,
  publishedReports,
  approvedReportCards,
  screening,
  anecdotalNotes,
  invoices,
  messages,
  events,
  announcements,
  onSendMessage,
  onUpdateRsvp,
  onCompleteOnlinePayment,
  onOpenSettings,
}: BalitaConnectViewProps) {
  const [section, setSection] = useState<ConnectSection>('beranda');
  const [messageInput, setMessageInput] = useState('');
  const [receiptInvoice, setReceiptInvoice] = useState<Invoice | null>(null);
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState('');

  const latestReport = publishedReports[0] || null;

  const handleDownloadReceiptPdf = async (inv: Invoice) => {
    if (!childData) return;
    setPdfError('');
    setDownloadingId(inv.id);
    try {
      const { downloadReceiptPdf } = await import('@/lib/pdf-export');
      await downloadReceiptPdf({
        organizationName,
        branch,
        invoice: inv,
        child: childData,
        stampConfig,
        demoMode,
      });
    } catch (err) {
      setPdfError(
        err instanceof Error
          ? err.message
          : 'Gagal mengunduh berkas PDF kwitansi.'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadRaporPdf = async (card: StudentReportCard) => {
    if (!childData || card.status !== 'terbit') return;
    setPdfError('');
    setDownloadingId(card.id);
    try {
      const { downloadReportCardPdf } = await import('@/lib/pdf-export');
      await downloadReportCardPdf({
        organizationName,
        branch,
        reportCard: card,
        child: childData,
        stampConfig,
        demoMode,
      });
    } catch (err) {
      setPdfError(
        err instanceof Error
          ? err.message
          : 'Gagal mengunduh berkas PDF rapor.'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  if (!childData) {
    return (
      <section className="mx-auto max-w-xl rounded-[20px] border border-[#E6EAF2] bg-white p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F2FBF7] text-[#008F83]">
          <Lock className="h-6 w-6" />
        </span>
        <h2 className="mt-4 font-display text-lg font-bold text-[#16233F]">
          Belum Ada Data Anak Terhubung di Balita Connect
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#5A6B8A]">
          {demoMode
            ? 'Data contoh sedang dimuat atau belum memiliki siswa.'
            : 'Mode Demo sedang mati dan belum ada data anak terdaftar di ruang kerja operasional. Daftarkan anak terlebih dahulu melalui akun staf, atau nyalakan Mode Demo di Pengaturan untuk melihat pratinjau portal orang tua.'}
        </p>
        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="btn-press mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#173FAD] px-5 text-sm font-semibold text-white hover:bg-[#102C7A]"
          >
            Buka Pengaturan
          </button>
        )}
      </section>
    );
  }

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim()) return;
    onSendMessage(messageInput.trim());
    setMessageInput('');
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      {/* Desktop Context Panel explaining strict parent isolation */}
      <aside className="hidden space-y-4 lg:col-span-4 lg:block">
        <div className="rounded-[20px] border border-[#E6EAF2] bg-white p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#008F83]">
            <Lock className="h-4 w-4" />
            <span>Isolasi Akun Orang Tua Aktif</span>
          </div>
          <h2 className="mt-2 font-display text-lg font-bold text-[#16233F]">
            Portal Orang Tua: Balita Connect
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#5A6B8A]">
            Tampilan di samping adalah pengalaman aktual wali murid <strong>{childData.guardian.name}</strong>. Orang tua hanya dapat melihat data milik <strong>{childData.fullName}</strong> dan tidak dapat mengakses anak lain.
          </p>

          <div className="mt-5 space-y-2.5 border-t border-[#E6EAF2] pt-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#5A6B8A]">Laporan berstatus Terbit</span>
              <span className="font-bold tabular-nums text-[#008F83]">
                {publishedReports.length} laporan
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#5A6B8A]">Draft / Review tersembunyi</span>
              <span className="font-semibold text-[#16233F]">Otomatis difilter</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#5A6B8A]">Seksi aktif</span>
              <span className="font-semibold text-[#173FAD]">9 seksi lengkap</span>
            </div>
          </div>
        </div>

        <div className="rounded-[20px] border border-[#BCE9D7] bg-[#F2FBF7] p-5 text-xs leading-relaxed text-[#0E4D45]">
          <p className="font-display font-bold">Uji sinkronisasi langsung:</p>
          <p className="mt-1">
            Bila staf menerbitkan laporan baru untuk <strong>{childData.nickname}</strong> di modul Daily Reports, laporan tersebut langsung muncul pada tab <strong>Laporan</strong> di Balita Connect ini.
          </p>
        </div>
      </aside>

      {/* Phone Frame on Desktop / Full Bleed on Mobile */}
      <div className="lg:col-span-8 lg:flex lg:justify-center">
        <div className="w-full overflow-hidden rounded-[20px] border border-[#E6EAF2] bg-[#FFF9F0] lg:max-w-[440px] lg:rounded-[34px] lg:border-[8px] lg:border-[#16233F] lg:shadow-[0_24px_60px_rgba(22,35,63,0.18)]">
          {/* App Top Bar inside Balita Connect */}
          <div className="bg-[#173FAD] px-5 pb-5 pt-5 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-medium text-[#BCE9D7]">
                  Balita Connect · {childData.program}
                </p>
                <p className="font-display text-base font-bold">
                  {childData.fullName}
                </p>
              </div>
              <ChildAvatar
                name={childData.fullName}
                seed={childData.id}
                size="md"
                className="ring-2 ring-white/25"
              />
            </div>

            {/* 9-section scrollable pills/tabs inside phone */}
            <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
              {CONNECT_TABS.map((t) => {
                const Icon = t.icon;
                const active = section === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSection(t.id)}
                    className={cn(
                      'btn-press inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap',
                      active
                        ? 'bg-[#BCE9D7] text-[#102C7A]'
                        : 'bg-white/12 text-white hover:bg-white/20'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile Viewport Content */}
          <div className="min-h-[560px] space-y-4 p-4 sm:p-5">
            {/* 1. BERANDA */}
            {section === 'beranda' && (
              <>
                <div className="rounded-2xl border border-[#E6EAF2] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#5A6B8A]">
                      Ringkasan Hari Ini
                    </span>
                    <StatusChip label={childData.attendanceToday} tone="sage" />
                  </div>
                  <p className="mt-1.5 font-display text-base font-bold text-[#16233F]">
                    Kelas {childData.program} · {childData.ageLabel}
                  </p>
                  {latestReport ? (
                    <p className="mt-1 text-xs leading-relaxed text-[#5A6B8A]">
                      Mood {latestReport.condition.mood} · Makan siang{' '}
                      {latestReport.condition.mealLevel} · Tidur{' '}
                      {latestReport.condition.napQuality}.
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-[#5A6B8A]">
                      Laporan harian hari ini belum diterbitkan oleh guru.
                    </p>
                  )}
                </div>

                {childData.health.allergies.length > 0 && (
                  <div className="flex items-start gap-2.5 rounded-2xl border border-[#F6C5C0] bg-[#FDECEA] p-3.5 text-xs text-[#B3261E]">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      <strong>Catatan Alergi Aktif:</strong>{' '}
                      {childData.health.allergies.join(', ')} (terpantau oleh guru &amp; dapur sekolah).
                    </span>
                  </div>
                )}

                {latestReport && (
                  <div className="rounded-2xl border border-[#E6EAF2] bg-white p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#008F83]">
                        Laporan Harian Terbaru
                      </span>
                      <span className="text-[11px] text-[#5A6B8A]">
                        {formatShortDate(latestReport.date)}
                      </span>
                    </div>
                    {latestReport.photos[0] && (
                      <img
                        src={latestReport.photos[0].url}
                        alt={latestReport.photos[0].caption}
                        className="mt-3 h-36 w-full rounded-xl object-cover"
                      />
                    )}
                    <p className="mt-3 text-sm font-semibold text-[#16233F]">
                      {latestReport.activities.find((a) => a.isStarred)?.apparatus ||
                        latestReport.activities[0]?.apparatus}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-[#5A6B8A]">
                      {latestReport.activities.find((a) => a.isStarred)?.description}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSection('laporan')}
                      className="btn-press mt-3 min-h-[42px] w-full rounded-xl bg-[#173FAD] py-2 text-xs font-semibold text-white"
                    >
                      Baca Laporan Lengkap
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSection('tagihan')}
                    className="btn-press rounded-2xl border border-[#E6EAF2] bg-white p-3.5 text-left"
                  >
                    <p className="text-[11px] text-[#5A6B8A]">SPP November</p>
                    <p className="mt-1 font-display text-sm font-bold text-[#008F83]">
                      {invoices[0]?.status === 'lunas' ? 'Lunas' : 'Cek Tagihan'}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSection('event')}
                    className="btn-press rounded-2xl border border-[#E6EAF2] bg-white p-3.5 text-left"
                  >
                    <p className="text-[11px] text-[#5A6B8A]">Agenda Terdekat</p>
                    <p className="mt-1 font-display text-sm font-bold text-[#173FAD]">
                      {events.length} Acara
                    </p>
                  </button>
                </div>
              </>
            )}

            {/* 2. LAPORAN HARIAN (STRICTLY PUBLISHED ONLY) */}
            {section === 'laporan' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-[#16233F]">
                    Laporan Harian Terbit
                  </h3>
                  <StatusChip
                    label={`${publishedReports.length} Terbit`}
                    tone="teal"
                  />
                </div>

                {publishedReports.length === 0 ? (
                  <div className="rounded-2xl border border-[#E6EAF2] bg-white p-6 text-center text-xs text-[#5A6B8A]">
                    Belum ada laporan harian berstatus Terbit untuk {childData.nickname}.
                  </div>
                ) : (
                  publishedReports.map((rep) => (
                    <article
                      key={rep.id}
                      className="space-y-3 rounded-2xl border border-[#E6EAF2] bg-white p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display text-sm font-bold text-[#16233F]">
                          {formatShortDate(rep.date)}
                        </span>
                        <StatusChip label="Terbit" tone="teal" />
                      </div>

                      {rep.photos.length > 0 && (
                        <div className="grid grid-cols-1 gap-2">
                          {rep.photos.map((ph) => (
                            <figure key={ph.id}>
                              <img
                                src={ph.url}
                                alt={ph.caption}
                                className="h-36 w-full rounded-xl object-cover"
                              />
                              <figcaption className="mt-1 text-[11px] text-[#5A6B8A]">
                                {ph.caption}
                              </figcaption>
                            </figure>
                          ))}
                        </div>
                      )}

                      <div className="space-y-2">
                        {rep.activities.map((act) => (
                          <div
                            key={act.id}
                            className="rounded-xl bg-[#FFF9F0] p-3 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-[#173FAD]">
                                {act.apparatus}
                              </span>
                              <span className="tabular-nums text-[#5A6B8A]">
                                {act.time}
                              </span>
                            </div>
                            <p className="mt-1 leading-relaxed text-[#16233F]">
                              {act.description}
                            </p>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-xl bg-[#F2FBF7] p-2.5">
                          <p className="text-[11px] text-[#5A6B8A]">Mood &amp; Makan</p>
                          <p className="font-semibold text-[#16233F]">
                            {rep.condition.mood} · {rep.condition.mealLevel}
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#F2FBF7] p-2.5">
                          <p className="text-[11px] text-[#5A6B8A]">Tidur Siang</p>
                          <p className="font-semibold text-[#16233F]">
                            {rep.condition.napQuality}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#BCE9D7] bg-[#F2FBF7] p-3 text-xs">
                        <p className="font-bold text-[#0E4D45]">
                          Saran Kegiatan di Rumah: {rep.homeActivityTitle}
                        </p>
                        <p className="mt-1 leading-relaxed text-[#16233F]">
                          {rep.homeActivityGuide}
                        </p>
                      </div>
                    </article>
                  ))
                )}
              </div>
            )}

            {/* 3. PERKEMBANGAN & RAPOR */}
            {section === 'perkembangan' && (
              <div className="space-y-4">
                <h3 className="font-display text-base font-bold text-[#16233F]">
                  Perkembangan &amp; Rapor 6 Aspek PAUD
                </h3>

                {pdfError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#F6C5C0] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]"
                  >
                    {pdfError}
                  </div>
                )}

                {approvedReportCards.length > 0 && (
                  <div className="space-y-2.5">
                    {approvedReportCards.map((card) => (
                      <div
                        key={card.id}
                        className="rounded-2xl border border-[#BCE9D7] bg-[#F4FBF8] p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-[#00695F]">
                              Rapor Resmi Disetujui · {card.period}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#5A6B8A]">
                              Disetujui {card.approvedBy || branch?.principalName || 'Kepala Sekolah'} · Terbit{' '}
                              {formatShortDate(card.publishedAt || '2026-11-26')}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={downloadingId === card.id}
                            onClick={() => void handleDownloadRaporPdf(card)}
                            className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#008F83] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#006F66] disabled:opacity-60"
                          >
                            {downloadingId === card.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <FileDown className="h-3.5 w-3.5" />
                            )}
                            {downloadingId === card.id
                              ? 'Membuat PDF...'
                              : 'Unduh Rapor PDF'}
                          </button>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#16233F]">
                          {card.summaryHighlight}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {screening && (
                  <div className="space-y-2.5">
                    {screening.aspects.map((asp) => (
                      <div
                        key={asp.name}
                        className="rounded-2xl border border-[#E6EAF2] bg-white p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-[#16233F]">
                            {asp.name}
                          </p>
                          <StatusChip
                            label={
                              asp.status === 'Berkembang Sangat Baik'
                                ? 'Sangat Baik'
                                : 'Sesuai Harapan'
                            }
                            tone="teal"
                          />
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#5A6B8A]">
                          {asp.note}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {anecdotalNotes.length > 0 && (
                  <div className="rounded-2xl border border-[#E6EAF2] bg-white p-4">
                    <p className="text-xs font-bold text-[#173FAD]">
                      Observasi Guru Terbaru
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#16233F]">
                      {anecdotalNotes[0].observedBehavior}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* 4. KESEHATAN */}
            {section === 'kesehatan' && (
              <div className="space-y-3">
                <h3 className="font-display text-base font-bold text-[#16233F]">
                  Catatan Kesehatan {childData.nickname}
                </h3>
                <div className="rounded-2xl border border-[#E6EAF2] bg-white p-4 text-xs space-y-2">
                  <p>
                    Golongan Darah:{' '}
                    <strong className="text-[#16233F]">{childData.health.bloodType}</strong>
                  </p>
                  <p>
                    Alergi:{' '}
                    <strong className="text-[#B3261E]">
                      {childData.health.allergies.join(', ') || 'Tidak ada'}
                    </strong>
                  </p>
                </div>
                {childData.health.medicalChecks.map((mc) => (
                  <div
                    key={mc.date}
                    className="rounded-2xl border border-[#E6EAF2] bg-white p-4 text-xs"
                  >
                    <div className="flex justify-between font-semibold text-[#16233F]">
                      <span>{formatShortDate(mc.date)}</span>
                      <span className="tabular-nums text-[#008F83]">
                        {mc.heightCm} cm · {mc.weightKg} kg
                      </span>
                    </div>
                    <p className="mt-1 text-[#5A6B8A]">{mc.note}</p>
                  </div>
                ))}
              </div>
            )}

            {/* 5. TAGIHAN & PEMBAYARAN */}
            {section === 'tagihan' && (
              <div className="space-y-3">
                <h3 className="font-display text-base font-bold text-[#16233F]">
                  Tagihan SPP &amp; Kwitansi
                </h3>

                {pdfError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#F6C5C0] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]"
                  >
                    {pdfError}
                  </div>
                )}

                {!onlinePaymentEnabled && (
                  <div className="rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0] p-4 text-xs leading-relaxed text-[#16233F]">
                    <p className="font-bold text-[#173FAD]">
                      Instruksi Pembayaran Manual ({branch?.name || 'Cabang Sekolah'})
                    </p>
                    <p className="mt-1 text-[#5A6B8A]">{manualPaymentInstruction}</p>
                  </div>
                )}

                {invoices.map((inv) => {
                  const meta = getInvoiceStatusMeta(inv.status);
                  return (
                    <div
                      key={inv.id}
                      className="rounded-2xl border border-[#E6EAF2] bg-white p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#16233F]">
                            SPP {inv.period}
                          </p>
                          <p className="font-mono text-[11px] text-[#5A6B8A]">
                            {inv.invoiceNumber} · Jatuh tempo {formatShortDate(inv.dueDate)}
                          </p>
                        </div>
                        <StatusChip label={meta.label} tone={meta.tone} />
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6EAF2] pt-3">
                        <span className="font-display text-base font-extrabold tabular-nums text-[#16233F]">
                          {formatRupiah(inv.amount)}
                        </span>
                        {inv.status === 'lunas' ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setReceiptInvoice(inv)}
                              className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E6EAF2] bg-white px-3 py-1.5 text-xs font-semibold text-[#16233F]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Lihat
                            </button>
                            <button
                              type="button"
                              disabled={downloadingId === inv.id}
                              onClick={() => void handleDownloadReceiptPdf(inv)}
                              className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#BCE9D7] bg-[#F2FBF7] px-3 py-1.5 text-xs font-semibold text-[#0E4D45] disabled:opacity-60"
                            >
                              {downloadingId === inv.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <FileDown className="h-3.5 w-3.5" />
                              )}
                              Unduh PDF
                            </button>
                          </div>
                        ) : onlinePaymentEnabled ? (
                          <button
                            type="button"
                            onClick={() => setPayingInvoice(inv)}
                            className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#173FAD] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#102C7A]"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            Bayar SPP Online
                          </button>
                        ) : (
                          <span className="text-[11px] font-medium text-[#5A6B8A]">
                            {inv.status === 'terkonfirmasi'
                              ? 'Bukti diterima · menunggu verifikasi staf keuangan'
                              : 'Menunggu pembayaran manual & konfirmasi staf'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 6. PESAN KE SEKOLAH */}
            {section === 'pesan' && (
              <div className="flex h-[500px] flex-col rounded-2xl border border-[#E6EAF2] bg-white">
                <div className="border-b border-[#E6EAF2] px-4 py-3">
                  <p className="font-display text-sm font-bold text-[#16233F]">
                    Pesan Resmi ke Guru Kelas
                  </p>
                  <p className="text-[11px] text-[#5A6B8A]">
                    {childData.program} · {branch?.name || 'Cabang Sekolah'}
                  </p>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={cn(
                        'max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed',
                        m.sender === 'orang_tua'
                          ? 'ml-auto bg-[#173FAD] text-white'
                          : 'bg-[#FFF9F0] text-[#16233F] border border-[#E6EAF2]'
                      )}
                    >
                      <p className="font-semibold opacity-80">{m.senderName}</p>
                      <p className="mt-1">{m.text}</p>
                      <p className="mt-1 text-[10px] opacity-75">{m.timestamp}</p>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleSend}
                  className="flex items-center gap-2 border-t border-[#E6EAF2] p-3"
                >
                  <label htmlFor="connect-msg" className="sr-only">
                    Tulis pesan ke guru
                  </label>
                  <input
                    id="connect-msg"
                    type="text"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    placeholder="Tulis pesan untuk guru..."
                    className="min-h-[44px] flex-1 rounded-xl border border-[#D4DCEB] px-3 text-xs focus:border-[#173FAD] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Kirim pesan"
                    className="btn-press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#008F83] text-white"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            )}

            {/* 7. EVENT & RSVP */}
            {section === 'event' && (
              <div className="space-y-3">
                <h3 className="font-display text-base font-bold text-[#16233F]">
                  Agenda Sekolah &amp; RSVP
                </h3>
                {events.map((ev) => (
                  <article
                    key={ev.id}
                    className="rounded-2xl border border-[#E6EAF2] bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-display text-sm font-bold text-[#16233F]">
                        {ev.title}
                      </h4>
                      <StatusChip
                        label={
                          ev.rsvpStatus === 'hadir'
                            ? 'Hadir'
                            : ev.rsvpStatus === 'tidak_hadir'
                            ? 'Tidak Hadir'
                            : 'Belum RSVP'
                        }
                        tone={
                          ev.rsvpStatus === 'hadir'
                            ? 'teal'
                            : ev.rsvpStatus === 'tidak_hadir'
                            ? 'neutral'
                            : 'amber'
                        }
                      />
                    </div>
                    <p className="mt-1 text-xs text-[#173FAD]">
                      {formatShortDate(ev.date)} · {ev.time}
                    </p>
                    <p className="mt-1 text-xs text-[#5A6B8A]">{ev.description}</p>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateRsvp(ev.id, 'hadir')}
                        className={cn(
                          'btn-press min-h-[40px] flex-1 rounded-xl text-xs font-semibold',
                          ev.rsvpStatus === 'hadir'
                            ? 'bg-[#008F83] text-white'
                            : 'border border-[#E6EAF2] bg-white text-[#16233F]'
                        )}
                      >
                        Konfirmasi Hadir
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateRsvp(ev.id, 'tidak_hadir')}
                        className={cn(
                          'btn-press min-h-[40px] flex-1 rounded-xl text-xs font-semibold',
                          ev.rsvpStatus === 'tidak_hadir'
                            ? 'bg-[#16233F] text-white'
                            : 'border border-[#E6EAF2] bg-white text-[#5A6B8A]'
                        )}
                      >
                        Berhalangan
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* 8. PENGUMUMAN */}
            {section === 'pengumuman' && (
              <div className="space-y-3">
                <h3 className="font-display text-base font-bold text-[#16233F]">
                  Pengumuman Resmi Sekolah
                </h3>
                {announcements.map((ann) => (
                  <article
                    key={ann.id}
                    className="rounded-2xl border border-[#E6EAF2] bg-white p-4"
                  >
                    <p className="text-[11px] font-semibold text-[#008F83]">
                      {formatShortDate(ann.date)} · {ann.target}
                    </p>
                    <h4 className="mt-1 font-display text-sm font-bold text-[#16233F]">
                      {ann.title}
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#5A6B8A]">
                      {ann.body}
                    </p>
                  </article>
                ))}
              </div>
            )}

            {/* 9. DOKUMEN ANAK */}
            {section === 'dokumen' && (
              <div className="space-y-3">
                <h3 className="font-display text-base font-bold text-[#16233F]">
                  Dokumen Arsip {childData.nickname}
                </h3>
                {childData.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-[#E6EAF2] bg-white p-3.5"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#16233F]">{doc.type}</p>
                      <p className="text-[11px] text-[#5A6B8A]">{doc.fileName}</p>
                    </div>
                    <StatusChip label="Terverifikasi" tone="teal" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Receipt Modal inside Balita Connect */}
      <Modal
        open={Boolean(receiptInvoice)}
        onClose={() => setReceiptInvoice(null)}
        title="Kwitansi SPP · Balita Connect"
      >
        {receiptInvoice && (
          <div className="space-y-4">
            <div className="print-receipt rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/50 p-5 text-sm">
              <div className="flex items-center justify-between border-b border-[#E6EAF2] pb-3">
                <span className="font-display font-bold text-[#173FAD]">
                  {branch?.name || organizationName || 'Balita Center'}
                </span>
                <StatusChip label="Lunas" tone="teal" />
              </div>
              <div className="mt-3 space-y-2 text-xs">
                <p>No. Kwitansi: <strong className="font-mono">{receiptInvoice.receiptNumber || receiptInvoice.invoiceNumber}</strong></p>
                <p>Tanggal Lunas: <strong>{formatShortDate(receiptInvoice.paidAt || '2026-11-27')}</strong></p>
                <p>Siswa: <strong>{childData.fullName}</strong> ({childData.program})</p>
                <p>Periode: <strong>{receiptInvoice.period}</strong></p>
                <p className="pt-2 font-display text-lg font-extrabold tabular-nums text-[#173FAD]">
                  {formatRupiah(receiptInvoice.amount)}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReceiptInvoice(null)}
                className="btn-press inline-flex min-h-[42px] items-center rounded-xl border border-[#E6EAF2] px-4 py-2 text-xs font-semibold text-[#16233F]"
              >
                Tutup
              </button>
              <button
                type="button"
                disabled={downloadingId === receiptInvoice.id}
                onClick={() => void handleDownloadReceiptPdf(receiptInvoice)}
                className="btn-press inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#173FAD] px-4 py-2 text-xs font-semibold text-white hover:bg-[#102C7A] disabled:opacity-60"
              >
                {downloadingId === receiptInvoice.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileDown className="h-4 w-4" />
                )}
                {downloadingId === receiptInvoice.id
                  ? 'Membuat PDF...'
                  : 'Unduh Kwitansi PDF'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Online SPP Payment Modal inside Balita Connect (only mounted when toggle ON & active) */}
      {onlinePaymentEnabled && payingInvoice && (
        <OnlinePaymentModal
          invoice={payingInvoice}
          childName={childData.fullName}
          onClose={() => setPayingInvoice(null)}
          onSettled={onCompleteOnlinePayment}
        />
      )}
    </div>
  );
}
