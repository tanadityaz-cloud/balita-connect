'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSignature,
  Loader2,
  PenLine,
  Plus,
  Printer,
  RefreshCw,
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

type LetterTone = 'formal_dinas' | 'formal_hangat' | 'ringkas_tegas';

const TONE_OPTIONS: { id: LetterTone; label: string; hint: string }[] = [
  {
    id: 'formal_hangat',
    label: 'Formal Hangat (Wali Murid)',
    hint: 'Baku, sopan, dan ramah khas Montessori',
  },
  {
    id: 'formal_dinas',
    label: 'Formal Standar Dinas',
    hint: 'Baku resmi sesuai tata naskah pendidikan',
  },
  {
    id: 'ringkas_tegas',
    label: 'Ringkas & Lugas',
    hint: 'Padat dan langsung pada poin tindakan',
  },
];

const ROMAN_MONTHS = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
];

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildFallbackBranch(branch?: Branch): Branch {
  if (branch) return branch;
  return {
    id: 'cabang-utama',
    name: 'Balita Center',
    shortName: 'Balita Center',
    city: 'Indonesia',
    address: 'Alamat cabang belum diatur di menu Cabang',
    phone: '-',
    principalName: 'Kepala Sekolah',
    activeYear: '2026/2027',
  };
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
      body: `Dengan hormat,\n\nYang bertanda tangan di bawah ini, Kepala Sekolah ${branch.name} (${branch.address}), menerangkan bahwa ananda ${child?.fullName || '[Nama Anak]'} benar tercatat sebagai siswa aktif pada program ${child?.program || 'Playgroup'} tahun ajaran ${branch.activeYear}.\n\nDemikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.`,
    }),
  },
  {
    type: 'Undangan Konsultasi Rapor',
    description: 'Undangan resmi sesi konsultasi perkembangan dan rapor berkala.',
    build: (child, branch) => ({
      subject: `Undangan Sesi Konsultasi Rapor Tahun Ajaran ${branch.activeYear}`,
      recipient: child
        ? `${child.guardian.name} (Wali ${child.fullName})`
        : `Seluruh Wali Murid ${branch.shortName}`,
      body: `Dengan hormat,\n\nKami mengundang Ayah/Bunda wali dari ${child?.fullName || 'ananda'} (${child?.program || 'Playgroup'}) untuk hadir pada sesi konsultasi perkembangan dan penyerahan rapor di Ruang Konsultasi ${branch.name}.\n\nMohon melakukan konfirmasi kehadiran melalui pesan Balita Connect agar kami dapat menyiapkan jadwal pertemuan dengan optimal. Atas perhatian dan kerja sama Ayah/Bunda, kami mengucapkan terima kasih.`,
    }),
  },
  {
    type: 'Pemberitahuan Kegiatan Cabang',
    description: 'Edaran resmi kegiatan kelas, kunjungan luar ruang, atau jadwal libur.',
    build: (_child, branch) => ({
      subject: `Pemberitahuan Kegiatan Cabang · ${branch.shortName}`,
      recipient: `Seluruh Orang Tua / Wali Murid ${branch.name}`,
      body: `Dengan hormat,\n\nKami menginformasikan jadwal kegiatan tematik ${branch.name} untuk mendukung siklus belajar Montessori bulan ini. Mohon menyiapkan pakaian nyaman, topi, dan botol minum anak dengan label nama.\n\nDemikian pemberitahuan ini kami sampaikan. Terima kasih atas dukungan dan kerja sama Ayah/Bunda.`,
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
      body: `Dengan hormat,\n\nBersama surat ini kami mengonfirmasi bahwa catatan alergi ananda ${child?.fullName || '[Nama Anak]'} (${child?.health.allergies.length ? child.health.allergies.join(', ') : 'sesuai profil kesehatan'}) telah didaftarkan pada papan dapur ${branch.shortName}, disosialisasikan kepada seluruh fasilitator kelas ${child?.program || ''}, dan menjadi acuan penyajian camilan harian.\n\nApabila terdapat pembaruan informasi medis atau alergi, mohon segera menghubungi pihak sekolah.`,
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
    activeBranchId === 'all' ? branches[0]?.id || 'cabang-utama' : activeBranchId;

  const [templateType, setTemplateType] = useState<LetterTemplateType>(
    'Surat Keterangan Aktif'
  );
  const [branchId, setBranchId] = useState(defaultBranchId);
  const [childId, setChildId] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [formError, setFormError] = useState('');

  // AI letter composer state
  const [aiTone, setAiTone] = useState<LetterTone>('formal_hangat');
  const [aiNotes, setAiNotes] = useState('');
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiMeta, setAiMeta] = useState<{
    modelUsed: string;
    attachment: string;
  } | null>(null);

  const canCreate = hasPermission(demoRole, PERMISSIONS.COMMS_MANAGE);

  const branchLetters = useMemo(
    () =>
      letters.filter(
        (l) => activeBranchId === 'all' || l.branchId === activeBranchId
      ),
    [letters, activeBranchId]
  );

  const branchChildren = useMemo(
    () =>
      childrenList.filter(
        (c) => !branchId || branchId === 'cabang-utama' || c.branchId === branchId
      ),
    [childrenList, branchId]
  );

  const applyTemplate = (
    nextType: LetterTemplateType,
    nextBranchId: string,
    nextChildId: string
  ) => {
    const tpl = TEMPLATES.find((t) => t.type === nextType) || TEMPLATES[0];
    const br = buildFallbackBranch(
      branches.find((b) => b.id === nextBranchId) || branches[0]
    );
    const ch = childrenList.find((c) => c.id === nextChildId);
    const built = tpl.build(ch, br);
    setTemplateType(nextType);
    setRecipientName(built.recipient);
    setSubject(built.subject);
    setBody(built.body);
    setAiMeta(null);
    setAiError('');
  };

  const handleOpenCreate = (presetType?: LetterTemplateType) => {
    const bId =
      activeBranchId === 'all' ? branches[0]?.id || 'cabang-utama' : activeBranchId;
    const firstChild = childrenList.find((c) => c.branchId === bId);
    const chosenType = presetType || 'Surat Keterangan Aktif';
    setBranchId(bId);
    setChildId(firstChild?.id || '');
    setAiNotes('');
    setAiError('');
    setAiMeta(null);
    applyTemplate(chosenType, bId, firstChild?.id || '');
    setFormError('');
    setCreateOpen(true);
  };

  const handleGenerateWithAi = async () => {
    setAiError('');
    setFormError('');
    setGeneratingAi(true);
    try {
      const br = buildFallbackBranch(
        branches.find((b) => b.id === branchId) || branches[0]
      );
      const ch = childrenList.find((c) => c.id === childId);

      const res = await fetch('/api/letters/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateType,
          tone: aiTone,
          customNotes: aiNotes,
          currentRecipient: recipientName,
          currentSubject: subject,
          branch: {
            name: br.name,
            shortName: br.shortName,
            city: br.city,
            address: br.address,
            phone: br.phone,
            principalName: br.principalName,
            activeYear: br.activeYear,
          },
          child: ch
            ? {
                fullName: ch.fullName,
                nickname: ch.nickname,
                program: ch.program,
                birthDate: ch.birthDate,
                enrolledDate: ch.enrolledDate,
                guardianName: ch.guardian.name,
                guardianRelation: ch.guardian.relation,
                allergies: ch.health.allergies,
              }
            : null,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data?.ok || !data?.letter) {
        throw new Error(
          data?.error || 'Gagal menyusun draf surat resmi dengan AI.'
        );
      }

      setSubject(data.letter.subject || subject);
      setRecipientName(data.letter.recipientName || recipientName);
      setBody(data.letter.body || body);
      setAiMeta({
        modelUsed: data.modelUsed || 'gemini-4-hydrogen',
        attachment: data.letter.attachment || '-',
      });
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Gagal menghubungi layanan penyusun surat AI. Silakan coba lagi.'
      );
    } finally {
      setGeneratingAi(false);
    }
  };

  const saveLetterWithStatus = (status: 'Draft' | 'Terbit') => {
    if (!recipientName.trim() || !subject.trim() || !body.trim()) {
      setFormError('Penerima, perihal, dan isi surat wajib diisi.');
      return;
    }
    const br = buildFallbackBranch(
      branches.find((b) => b.id === branchId) || branches[0]
    );
    const today = new Date();
    const romanMonth = ROMAN_MONTHS[today.getMonth()] || 'XI';
    const year = today.getFullYear();
    const code = (br.city || 'BC').replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase() || 'CTR';
    const num = String(letters.length + 1).padStart(3, '0');
    const created: SchoolLetter = {
      id: `srt-${Date.now()}`,
      branchId: br.id,
      letterNumber: `${num}/BC-${code}/${romanMonth}/${year}`,
      templateType,
      childId: childId || undefined,
      recipientName: recipientName.trim(),
      date: getTodayIso(),
      subject: subject.trim(),
      body: body.trim(),
      signedBy: br.principalName,
      status,
    };
    onSaveLetter(
      created,
      status === 'Terbit'
        ? `Surat resmi ${created.letterNumber} berhasil diterbitkan.`
        : `Draf surat ${created.letterNumber} disimpan.`
    );
    setCreateOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveLetterWithStatus('Terbit');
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
            Surat Resmi Sekolah dengan Penyusun AI Profesional
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Susun surat keterangan aktif, undangan rapor, pemberitahuan kegiatan, atau konfirmasi alergi dengan bantuan AI berformat tata naskah resmi sekolah, lalu sunting dan cetak.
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
              Susun surat ini
            </p>
          </button>
        ))}
      </section>

      {/* Letters Archive */}
      {branchLetters.length === 0 ? (
        <EmptyState
          icon={FileSignature}
          title="Belum ada arsip surat di cabang ini"
          description="Pilih salah satu templat surat resmi di atas untuk menyusun dan menerbitkan surat pertama."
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
                    Kepada: {letter.recipientName} · {branch?.shortName || 'Balita Center'} · {formatShortDate(letter.date)}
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
                    Pratinjau &amp; Cetak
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
        onClose={() => {
          if (!generatingAi) setCreateOpen(false);
        }}
        title="Buat Surat Resmi Sekolah"
        subtitle="Pilih konteks surat lalu biarkan AI menyusun redaksi formal yang profesional sesuai data cabang dan siswa."
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#F2C6C4] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Context Selectors */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="srt-tpl" className="block text-xs font-semibold text-[#16233F]">
                Jenis Surat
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
                {branches.length === 0 ? (
                  <option value="cabang-utama">Balita Center (Cabang Utama)</option>
                ) : (
                  branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.shortName}
                    </option>
                  ))
                )}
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

          {/* AI Formal Letter Composer Box */}
          <div className="rounded-2xl border border-[#D3E0FB] bg-[#F4F8FD] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#102C7A]">
                  Penyusun Redaksi Surat Resmi (AI)
                </p>
                <p className="text-[11px] text-[#5A6B8A]">
                  Menghasilkan perihal, tujuan, dan isi surat terstruktur sesuai kaidah tata naskah resmi Indonesia.
                </p>
              </div>
              {aiMeta && (
                <span className="rounded-md bg-[#E8F8F4] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#00695F]">
                  Disusun oleh {aiMeta.modelUsed}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label
                  htmlFor="srt-ai-tone"
                  className="block text-xs font-semibold text-[#16233F]"
                >
                  Gaya Bahasa Surat
                </label>
                <select
                  id="srt-ai-tone"
                  value={aiTone}
                  onChange={(e) => setAiTone(e.target.value as LetterTone)}
                  disabled={generatingAi}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#D3E0FB] bg-white px-3 text-xs font-semibold text-[#16233F]"
                >
                  {TONE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-7">
                <label
                  htmlFor="srt-ai-notes"
                  className="block text-xs font-semibold text-[#16233F]"
                >
                  Poin Khusus / Detail Tambahan (Opsional)
                </label>
                <input
                  id="srt-ai-notes"
                  type="text"
                  value={aiNotes}
                  onChange={(e) => setAiNotes(e.target.value)}
                  disabled={generatingAi}
                  placeholder="Contoh: Jadwal Sabtu 12 Des pukul 09.00 WIB, bawa botol minum & baju ganti"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#D3E0FB] bg-white px-3 text-xs text-[#16233F] placeholder:text-[#7D8CA8]"
                />
              </div>
            </div>

            {aiError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#F2C6C4] bg-[#FDECEA] px-3 py-2 text-xs font-medium text-[#B3261E]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{aiError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <p className="text-[11px] text-[#5A6B8A]">
                {generatingAi
                  ? 'Sedang menyusun draf surat resmi profesional sesuai data cabang dan siswa...'
                  : 'Anda tetap dapat menyunting seluruh hasil surat sebelum diterbitkan.'}
              </p>
              <button
                type="button"
                onClick={() => void handleGenerateWithAi()}
                disabled={generatingAi}
                className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#008F83] px-4 text-xs font-semibold text-white hover:bg-[#00736A] disabled:opacity-65"
              >
                {generatingAi ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menyusun Surat...
                  </>
                ) : aiMeta ? (
                  <>
                    <RefreshCw className="h-4 w-4" />
                    Susun Ulang dengan AI
                  </>
                ) : (
                  <>
                    <PenLine className="h-4 w-4" />
                    Generate Isi Surat dengan AI
                  </>
                )}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="srt-recipient" className="block text-xs font-semibold text-[#16233F]">
              Kepada Yth. (Penerima)
            </label>
            <input
              id="srt-recipient"
              type="text"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="Nama penerima atau orang tua/wali murid"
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
              placeholder="Perihal resmi surat"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="srt-body" className="block text-xs font-semibold text-[#16233F]">
                Isi Surat Resmi
              </label>
              <span className="font-mono text-[11px] text-[#5A6B8A]">
                {body.trim().length} karakter
              </span>
            </div>
            <textarea
              id="srt-body"
              rows={9}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Klik tombol Generate Isi Surat dengan AI di atas atau tulis langsung isi surat resmi di sini..."
              className="mt-1.5 w-full rounded-xl border border-[#E6EAF2] p-3.5 text-sm leading-relaxed text-[#16233F] focus:border-[#173FAD] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={generatingAi}
              onClick={() => setCreateOpen(false)}
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl border border-[#E6EAF2] px-4 text-sm font-semibold text-[#16233F] disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={generatingAi}
              onClick={() => saveLetterWithStatus('Draft')}
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl border border-[#173FAD] bg-white px-4 text-sm font-semibold text-[#173FAD] hover:bg-[#F4F8FD] disabled:opacity-60"
            >
              Simpan Draf
            </button>
            <button
              type="submit"
              disabled={generatingAi}
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl bg-[#173FAD] px-5 text-sm font-semibold text-white hover:bg-[#102C7A] disabled:opacity-60"
            >
              Terbitkan Surat
            </button>
          </div>
        </form>
      </Modal>

      {/* Print Preview Modal (Formal Indonesian School Letterhead Layout) */}
      <Modal
        open={Boolean(previewLetter)}
        onClose={() => setPreviewLetter(null)}
        title="Pratinjau Surat Resmi Sekolah"
        subtitle={previewLetter?.letterNumber}
        size="lg"
      >
        {previewLetter && (
          <div className="space-y-4">
            <article className="rounded-2xl border border-[#D8E0EE] bg-white p-7 sm:p-10 shadow-xs">
              {(() => {
                const br = buildFallbackBranch(
                  branches.find((b) => b.id === previewLetter.branchId) ||
                    branches[0]
                );
                return (
                  <>
                    {/* Kop Surat Resmi */}
                    <header className="border-b-[3px] border-double border-[#102C7A] pb-4 text-center">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#008F83]">
                        Jaringan Sekolah Montessori &amp; Childcare
                      </p>
                      <h3 className="mt-1 font-display text-xl font-bold tracking-tight text-[#102C7A]">
                        {br.name}
                      </h3>
                      <p className="mt-1 text-xs text-[#5A6B8A]">
                        {br.address} · Telp. {br.phone} · Tahun Ajaran {br.activeYear}
                      </p>
                    </header>

                    {/* Nomor, Lampiran, Perihal & Tanggal */}
                    <div className="mt-6 flex flex-col justify-between gap-4 text-xs sm:flex-row sm:items-start">
                      <dl className="grid grid-cols-[72px_10px_1fr] gap-y-1 text-[#16233F]">
                        <dt className="text-[#5A6B8A]">Nomor</dt>
                        <dd className="text-[#5A6B8A]">:</dd>
                        <dd className="font-mono font-semibold">
                          {previewLetter.letterNumber}
                        </dd>

                        <dt className="text-[#5A6B8A]">Lampiran</dt>
                        <dd className="text-[#5A6B8A]">:</dd>
                        <dd>-</dd>

                        <dt className="text-[#5A6B8A]">Perihal</dt>
                        <dd className="text-[#5A6B8A]">:</dd>
                        <dd className="font-semibold">{previewLetter.subject}</dd>
                      </dl>

                      <p className="shrink-0 text-xs font-medium text-[#16233F] sm:text-right">
                        {br.city}, {formatShortDate(previewLetter.date)}
                      </p>
                    </div>

                    {/* Alamat Tujuan */}
                    <div className="mt-6 text-sm text-[#16233F]">
                      <p className="text-xs text-[#5A6B8A]">Kepada Yth.</p>
                      <p className="font-semibold">{previewLetter.recipientName}</p>
                      <p className="text-xs text-[#5A6B8A]">di Tempat</p>
                    </div>

                    {/* Isi Surat */}
                    <div className="mt-5 whitespace-pre-line text-sm leading-7 text-[#16233F]">
                      {previewLetter.body}
                    </div>

                    {/* Blok Tanda Tangan Resmi */}
                    <footer className="mt-10 flex justify-end">
                      <div className="w-60 text-left text-xs text-[#16233F]">
                        <p>Hormat kami,</p>
                        <p className="font-semibold text-[#102C7A]">
                          Kepala Sekolah {br.shortName}
                        </p>
                        <div className="my-10 border-b border-dashed border-[#CBD5E1]" />
                        <p className="font-semibold text-[#16233F]">
                          {previewLetter.signedBy}
                        </p>
                        <p className="text-[11px] text-[#5A6B8A]">{br.name}</p>
                      </div>
                    </footer>
                  </>
                );
              })()}
            </article>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewLetter(null)}
                className="btn-press inline-flex min-h-[44px] items-center rounded-xl border border-[#E6EAF2] px-4 text-sm font-semibold text-[#16233F]"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-5 text-sm font-semibold text-white hover:bg-[#102C7A]"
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
