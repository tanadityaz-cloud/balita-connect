'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileSignature,
  Plus,
  Printer,
} from 'lucide-react';
import { EmptyState, Modal, StatusChip } from '@/components/ui-primitives';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import { formatShortDate } from '@/lib/utils';
import type {
  Branch,
  Child,
  DemoRole,
  LetterTemplateType,
  SchoolLetter,
} from '@/lib/types';

interface SuratViewProps {
  demoRole: DemoRole;
  activeBranchId: string;
  branches: Branch[];
  childrenList: Child[];
  letters: SchoolLetter[];
  onSaveLetter: (letter: SchoolLetter, message: string) => void;
}

const TEMPLATES: {
  type: LetterTemplateType;
  description: string;
  build: (child: Child | undefined, branch: Branch) => {
    subject: string;
    recipient: string;
    body: string;
  };
}[] = [
  {
    type: 'Surat Keterangan Aktif',
    description: 'Menerangkan status siswa aktif terdaftar di kelas Montessori.',
    build: (child, branch) => ({
      subject: `Surat Keterangan Siswa Aktif · ${child?.fullName || 'Siswa'}`,
      recipient: child
        ? `${child.guardian.name} (Wali ${child.fullName})`
        : `Orang Tua / Wali Murid ${branch.shortName}`,
      body: `Yang bertanda tangan di bawah ini, Kepala Sekolah ${branch.name} (${branch.address}), menerangkan bahwa ananda ${child?.fullName || '[Nama Anak]'} benar tercatat sebagai siswa aktif pada program ${child?.program || 'Playgroup'} tahun ajaran ${branch.activeYear}. Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.`,
    }),
  },
  {
    type: 'Undangan Konsultasi Rapor',
    description: 'Undangan resmi sesi konsultasi perkembangan dan rapor berkala.',
    build: (child, branch) => ({
      subject: 'Undangan Sesi Konsultasi Rapor Semester Ganjil 2026/2027',
      recipient: child
        ? `${child.guardian.name} (Wali ${child.fullName})`
        : `Seluruh Wali Murid ${branch.shortName}`,
      body: `Dengan hormat, kami mengundang Ayah/Bunda wali dari ${child?.fullName || 'ananda'} (${child?.program || 'Playgroup'}) untuk hadir pada sesi konsultasi perkembangan dan penyerahan rapor Semester Ganjil 2026/2027 di Ruang Konsultasi ${branch.name}. Mohon konfirmasi kehadiran melalui pesan Balita Connect.`,
    }),
  },
  {
    type: 'Pemberitahuan Kegiatan Cabang',
    description: 'Edaran resmi kegiatan kelas, kunjungan luar ruang, atau jadwal libur.',
    build: (_child, branch) => ({
      subject: `Pemberitahuan Kegiatan Cabang · ${branch.shortName}`,
      recipient: `Seluruh Orang Tua / Wali Murid ${branch.name}`,
      body: `Dengan hormat, kami menginformasikan jadwal kegiatan tematik ${branch.name} untuk mendukung siklus belajar Montessori bulan ini. Mohon menyiapkan pakaian nyaman, topi, dan botol minum anak dengan label nama. Terima kasih atas kerja sama Ayah/Bunda.`,
    }),
  },
  {
    type: 'Konfirmasi Protokol Alergi',
    description: 'Surat resmi konfirmasi pencatatan alergi ke dapur dan guru kelas.',
    build: (child, branch) => ({
      subject: `Konfirmasi Protokol Keamanan Alergi · ${child?.fullName || 'Siswa'}`,
      recipient: child
        ? `${child.guardian.name} (Wali ${child.fullName})`
        : `Wali Murid ${branch.shortName}`,
      body: `Bersama surat ini kami mengonfirmasi bahwa catatan alergi ananda ${child?.fullName || '[Nama Anak]'} (${child?.health.allergies.length ? child.health.allergies.join(', ') : 'sesuai profil kesehatan'}) telah didaftarkan pada papan dapur ${branch.shortName}, disosialisasikan kepada seluruh fasilitator kelas ${child?.program || ''}, dan menjadi acuan penyajian camilan harian.`,
    }),
  },
];

