'use client';

import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardList,
  Eye,
  FileCheck2,
  FileDown,
  Loader2,
  Plus,
  Send,
} from 'lucide-react';
import {
  ChildAvatar,
  EmptyState,
  Modal,
  StatusChip,
} from '@/components/ui-primitives';
import { resolveBranchStampConfig } from '@/lib/branch-features';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import { cn, formatShortDate } from '@/lib/utils';
import type {
  AnecdotalNote,
  Branch,
  BranchDocumentStampConfig,
  Child,
  DailyReport,
  DemoRole,
  DevelopmentalScreening,
  PaudAspectName,
  ReportCardStatus,
  StudentReportCard,
} from '@/lib/types';

interface RaporViewProps {
  demoMode?: boolean;
  organizationName: string;
  demoRole: DemoRole;
  activeBranchId: string;
  branches: Branch[];
  branchStampConfigs: BranchDocumentStampConfig[];
  childrenList: Child[];
  reports: DailyReport[];
  anecdotalNotes: AnecdotalNote[];
  screenings: DevelopmentalScreening[];
  reportCards: StudentReportCard[];
  actorName: string;
  onSaveReportCard: (card: StudentReportCard, message: string) => void;
}

const SIX_ASPECTS: PaudAspectName[] = [
  'Nilai Agama & Moral',
  'Fisik-Motorik',
  'Kognitif',
  'Bahasa',
  'Sosial-Emosional',
  'Seni',
];

function getRaporStatusMeta(status: ReportCardStatus) {
  if (status === 'terbit') {
    return { label: 'Terbit ke Balita Connect', tone: 'teal' as const };
  }
  if (status === 'menunggu_persetujuan') {
    return { label: 'Menunggu Persetujuan Kepsek', tone: 'amber' as const };
  }
  return { label: 'Draft Guru', tone: 'neutral' as const };
}

export function RaporView({
  demoMode = false,
  organizationName,
  demoRole,
  activeBranchId,
  branches,
  branchStampConfigs,
  childrenList,
  reports,
  anecdotalNotes,
  screenings,
  reportCards,
  actorName,
  onSaveReportCard,
}: RaporViewProps) {
  const [selectedCardId, setSelectedCardId] = useState<string>('');
  const [principalNoteInput, setPrincipalNoteInput] = useState('');
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [newChildId, setNewChildId] = useState('');
  const [newPeriod, setNewPeriod] = useState('Semester Ganjil 2026/2027');

  const branchChildren = useMemo(
    () =>
      childrenList.filter(
        (c) => activeBranchId === 'all' || c.branchId === activeBranchId
      ),
    [childrenList, activeBranchId]
  );

  const branchCards = useMemo(
    () =>
      reportCards.filter(
        (r) => activeBranchId === 'all' || r.branchId === activeBranchId
      ),
    [reportCards, activeBranchId]
  );

  const activeCard =
    branchCards.find((r) => r.id === selectedCardId) || branchCards[0] || null;
  const activeChild = activeCard
    ? childrenList.find((c) => c.id === activeCard.childId) || null
    : null;
  const activeBranch = activeCard
    ? branches.find((b) => b.id === activeCard.branchId) || null
    : null;

  // Linked authentic sources for the active child
  const linkedDailyReports = useMemo(
    () => (activeCard ? reports.filter((r) => r.childId === activeCard.childId) : []),
    [reports, activeCard]
  );
  const linkedAnecdotals = useMemo(
    () =>
      activeCard
        ? anecdotalNotes.filter((n) => n.childId === activeCard.childId)
        : [],
    [anecdotalNotes, activeCard]
  );
  const linkedScreening = useMemo(
    () =>
      activeCard
        ? screenings.find((s) => s.childId === activeCard.childId) || null
        : null,
    [screenings, activeCard]
  );

  const canCompose = hasPermission(demoRole, PERMISSIONS.REPORT_CARDS_WRITE);
  const canApprove = hasPermission(demoRole, PERMISSIONS.REPORT_CARDS_APPROVE);

  const handleComposeNewDraft = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = newChildId || branchChildren[0]?.id;
    const child = childrenList.find((c) => c.id === targetId);
    if (!child) return;

    const childReports = reports.filter((r) => r.childId === child.id);
    const childNotes = anecdotalNotes.filter((a) => a.childId === child.id);
    const childScr = screenings.find((s) => s.childId === child.id);

    const extractedMilestones: string[] = [];
    childReports.forEach((rep) => {
      rep.activities
        .filter((a) => a.isStarred)
        .forEach((act) => {
          extractedMilestones.push(
            `Menyelesaikan presentasi ${act.apparatus} (${act.area})`
          );
        });
    });
    if (extractedMilestones.length === 0) {
      extractedMilestones.push(
        `Menunjukkan kemandirian rutinitas kelas ${child.program} secara konsisten`
      );
    }

    const newCard: StudentReportCard = {
      id: `rapor-${Date.now()}`,
      branchId: child.branchId,
      childId: child.id,
      period: newPeriod.trim() || 'Semester Ganjil 2026/2027',
      status: 'draft',
      teacherName: actorName,
      summaryHighlight:
        childNotes[0]?.teacherInterpretation ||
        `${child.nickname} berkembang aktif sepanjang semester melalui kerja mandiri Montessori dan interaksi hangat bersama teman kelas ${child.program}.`,
      milestonesAchieved: extractedMilestones.slice(0, 4),
      aspectNarratives: SIX_ASPECTS.map((asp) => {
        const scrAsp = childScr?.aspects.find((a) => a.name === asp);
        const noteAsp = childNotes.find((n) => n.paudAspect === asp);
        return {
          aspect: asp,
          level: scrAsp?.status || 'Berkembang Sesuai Harapan',
          narrative:
            noteAsp?.observedBehavior ||
            scrAsp?.note ||
            `${child.nickname} berpartisipasi aktif pada aktivitas ${asp} sesuai tahap usia.`,
        };
      }),
    };

    onSaveReportCard(
      newCard,
      `Draft Rapor ${child.fullName} disusun otomatis dari Daily Reports, Anekdotal, dan Skrining.`
    );
    setSelectedCardId(newCard.id);
    setCreateOpen(false);
  };

  const handleSubmitForApproval = () => {
    if (!activeCard) return;
    onSaveReportCard(
      { ...activeCard, status: 'menunggu_persetujuan' },
      `Rapor ${activeChild?.fullName || ''} diajukan untuk persetujuan Kepala Sekolah.`
    );
  };

  const handleApproveAndPublish = () => {
    if (!activeCard) return;
    onSaveReportCard(
      {
        ...activeCard,
        status: 'terbit',
        principalNote:
          principalNoteInput.trim() ||
          activeCard.principalNote ||
          'Disetujui Kepala Sekolah untuk diterbitkan ke Balita Connect.',
        approvedBy: actorName,
        publishedAt: '2026-11-27',
      },
      `Rapor ${activeChild?.fullName || ''} resmi disetujui dan diterbitkan ke Balita Connect.`
    );
    setPrincipalNoteInput('');
  };

  const handleUpdateNarrative = (idx: number, nextNarrative: string) => {
    if (!activeCard) return;
    const nextAspects = activeCard.aspectNarratives.map((a, i) =>
      i === idx ? { ...a, narrative: nextNarrative } : a
    );
    onSaveReportCard(
      { ...activeCard, aspectNarratives: nextAspects },
      'Narasi aspek rapor diperbarui.'
    );
  };

  const handleDownloadApprovedPdf = async () => {
    if (!activeCard || !activeChild || activeCard.status !== 'terbit') return;
    setPdfError('');
    setDownloadingPdf(true);
    try {
      const { downloadReportCardPdf } = await import('@/lib/pdf-export');
      const stampConfig = resolveBranchStampConfig(
        activeBranch,
        branchStampConfigs
      );
      await downloadReportCardPdf({
        organizationName,
        branch: activeBranch,
        reportCard: activeCard,
        child: activeChild,
        stampConfig,
        demoMode,
      });
    } catch (err) {
      setPdfError(
        err instanceof Error
          ? err.message
          : 'Gagal membuat berkas PDF rapor resmi.'
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
            Evaluasi Berkala & Persetujuan Kepala Sekolah
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
            Penyusunan Rapor Anak Berbasis Bukti Kelas
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Rapor dirangkai dari aktivitas Daily Reports, catatan Anekdotal, Skrining 6 aspek PAUD, dan milestone sebelum disetujui Kepala Sekolah.
          </p>
        </div>

        {canCompose && (
          <button
            type="button"
            onClick={() => {
              if (!newChildId && branchChildren[0]) setNewChildId(branchChildren[0].id);
              setCreateOpen(true);
            }}
            className="btn-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white hover:bg-[#102C7A]"
          >
            <Plus className="h-4 w-4" />
            Susun Draft Rapor
          </button>
        )}
      </section>

      {branchCards.length === 0 ? (
        <EmptyState
          icon={Award}
          title="Belum ada rapor di cabang aktif"
          description="Susun draft rapor dari data Daily Reports, Anekdotal, dan Skrining yang sudah tercatat."
          action={
            canCompose ? (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="btn-press inline-flex min-h-[44px] items-center rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white"
              >
                Susun Draft Rapor Pertama
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Report Card Queue */}
          <div className="space-y-2.5 rounded-2xl border border-[#E6EAF2] bg-white p-4 lg:col-span-4">
            <p className="text-xs font-semibold text-[#5A6B8A]">
              Daftar Rapor ({branchCards.length})
            </p>
            {branchCards.map((card) => {
              const child = childrenList.find((c) => c.id === card.childId);
              const meta = getRaporStatusMeta(card.status);
              const selected = activeCard?.id === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setSelectedCardId(card.id)}
                  className={cn(
                    'flex w-full flex-col gap-2 rounded-xl border p-3.5 text-left transition-colors',
                    selected
                      ? 'border-[#173FAD] bg-[#EEF4FF]'
                      : 'border-[#E6EAF2] bg-white hover:bg-[#FFF9F0]'
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <ChildAvatar
                      name={child?.fullName || 'Siswa'}
                      gender={child?.gender || 'P'}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#16233F]">
                        {child?.fullName || 'Siswa'}
                      </p>
                      <p className="text-xs text-[#5A6B8A]">
                        {child?.program} · {card.period}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <StatusChip label={meta.label} tone={meta.tone} />
                    <span className="text-[11px] text-[#5A6B8A]">
                      {card.milestonesAchieved.length} milestone
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Active Report Card Workspace */}
          {activeCard && activeChild && (
            <div className="space-y-5 rounded-2xl border border-[#E6EAF2] bg-white p-5 lg:col-span-8">
              <div className="flex flex-col gap-3 border-b border-[#E6EAF2] pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-[#16233F]">
                      {activeChild.fullName}
                    </h3>
                    <StatusChip
                      label={getRaporStatusMeta(activeCard.status).label}
                      tone={getRaporStatusMeta(activeCard.status).tone}
                    />
                  </div>
                  <p className="mt-1 text-xs text-[#5A6B8A]">
                    {activeChild.program} · {activeBranch?.shortName} · {activeCard.period} · Penyusun: {activeCard.teacherName}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPrintPreviewOpen(true)}
                    className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E6EAF2] bg-white px-3.5 text-xs font-semibold text-[#16233F] hover:bg-[#FFF9F0]"
                  >
                    <Eye className="h-4 w-4 text-[#173FAD]" />
                    Pratinjau
                  </button>

                  {activeCard.status === 'terbit' ? (
                    <button
                      type="button"
                      disabled={downloadingPdf}
                      onClick={() => void handleDownloadApprovedPdf()}
                      className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#008F83] px-4 text-xs font-semibold text-white hover:bg-[#006F66] disabled:opacity-60"
                    >
                      {downloadingPdf ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <FileDown className="h-4 w-4" />
                      )}
                      {downloadingPdf ? 'Membuat PDF...' : 'Unduh Rapor PDF'}
                    </button>
                  ) : (
                    <span className="text-[11px] font-medium text-[#5A6B8A]">
                      Unduh PDF aktif setelah disetujui Kepsek
                    </span>
                  )}

                  {canCompose && activeCard.status === 'draft' && (
                    <button
                      type="button"
                      onClick={handleSubmitForApproval}
                      className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-4 text-xs font-semibold text-white hover:bg-[#102C7A]"
                    >
                      <Send className="h-4 w-4" />
                      Ajukan ke Kepala Sekolah
                    </button>
                  )}
                </div>
              </div>

              {pdfError && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#F6C5C0] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]"
                >
                  {pdfError}
                </div>
              )}

              {/* Linked Sources Strip */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-[#FFF9F0] p-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#173FAD]">
                    <ClipboardList className="h-4 w-4" />
                    Sumber Daily Reports
                  </div>
                  <p className="mt-1 font-display text-lg font-bold text-[#16233F]">
                    {linkedDailyReports.length} laporan
                  </p>
                  <p className="text-[11px] text-[#5A6B8A]">
                    {linkedDailyReports.reduce((s, r) => s + r.activities.length, 0)} aktivitas apparatus tercatat
                  </p>
                </div>

                <div className="rounded-xl bg-[#FFF9F0] p-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#008F83]">
                    <FileCheck2 className="h-4 w-4" />
                    Catatan Anekdotal
                  </div>
                  <p className="mt-1 font-display text-lg font-bold text-[#16233F]">
                    {linkedAnecdotals.length} observasi
                  </p>
                  <p className="text-[11px] text-[#5A6B8A]">
                    Bukti perilaku autentik kelas
                  </p>
                </div>

                <div className="rounded-xl bg-[#FFF9F0] p-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#16233F]">
                    <Award className="h-4 w-4 text-[#173FAD]" />
                    Skrining 6 Aspek
                  </div>
                  <p className="mt-1 font-display text-lg font-bold text-[#16233F]">
                    {linkedScreening ? 'Tersedia' : 'Belum Diisi'}
                  </p>
                  <p className="text-[11px] text-[#5A6B8A]">
                    {linkedScreening ? linkedScreening.period : 'Lengkapi di modul Skrining'}
                  </p>
                </div>
              </div>

              {/* Summary & Milestones */}
              <div className="rounded-xl border border-[#BCE9D7] bg-[#F4FBF8] p-4">
                <p className="text-xs font-semibold text-[#00695F]">
                  Sorotan Perkembangan Utama
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#16233F]">
                  {activeCard.summaryHighlight}
                </p>
                <div className="mt-3">
                  <p className="text-xs font-semibold text-[#00695F]">
                    Milestone Tercapai
                  </p>
                  <ul className="mt-1.5 space-y-1">
                    {activeCard.milestonesAchieved.map((m, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-xs text-[#16233F]"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008F83]" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* 6 Aspect Narratives */}
              <div className="space-y-3">
                <h4 className="font-display text-sm font-bold text-[#16233F]">
                  Narasi 6 Aspek Perkembangan PAUD
                </h4>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {activeCard.aspectNarratives.map((item, idx) => (
                    <div
                      key={item.aspect}
                      className="rounded-xl border border-[#E6EAF2] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#16233F]">
                          {item.aspect}
                        </span>
                        <StatusChip
                          label={item.level}
                          tone={
                            item.level === 'Berkembang Sangat Baik'
                              ? 'teal'
                              : item.level === 'Perlu Pendampingan'
                              ? 'amber'
                              : 'blue'
                          }
                        />
                      </div>
                      {canCompose && activeCard.status !== 'terbit' ? (
                        <textarea
                          rows={3}
                          aria-label={`Narasi ${item.aspect}`}
                          defaultValue={item.narrative}
                          onBlur={(e) => {
                            if (e.target.value.trim() !== item.narrative) {
                              handleUpdateNarrative(idx, e.target.value.trim());
                            }
                          }}
                          className="mt-2 w-full rounded-lg border border-[#E6EAF2] bg-[#FFF9F0]/50 p-2 text-xs leading-relaxed text-[#16233F] focus:border-[#173FAD] focus:bg-white focus:outline-none"
                        />
                      ) : (
                        <p className="mt-2 text-xs leading-relaxed text-[#5A6B8A]">
                          {item.narrative}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Principal Approval Gate */}
              {activeCard.status === 'menunggu_persetujuan' && canApprove && (
                <div className="rounded-2xl border border-[#173FAD]/30 bg-[#EEF4FF] p-4">
                  <p className="font-display text-sm font-bold text-[#173FAD]">
                    Gerbang Persetujuan Kepala Sekolah
                  </p>
                  <p className="mt-1 text-xs text-[#16233F]">
                    Pastikan seluruh narasi 6 aspek selaras dengan bukti observasi sebelum rapor diterbitkan ke Balita Connect.
                  </p>
                  <label
                    htmlFor="rapor-principal-note"
                    className="mt-3 block text-xs font-semibold text-[#16233F]"
                  >
                    Catatan Pengesahan Kepala Sekolah
                  </label>
                  <textarea
                    id="rapor-principal-note"
                    rows={2}
                    value={principalNoteInput}
                    onChange={(e) => setPrincipalNoteInput(e.target.value)}
                    placeholder="Contoh: Narasi sudah objektif dan siap dibagikan saat sesi konsultasi rapor."
                    className="mt-1.5 w-full rounded-xl border border-[#E6EAF2] bg-white p-2.5 text-xs text-[#16233F]"
                  />
                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={handleApproveAndPublish}
                      className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#008F83] px-5 text-xs font-semibold text-white hover:bg-[#006F66]"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Setujui & Terbitkan ke Balita Connect
                    </button>
                  </div>
                </div>
              )}

              {activeCard.status === 'terbit' && (
                <div className="rounded-xl border border-[#BCE9D7] bg-[#E8F8F4] p-4 text-xs text-[#16233F]">
                  <p className="font-semibold text-[#00695F]">
                    Disetujui oleh {activeCard.approvedBy} · Terbit {formatShortDate(activeCard.publishedAt || '2026-11-26')}
                  </p>
                  {activeCard.principalNote && (
                    <p className="mt-1 text-[#16233F]">{activeCard.principalNote}</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Create Draft Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Susun Draft Rapor Otomatis"
        subtitle="Sistem akan menarik sorotan Daily Reports, Anekdotal, dan Skrining anak sebagai titik awal penyusunan guru."
      >
        <form onSubmit={handleComposeNewDraft} className="space-y-4">
          <div>
            <label htmlFor="rapor-new-child" className="block text-xs font-semibold text-[#16233F]">
              Pilih Anak
            </label>
            <select
              id="rapor-new-child"
              value={newChildId || branchChildren[0]?.id || ''}
              onChange={(e) => setNewChildId(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F]"
            >
              {branchChildren.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} ({c.program})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rapor-new-period" className="block text-xs font-semibold text-[#16233F]">
              Periode Rapor
            </label>
            <input
              id="rapor-new-period"
              type="text"
              value={newPeriod}
              onChange={(e) => setNewPeriod(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl border border-[#E6EAF2] px-4 text-sm font-semibold text-[#16233F]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl bg-[#173FAD] px-5 text-sm font-semibold text-white"
            >
              Buat Draft Rapor
            </button>
          </div>
        </form>
      </Modal>

      {/* Print Preview Modal */}
      <Modal
        open={printPreviewOpen && Boolean(activeCard && activeChild)}
        onClose={() => setPrintPreviewOpen(false)}
        title="Pratinjau Dokumen Rapor Berkala"
        subtitle={activeCard ? `${activeChild?.fullName} · ${activeCard.period}` : undefined}
        size="lg"
      >
        {activeCard && activeChild && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#E6EAF2] bg-white p-6">
              <div className="border-b-2 border-[#173FAD] pb-3">
                <p className="font-display text-lg font-bold text-[#173FAD]">
                  BALITA CENTER · {activeBranch?.name || 'Cabang'}
                </p>
                <p className="text-xs text-[#5A6B8A]">
                  Laporan Perkembangan Anak · {activeCard.period}
                </p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                <p>
                  <span className="text-[#5A6B8A]">Nama Anak: </span>
                  <span className="font-semibold text-[#16233F]">{activeChild.fullName}</span>
                </p>
                <p>
                  <span className="text-[#5A6B8A]">Program: </span>
                  <span className="font-semibold text-[#16233F]">{activeChild.program}</span>
                </p>
                <p>
                  <span className="text-[#5A6B8A]">Wali Murid: </span>
                  <span className="font-semibold text-[#16233F]">{activeChild.guardian.name}</span>
                </p>
                <p>
                  <span className="text-[#5A6B8A]">Fasilitator: </span>
                  <span className="font-semibold text-[#16233F]">{activeCard.teacherName}</span>
                </p>
              </div>

              <div className="mt-4 space-y-2.5">
                {activeCard.aspectNarratives.map((a) => (
                  <div key={a.aspect} className="rounded-lg border border-[#E6EAF2] p-3 text-xs">
                    <p className="font-bold text-[#16233F]">
                      {a.aspect} ({a.level})
                    </p>
                    <p className="mt-1 text-[#5A6B8A]">{a.narrative}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#E6EAF2] pt-4 text-xs text-[#5A6B8A]">
                <div>
                  <p>Disusun oleh,</p>
                  <p className="mt-6 font-semibold text-[#16233F]">{activeCard.teacherName}</p>
                </div>
                <div className="text-right">
                  <p>Disetujui Kepala Sekolah,</p>
                  <p className="mt-6 font-semibold text-[#16233F]">
                    {activeCard.approvedBy || activeBranch?.principalName || 'Menunggu Pengesahan'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {activeCard.status !== 'terbit' ? (
                <p className="text-xs text-[#92400E]">
                  Rapor berstatus draf atau menunggu persetujuan. Ekspor PDF resmi hanya tersedia setelah disetujui Kepala Sekolah.
                </p>
              ) : (
                <p className="text-xs text-[#0E4D45]">
                  PDF satu halaman menyertakan kop cabang, nomor dokumen, tanggal pengesahan, dan stempel digital bila diatur.
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPrintPreviewOpen(false)}
                  className="btn-press inline-flex min-h-[44px] items-center rounded-xl border border-[#E6EAF2] px-4 text-sm font-semibold text-[#16233F]"
                >
                  Tutup
                </button>
                {activeCard.status === 'terbit' && (
                  <button
                    type="button"
                    disabled={downloadingPdf}
                    onClick={() => void handleDownloadApprovedPdf()}
                    className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-5 text-sm font-semibold text-white hover:bg-[#102C7A] disabled:opacity-60"
                  >
                    {downloadingPdf ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <FileDown className="h-4 w-4" />
                    )}
                    {downloadingPdf ? 'Membuat PDF...' : 'Unduh Rapor PDF'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