export function SuratView({
  demoRole,
  activeBranchId,
  branches,
  childrenList,
  letters,
  onSaveLetter,
}: SuratViewProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [previewLetter, setPreviewLetter] = useState<SchoolLetter | null>(null);

  const defaultBranchId =
    activeBranchId === 'all' ? branches[0]?.id || 'cabang-malang' : activeBranchId;

  const [templateType, setTemplateType] = useState<LetterTemplateType>(
    'Surat Keterangan Aktif'
  );
  const [branchId, setBranchId] = useState(defaultBranchId);
  const [childId, setChildId] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [formError, setFormError] = useState('');

  const canCreate = hasPermission(demoRole, PERMISSIONS.COMMS_MANAGE);

  const branchLetters = useMemo(
    () =>
      letters.filter(
        (l) => activeBranchId === 'all' || l.branchId === activeBranchId
      ),
    [letters, activeBranchId]
  );

  const branchChildren = useMemo(
    () => childrenList.filter((c) => c.branchId === branchId),
    [childrenList, branchId]
  );

  const applyTemplate = (
    nextType: LetterTemplateType,
    nextBranchId: string,
    nextChildId: string
  ) => {
    const tpl = TEMPLATES.find((t) => t.type === nextType) || TEMPLATES[0];
    const br = branches.find((b) => b.id === nextBranchId) || branches[0];
    const ch = childrenList.find((c) => c.id === nextChildId);
    const built = tpl.build(ch, br);
    setTemplateType(nextType);
    setRecipientName(built.recipient);
    setSubject(built.subject);
    setBody(built.body);
  };

  const handleOpenCreate = (presetType?: LetterTemplateType) => {
    const bId =
      activeBranchId === 'all' ? branches[0]?.id || 'cabang-malang' : activeBranchId;
    const firstChild = childrenList.find((c) => c.branchId === bId);
    const chosenType = presetType || 'Surat Keterangan Aktif';
    setBranchId(bId);
    setChildId(firstChild?.id || '');
    applyTemplate(chosenType, bId, firstChild?.id || '');
    setFormError('');
    setCreateOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientName.trim() || !subject.trim() || !body.trim()) {
      setFormError('Penerima, perihal, dan isi surat wajib diisi.');
      return;
    }
    const br = branches.find((b) => b.id === branchId) || branches[0];
    const code = br.city.slice(0, 3).toUpperCase();
    const num = String(letters.length + 44).padStart(3, '0');
    const created: SchoolLetter = {
      id: `srt-${Date.now()}`,
      branchId,
      letterNumber: `${num}/BC-${code}/XI/2026`,
      templateType,
      childId: childId || undefined,
      recipientName: recipientName.trim(),
      date: '2026-11-27',
      subject: subject.trim(),
      body: body.trim(),
      signedBy: br.principalName,
      status: 'Terbit',
    };
    onSaveLetter(created, `Surat resmi ${created.letterNumber} berhasil diterbitkan.`);
    setCreateOpen(false);
  };

  const handlePublishDraft = (letter: SchoolLetter) => {
    onSaveLetter(
      { ...letter, status: 'Terbit' },
      `Surat ${letter.letterNumber} resmi berstatus Terbit.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
            Korespondensi Resmi Cabang
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
            Surat Resmi Sekolah dari Templat Terstandar
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Buat surat keterangan aktif, undangan rapor, pemberitahuan kegiatan, atau konfirmasi alergi lengkap dengan nomor surat dan pratinjau cetak.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => handleOpenCreate()}
            className="btn-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white hover:bg-[#102C7A]"
          >
            <Plus className="h-4 w-4" />
            Buat Surat Resmi
          </button>
        )}
      </section>

      {/* Quick Template Cards */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TEMPLATES.map((tpl) => (
          <button
            key={tpl.type}
            type="button"
            disabled={!canCreate}
            onClick={() => handleOpenCreate(tpl.type)}
            className="btn-press flex flex-col justify-between rounded-2xl border border-[#E6EAF2] bg-white p-4 text-left transition-colors hover:border-[#173FAD] hover:bg-[#F4F8FD] disabled:opacity-60"
          >
            <div>
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#173FAD]">
                <FileSignature className="h-4 w-4" />
              </span>
              <p className="mt-3 font-display text-sm font-bold text-[#16233F]">
                {tpl.type}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#5A6B8A]">
                {tpl.description}
              </p>
            </div>
            <p className="mt-3 text-xs font-semibold text-[#173FAD]">
              Gunakan templat ini
            </p>
          </button>
        ))}
      </section>

      {/* Letters Archive */}
      {branchLetters.length === 0 ? (
        <EmptyState
          icon={FileSignature}
          title="Belum ada arsip surat di cabang ini"
          description="Pilih salah satu templat surat resmi di atas untuk menerbitkan surat pertama."
        />
      ) : (
        <div className="space-y-3">
          {branchLetters.map((letter) => {
            const branch = branches.find((b) => b.id === letter.branchId);
            return (
              <article
                key={letter.id}
                className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#173FAD]">
                      {letter.letterNumber}
                    </span>
                    <StatusChip label={letter.templateType} tone="blue" />
                    <StatusChip
                      label={letter.status}
                      tone={letter.status === 'Terbit' ? 'teal' : 'amber'}
                    />
                  </div>
                  <h3 className="mt-2 font-display text-base font-bold text-[#16233F]">
                    {letter.subject}
                  </h3>
                  <p className="mt-1 text-xs text-[#5A6B8A]">
                    Kepada: {letter.recipientName} · {branch?.shortName} · {formatShortDate(letter.date)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {canCreate && letter.status === 'Draft' && (
                    <button
                      type="button"
                      onClick={() => handlePublishDraft(letter)}
                      className="btn-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#008F83] px-3.5 text-xs font-semibold text-white"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Terbitkan
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPreviewLetter(letter)}
                    className="btn-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E6EAF2] bg-white px-3.5 text-xs font-semibold text-[#173FAD] hover:bg-[#F4F8FD]"
                  >
                    <Printer className="h-4 w-4" />
                    Pratinjau & Cetak
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Letter Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Buat Surat Resmi Sekolah"
        subtitle="Isi surat otomatis terisi dari templat cabang dan data anak, lalu dapat Anda sesuaikan."
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-[#F2C6C4] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="srt-tpl" className="block text-xs font-semibold text-[#16233F]">
                Templat Surat
              </label>
              <select
                id="srt-tpl"
                value={templateType}
                onChange={(e) =>
                  applyTemplate(
                    e.target.value as LetterTemplateType,
                    branchId,
                    childId
                  )
                }
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-xs font-semibold text-[#16233F]"
              >
                {TEMPLATES.map((t) => (
                  <option key={t.type} value={t.type}>
                    {t.type}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="srt-branch" className="block text-xs font-semibold text-[#16233F]">
                Cabang
              </label>
              <select
                id="srt-branch"
                value={branchId}
                onChange={(e) => {
                  const nextB = e.target.value;
                  const nextC =
                    childrenList.find((c) => c.branchId === nextB)?.id || '';
                  setBranchId(nextB);
                  setChildId(nextC);
                  applyTemplate(templateType, nextB, nextC);
                }}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-xs font-semibold text-[#16233F]"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="srt-child" className="block text-xs font-semibold text-[#16233F]">
                Siswa Terkait (Opsional)
              </label>
              <select
                id="srt-child"
                value={childId}
                onChange={(e) => {
                  setChildId(e.target.value);
                  applyTemplate(templateType, branchId, e.target.value);
                }}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-xs font-semibold text-[#16233F]"
              >
                <option value="">Umum (Seluruh Wali)</option>
                {branchChildren.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="srt-recipient" className="block text-xs font-semibold text-[#16233F]">
              Kepada (Penerima)
            </label>
            <input
              id="srt-recipient"
              type="text"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
            />
          </div>

          <div>
            <label htmlFor="srt-subject" className="block text-xs font-semibold text-[#16233F]">
              Perihal
            </label>
            <input
              id="srt-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
            />
          </div>

          <div>
            <label htmlFor="srt-body" className="block text-xs font-semibold text-[#16233F]">
              Isi Surat Resmi
            </label>
            <textarea
              id="srt-body"
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E6EAF2] p-3 text-sm leading-relaxed text-[#16233F]"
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
              Terbitkan Surat
            </button>
          </div>
        </form>
      </Modal>

      {/* Print Preview Modal */}
      <Modal
        open={Boolean(previewLetter)}
        onClose={() => setPreviewLetter(null)}
        title="Pratinjau Surat Resmi Sekolah"
        subtitle={previewLetter?.letterNumber}
        size="lg"
      >
        {previewLetter && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#E6EAF2] bg-white p-6">
              {(() => {
                const br =
                  branches.find((b) => b.id === previewLetter.branchId) ||
                  branches[0];
                return (
                  <>
                    <div className="border-b-2 border-[#173FAD] pb-4">
                      <p className="font-display text-lg font-bold text-[#173FAD]">
                        {br?.name || 'Balita Center'}
                      </p>
                      <p className="text-xs text-[#5A6B8A]">
                        {br?.address || '-'} · Telp {br?.phone || '-'}
                      </p>
                    </div>
                    <div className="mt-4 flex flex-wrap justify-between gap-2 text-xs text-[#5A6B8A]">
                      <div>
                        <p>
                          Nomor:{' '}
                          <span className="font-mono font-semibold text-[#16233F]">
                            {previewLetter.letterNumber}
                          </span>
                        </p>
                        <p>
                          Perihal:{' '}
                          <span className="font-semibold text-[#16233F]">
                            {previewLetter.subject}
                          </span>
                        </p>
                      </div>
                      <p>
                        {br?.city || 'Indonesia'}, {formatShortDate(previewLetter.date)}
                      </p>
                    </div>

                    <p className="mt-5 text-xs font-semibold text-[#16233F]">
                      Kepada Yth. {previewLetter.recipientName}
                    </p>

                    <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#16233F]">
                      {previewLetter.body}
                    </p>

                    <div className="mt-8 text-right text-xs text-[#5A6B8A]">
                      <p>Hormat kami,</p>
                      <p>Kepala Sekolah {br.shortName}</p>
                      <p className="mt-10 font-semibold text-[#16233F]">
                        {previewLetter.signedBy}
                      </p>
                    </div>
                  </>
                );
              })()}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-5 text-sm font-semibold text-white"
              >
                <Printer className="h-4 w-4" />
                Cetak Surat
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
