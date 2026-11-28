'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  LayoutGrid,
  List,
  Plus,
  Search,
} from 'lucide-react';
import {
  ChildAvatar,
  EmptyState,
  Modal,
  StatusChip,
  getAttendanceTone,
} from '@/components/ui-primitives';
import { cn, formatShortDate } from '@/lib/utils';
import type { Branch, Child, ProgramLevel } from '@/lib/types';

interface ChildrenViewProps {
  childrenList: Child[];
  branches: Branch[];
  activeBranchId: string;
  selectedChildId: string | null;
  onSelectChild: (id: string | null) => void;
  onAddChild: (child: Child) => void;
  onToggleAttendance: (childId: string, nextStatus: 'Hadir' | 'Izin' | 'Sakit') => void;
}

const PROGRAMS: ('Semua' | ProgramLevel)[] = [
  'Semua',
  'Toddler',
  'Playgroup',
  'TK A',
  'TK B',
];

export function ChildrenView({
  childrenList,
  branches,
  activeBranchId,
  selectedChildId,
  onSelectChild,
  onAddChild,
  onToggleAttendance,
}: ChildrenViewProps) {
  const [search, setSearch] = useState('');
  const [programFilter, setProgramFilter] = useState<'Semua' | ProgramLevel>('Semua');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [profileTab, setProfileTab] = useState<
    'data_diri' | 'wali' | 'kesehatan' | 'dokumen'
  >('data_diri');

  // 4-step Add Child Wizard state
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);
  const [wizardError, setWizardError] = useState('');
  const [formState, setFormState] = useState({
    fullName: '',
    nickname: '',
    gender: 'P' as 'L' | 'P',
    birthDate: '2023-05-10',
    ageLabel: '3 thn 6 bln',
    program: 'Playgroup' as ProgramLevel,
    branchId: activeBranchId === 'all' ? 'cabang-malang' : activeBranchId,
    guardianName: '',
    guardianRelation: 'Ibu' as 'Ibu' | 'Ayah' | 'Wali',
    guardianPhone: '',
    guardianEmail: '',
    guardianOccupation: '',
    guardianAddress: '',
    bloodType: 'O',
    allergiesRaw: '',
    allergySeverity: 'Ringan' as 'Ringan' | 'Sedang' | 'Berat',
    specialNeeds: '',
    hasAkta: true,
    hasKK: true,
    hasFoto: false,
  });

  const filteredChildren = useMemo(() => {
    return childrenList.filter((c) => {
      const branchOk = activeBranchId === 'all' || c.branchId === activeBranchId;
      const progOk = programFilter === 'Semua' || c.program === programFilter;
      const q = search.trim().toLowerCase();
      const qOk =
        !q ||
        c.fullName.toLowerCase().includes(q) ||
        c.guardian.name.toLowerCase().includes(q) ||
        c.health.allergies.some((a) => a.toLowerCase().includes(q));
      return branchOk && progOk && qOk;
    });
  }, [childrenList, activeBranchId, programFilter, search]);

  const selectedChild = selectedChildId
    ? childrenList.find((c) => c.id === selectedChildId) || null
    : null;

  const openWizard = () => {
    setWizardStep(1);
    setWizardError('');
    setFormState((prev) => ({
      ...prev,
      branchId: activeBranchId === 'all' ? 'cabang-malang' : activeBranchId,
    }));
    setWizardOpen(true);
  };

  const handleNextStep = () => {
    if (wizardStep === 1 && !formState.fullName.trim()) {
      setWizardError('Nama lengkap anak wajib diisi pada langkah Identitas Anak.');
      return;
    }
    if (wizardStep === 2 && !formState.guardianName.trim()) {
      setWizardError('Nama wali murid wajib diisi pada langkah Data Wali.');
      return;
    }
    setWizardError('');
    setWizardStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s));
  };

  const handleSaveNewChild = () => {
    const allergies = formState.allergiesRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const newChild: Child = {
      id: `anak-${Date.now()}`,
      branchId: formState.branchId,
      fullName: formState.fullName.trim(),
      nickname:
        formState.nickname.trim() || formState.fullName.trim().split(' ')[0],
      gender: formState.gender,
      birthDate: formState.birthDate,
      ageLabel: formState.ageLabel.trim() || '3 thn',
      program: formState.program,
      status: 'Aktif',
      attendanceToday: 'Hadir',
      enrolledDate: '2026-11-27',
      guardian: {
        name: formState.guardianName.trim(),
        relation: formState.guardianRelation,
        phone: formState.guardianPhone.trim() || '0812-0000-0000',
        email: formState.guardianEmail.trim() || 'wali@keluarga.contoh',
        nikMasked: '3573••••••••0099',
        occupation: formState.guardianOccupation.trim() || 'Wiraswasta',
        address: formState.guardianAddress.trim() || 'Kota Malang',
      },
      health: {
        bloodType: formState.bloodType,
        allergies,
        allergySeverity: allergies.length > 0 ? formState.allergySeverity : undefined,
        specialNeeds: formState.specialNeeds.trim() || 'Tidak ada',
        immunizations: [
          { name: 'Imunisasi Dasar Lengkap', date: '2026-01-10', status: 'Lengkap' },
        ],
        medicalChecks: [
          {
            date: '2026-11-27',
            heightCm: 96,
            weightKg: 14.5,
            officer: 'Pemeriksaan Masuk Awal',
            note: 'Data kesehatan awal dicatat melalui wizard pendaftaran.',
          },
        ],
      },
      documents: [
        ...(formState.hasAkta
          ? [
              {
                id: `doc-akta-${Date.now()}`,
                type: 'Akta Kelahiran' as const,
                fileName: `akta-${formState.fullName.toLowerCase().replace(/\s+/g, '-')}.pdf`,
                uploadedAt: '2026-11-27',
                verified: true,
              },
            ]
          : []),
        ...(formState.hasKK
          ? [
              {
                id: `doc-kk-${Date.now()}`,
                type: 'Kartu Keluarga' as const,
                fileName: `kk-${formState.fullName.toLowerCase().replace(/\s+/g, '-')}.pdf`,
                uploadedAt: '2026-11-27',
                verified: true,
              },
            ]
          : []),
        ...(formState.hasFoto
          ? [
              {
                id: `doc-foto-${Date.now()}`,
                type: 'Pas Foto Anak' as const,
                fileName: `foto-${formState.fullName.toLowerCase().replace(/\s+/g, '-')}.jpg`,
                uploadedAt: '2026-11-27',
                verified: true,
              },
            ]
          : []),
      ],
    };

    onAddChild(newChild);
    setWizardOpen(false);
    setFormState({
      fullName: '',
      nickname: '',
      gender: 'P',
      birthDate: '2023-05-10',
      ageLabel: '3 thn 6 bln',
      program: 'Playgroup',
      branchId: activeBranchId === 'all' ? 'cabang-malang' : activeBranchId,
      guardianName: '',
      guardianRelation: 'Ibu',
      guardianPhone: '',
      guardianEmail: '',
      guardianOccupation: '',
      guardianAddress: '',
      bloodType: 'O',
      allergiesRaw: '',
      allergySeverity: 'Ringan',
      specialNeeds: '',
      hasAkta: true,
      hasKK: true,
      hasFoto: false,
    });
  };

  // Profile View (4 Tabs: Data Diri, Wali, Kesehatan, Dokumen)
  if (selectedChild) {
    const childBranch = branches.find((b) => b.id === selectedChild.branchId);
    const hasAllergy = selectedChild.health.allergies.length > 0;

    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => onSelectChild(null)}
          className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E6EAF2] bg-white px-4 py-2 text-sm font-semibold text-[#16233F] hover:bg-[#FFF9F0]"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Daftar Anak
        </button>

        {/* Child Header Card */}
        <div className="rounded-[20px] border border-[#E6EAF2] bg-white p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <ChildAvatar
                name={selectedChild.fullName}
                seed={selectedChild.id}
                size="xl"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-2xl font-bold text-[#16233F]">
                    {selectedChild.fullName}
                  </h2>
                  <StatusChip label={selectedChild.status} tone="teal" />
                </div>
                <p className="mt-1 text-sm text-[#5A6B8A]">
                  {selectedChild.program} · {selectedChild.ageLabel} ·{' '}
                  {childBranch?.shortName || 'Cabang Malang'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#5A6B8A]">
                Kehadiran hari ini:
              </span>
              {(['Hadir', 'Izin', 'Sakit'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => onToggleAttendance(selectedChild.id, status)}
                  className={cn(
                    'btn-press min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors',
                    selectedChild.attendanceToday === status
                      ? 'bg-[#173FAD] text-white'
                      : 'border border-[#E6EAF2] bg-white text-[#5A6B8A] hover:text-[#16233F]'
                  )}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {hasAllergy && (
            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#F6C5C0] bg-[#FDECEA] px-4 py-3.5 text-sm text-[#B3261E]">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">
                  Perhatian Alergi ({selectedChild.health.allergySeverity || 'Tercatat'}):{' '}
                  {selectedChild.health.allergies.join(', ')}
                </p>
                <p className="mt-0.5 text-xs text-[#8D1E18]">
                  Wajib diperiksa sebelum penyajian camilan, makan siang, dan kegiatan bahan makanan di kelas.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 4 Tabs */}
        <div className="rounded-[20px] border border-[#E6EAF2] bg-white">
          <div
            role="tablist"
            aria-label="Detail profil anak"
            className="flex gap-1 overflow-x-auto border-b border-[#E6EAF2] px-4 pt-3"
          >
            {(
              [
                { id: 'data_diri', label: 'Data Diri' },
                { id: 'wali', label: 'Wali' },
                { id: 'kesehatan', label: 'Kesehatan' },
                { id: 'dokumen', label: 'Dokumen' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={profileTab === tab.id}
                onClick={() => setProfileTab(tab.id)}
                className={cn(
                  'min-h-[44px] whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors',
                  profileTab === tab.id
                    ? 'border-[#173FAD] text-[#173FAD]'
                    : 'border-transparent text-[#5A6B8A] hover:text-[#16233F]'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {profileTab === 'data_diri' && (
              <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <dt className="text-xs font-medium text-[#5A6B8A]">Nama Lengkap</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#16233F]">
                    {selectedChild.fullName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#5A6B8A]">Nama Panggilan</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#16233F]">
                    {selectedChild.nickname}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#5A6B8A]">Jenis Kelamin</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#16233F]">
                    {selectedChild.gender === 'P' ? 'Perempuan' : 'Laki-laki'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#5A6B8A]">Tanggal Lahir &amp; Usia</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#16233F]">
                    {formatShortDate(selectedChild.birthDate)} ({selectedChild.ageLabel})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#5A6B8A]">Program / Kelas</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#16233F]">
                    {selectedChild.program}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#5A6B8A]">Tanggal Bergabung</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#16233F]">
                    {formatShortDate(selectedChild.enrolledDate)}
                  </dd>
                </div>
              </dl>
            )}

            {profileTab === 'wali' && (
              <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-[#5A6B8A]">Nama Wali Utama</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#16233F]">
                    {selectedChild.guardian.name} ({selectedChild.guardian.relation})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#5A6B8A]">Nomor Telepon / WhatsApp</dt>
                  <dd className="mt-1 text-sm font-semibold tabular-nums text-[#16233F]">
                    {selectedChild.guardian.phone}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#5A6B8A]">Email Akun Balita Connect</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#16233F]">
                    {selectedChild.guardian.email}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#5A6B8A]">NIK Wali (Termasker)</dt>
                  <dd className="mt-1 font-mono text-sm font-semibold text-[#16233F]">
                    {selectedChild.guardian.nikMasked}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#5A6B8A]">Pekerjaan</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#16233F]">
                    {selectedChild.guardian.occupation}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-[#5A6B8A]">Alamat Rumah</dt>
                  <dd className="mt-1 text-sm font-semibold text-[#16233F]">
                    {selectedChild.guardian.address}
                  </dd>
                </div>
              </dl>
            )}

            {profileTab === 'kesehatan' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-4">
                    <p className="text-xs font-medium text-[#5A6B8A]">Golongan Darah</p>
                    <p className="mt-1 font-display text-xl font-bold text-[#16233F]">
                      {selectedChild.health.bloodType}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-4">
                    <p className="text-xs font-medium text-[#5A6B8A]">Catatan Alergi</p>
                    <p className="mt-1 text-sm font-semibold text-[#16233F]">
                      {hasAllergy ? selectedChild.health.allergies.join(', ') : 'Tidak ada alergi tercatat'}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-4">
                    <p className="text-xs font-medium text-[#5A6B8A]">Kebutuhan Khusus</p>
                    <p className="mt-1 text-sm font-semibold text-[#16233F]">
                      {selectedChild.health.specialNeeds}
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="font-display text-sm font-bold text-[#16233F]">
                    Riwayat Imunisasi
                  </h4>
                  <div className="mt-3 space-y-2">
                    {selectedChild.health.immunizations.map((im) => (
                      <div
                        key={`${im.name}-${im.date}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6EAF2] px-4 py-3 text-sm"
                      >
                        <span className="font-medium text-[#16233F]">{im.name}</span>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-[#5A6B8A]">
                            {formatShortDate(im.date)}
                          </span>
                          <StatusChip
                            label={im.status}
                            tone={im.status === 'Lengkap' ? 'teal' : 'amber'}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-display text-sm font-bold text-[#16233F]">
                    Pemeriksaan Medis Berkala
                  </h4>
                  <div className="mt-3 space-y-3">
                    {selectedChild.health.medicalChecks.map((check) => (
                      <div
                        key={check.date}
                        className="rounded-2xl border border-[#E6EAF2] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6B8A]">
                          <span className="font-semibold text-[#16233F]">
                            {formatShortDate(check.date)} · {check.officer}
                          </span>
                          <span className="tabular-nums font-semibold text-[#008F83]">
                            Tinggi {check.heightCm} cm · Berat {check.weightKg} kg
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-[#16233F]">{check.note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {profileTab === 'dokumen' && (
              <div className="space-y-3">
                {selectedChild.documents.length === 0 ? (
                  <EmptyState
                    title="Belum ada dokumen terunggah"
                    description="Tambahkan salinan akta kelahiran atau kartu keluarga untuk melengkapi arsip siswa."
                  />
                ) : (
                  selectedChild.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6EAF2] px-4 py-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF9F0] text-[#173FAD]">
                          <FileText className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[#16233F]">
                            {doc.type}
                          </p>
                          <p className="text-xs text-[#5A6B8A]">
                            {doc.fileName} · Diunggah {formatShortDate(doc.uploadedAt)}
                          </p>
                        </div>
                      </div>
                      <StatusChip
                        label={doc.verified ? 'Terverifikasi' : 'Menunggu Verifikasi'}
                        tone={doc.verified ? 'teal' : 'amber'}
                      />
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Main List & Grid View
  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 rounded-[20px] border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6B8A]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Cari nama anak, wali, atau alergi"
              placeholder="Cari nama anak, wali, atau alergi..."
              className="min-h-[44px] w-full rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/50 pl-10 pr-4 text-sm text-[#16233F] placeholder:text-[#5A6B8A] focus:border-[#173FAD] focus:bg-white focus:outline-none"
            />
          </div>

          <div
            role="group"
            aria-label="Filter kelas"
            className="flex flex-wrap items-center gap-1.5"
          >
            {PROGRAMS.map((prog) => (
              <button
                key={prog}
                type="button"
                onClick={() => setProgramFilter(prog)}
                className={cn(
                  'btn-press min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap',
                  programFilter === prog
                    ? 'bg-[#173FAD] text-white'
                    : 'border border-[#E6EAF2] bg-white text-[#5A6B8A] hover:text-[#16233F]'
                )}
              >
                {prog}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden items-center rounded-xl border border-[#E6EAF2] p-1 md:flex">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Tampilan tabel"
              className={cn(
                'inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors',
                viewMode === 'table'
                  ? 'bg-[#173FAD] text-white'
                  : 'text-[#5A6B8A] hover:text-[#16233F]'
              )}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Tampilan grid kartu"
              className={cn(
                'inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors',
                viewMode === 'grid'
                  ? 'bg-[#173FAD] text-white'
                  : 'text-[#5A6B8A] hover:text-[#16233F]'
              )}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={openWizard}
            className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#102C7A] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Tambah Anak
          </button>
        </div>
      </div>

      {/* Results */}
      {filteredChildren.length === 0 ? (
        <EmptyState
          title="Data anak tidak ditemukan"
          description="Belum ada data anak yang cocok dengan pencarian atau filter kelas saat ini."
          actionLabel="Reset Filter"
          onAction={() => {
            setSearch('');
            setProgramFilter('Semua');
          }}
        />
      ) : (
        <>
          {/* Desktop Table Mode */}
          {viewMode === 'table' && (
            <div className="hidden overflow-hidden rounded-[20px] border border-[#E6EAF2] bg-white md:block">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E6EAF2] bg-[#FFF9F0]/70 text-xs font-semibold text-[#5A6B8A]">
                      <th className="px-5 py-3.5">Nama Anak</th>
                      <th className="px-4 py-3.5">Usia</th>
                      <th className="px-4 py-3.5">Kelas</th>
                      <th className="px-4 py-3.5">Wali Murid</th>
                      <th className="px-4 py-3.5">Alergi</th>
                      <th className="px-4 py-3.5">Kehadiran</th>
                      <th className="px-5 py-3.5 text-right">Profil</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6EAF2]">
                    {filteredChildren.map((child) => {
                      const hasAllergy = child.health.allergies.length > 0;
                      return (
                        <tr
                          key={child.id}
                          onClick={() => {
                            setProfileTab('data_diri');
                            onSelectChild(child.id);
                          }}
                          className="cursor-pointer transition-colors hover:bg-[#FFF9F0]/60"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <ChildAvatar
                                name={child.fullName}
                                seed={child.id}
                                size="sm"
                              />
                              <div>
                                <p className="font-semibold text-[#16233F]">
                                  {child.fullName}
                                </p>
                                <p className="text-xs text-[#5A6B8A]">
                                  {child.status}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-[#16233F] tabular-nums">
                            {child.ageLabel}
                          </td>
                          <td className="px-4 py-3.5 font-medium text-[#16233F]">
                            {child.program}
                          </td>
                          <td className="px-4 py-3.5 text-[#5A6B8A]">
                            {child.guardian.name}
                          </td>
                          <td className="px-4 py-3.5">
                            {hasAllergy ? (
                              <StatusChip
                                label={`Alergi: ${child.health.allergies.join(', ')}`}
                                tone="red"
                              />
                            ) : (
                              <span className="text-xs text-[#5A6B8A]">Tidak ada</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <StatusChip
                              label={child.attendanceToday}
                              tone={getAttendanceTone(child.attendanceToday)}
                            />
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <span className="text-xs font-semibold text-[#173FAD]">
                              Buka Profil
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Stacked Cards on Mobile (always) + Grid Mode on Desktop */}
          <div
            className={cn(
              'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3',
              viewMode === 'table' && 'md:hidden'
            )}
          >
            {filteredChildren.map((child) => {
              const hasAllergy = child.health.allergies.length > 0;
              return (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => {
                    setProfileTab('data_diri');
                    onSelectChild(child.id);
                  }}
                  className="btn-press flex flex-col justify-between rounded-[18px] border border-[#E6EAF2] bg-white p-5 text-left transition-colors hover:border-[#173FAD]/40"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <ChildAvatar
                          name={child.fullName}
                          seed={child.id}
                          size="md"
                        />
                        <div>
                          <p className="font-display text-base font-bold text-[#16233F]">
                            {child.fullName}
                          </p>
                          <p className="text-xs text-[#5A6B8A]">
                            {child.program} · {child.ageLabel}
                          </p>
                        </div>
                      </div>
                      <StatusChip
                        label={child.attendanceToday}
                        tone={getAttendanceTone(child.attendanceToday)}
                      />
                    </div>

                    <div className="mt-4 space-y-2 border-t border-[#E6EAF2] pt-3.5 text-xs">
                      <p className="text-[#5A6B8A]">
                        Wali:{' '}
                        <span className="font-medium text-[#16233F]">
                          {child.guardian.name}
                        </span>
                      </p>
                      {hasAllergy && (
                        <div className="pt-1">
                          <StatusChip
                            label={`Alergi: ${child.health.allergies.join(', ')}`}
                            tone="red"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* 4-Step Add Child Wizard Modal */}
      <Modal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        title="Tambah Data Anak Baru"
        subtitle={`Langkah ${wizardStep} dari 4 · Alur pendaftaran anak sesuai struktur PRD`}
      >
        {/* Stepper Bar */}
        <ol className="mb-6 grid grid-cols-4 gap-2">
          {[
            { num: 1, label: 'Identitas' },
            { num: 2, label: 'Data Wali' },
            { num: 3, label: 'Kesehatan' },
            { num: 4, label: 'Dokumen' },
          ].map((st) => (
            <li
              key={st.num}
              className={cn(
                'rounded-xl border px-2.5 py-2 text-center text-xs font-semibold',
                wizardStep === st.num
                  ? 'border-[#173FAD] bg-[#E8EEFC] text-[#173FAD]'
                  : wizardStep > st.num
                  ? 'border-[#BCE9D7] bg-[#F2FBF7] text-[#0E4D45]'
                  : 'border-[#E6EAF2] bg-white text-[#5A6B8A]'
              )}
            >
              {st.num}. {st.label}
            </li>
          ))}
        </ol>

        {wizardError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-[#F6C5C0] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]"
          >
            {wizardError}
          </div>
        )}

        {wizardStep === 1 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="wiz-fullname" className="block text-sm font-semibold text-[#16233F]">
                Nama Lengkap Anak
              </label>
              <input
                id="wiz-fullname"
                type="text"
                value={formState.fullName}
                onChange={(e) => setFormState({ ...formState, fullName: e.target.value })}
                placeholder="Nama lengkap sesuai akta"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="wiz-nick" className="block text-sm font-semibold text-[#16233F]">
                Nama Panggilan
              </label>
              <input
                id="wiz-nick"
                type="text"
                value={formState.nickname}
                onChange={(e) => setFormState({ ...formState, nickname: e.target.value })}
                placeholder="Nama panggilan di kelas"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="wiz-gender" className="block text-sm font-semibold text-[#16233F]">
                Jenis Kelamin
              </label>
              <select
                id="wiz-gender"
                value={formState.gender}
                onChange={(e) =>
                  setFormState({ ...formState, gender: e.target.value as 'L' | 'P' })
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm"
              >
                <option value="P">Perempuan</option>
                <option value="L">Laki-laki</option>
              </select>
            </div>
            <div>
              <label htmlFor="wiz-program" className="block text-sm font-semibold text-[#16233F]">
                Program / Kelas
              </label>
              <select
                id="wiz-program"
                value={formState.program}
                onChange={(e) =>
                  setFormState({ ...formState, program: e.target.value as ProgramLevel })
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm"
              >
                <option value="Toddler">Toddler (±1–2,5 thn)</option>
                <option value="Playgroup">Playgroup (±2,5–4 thn)</option>
                <option value="TK A">TK A (±4–5 thn)</option>
                <option value="TK B">TK B (±5–6 thn)</option>
              </select>
            </div>
            <div>
              <label htmlFor="wiz-age" className="block text-sm font-semibold text-[#16233F]">
                Usia Saat Ini
              </label>
              <input
                id="wiz-age"
                type="text"
                value={formState.ageLabel}
                onChange={(e) => setFormState({ ...formState, ageLabel: e.target.value })}
                placeholder="Contoh: 3 thn 4 bln"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm"
              />
            </div>
          </div>
        )}

        {wizardStep === 2 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="wiz-gname" className="block text-sm font-semibold text-[#16233F]">
                Nama Wali Utama
              </label>
              <input
                id="wiz-gname"
                type="text"
                value={formState.guardianName}
                onChange={(e) =>
                  setFormState({ ...formState, guardianName: e.target.value })
                }
                placeholder="Nama lengkap Ibu / Ayah / Wali"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="wiz-grel" className="block text-sm font-semibold text-[#16233F]">
                Hubungan
              </label>
              <select
                id="wiz-grel"
                value={formState.guardianRelation}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    guardianRelation: e.target.value as 'Ibu' | 'Ayah' | 'Wali',
                  })
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm"
              >
                <option value="Ibu">Ibu</option>
                <option value="Ayah">Ayah</option>
                <option value="Wali">Wali</option>
              </select>
            </div>
            <div>
              <label htmlFor="wiz-gphone" className="block text-sm font-semibold text-[#16233F]">
                Nomor WhatsApp Aktif
              </label>
              <input
                id="wiz-gphone"
                type="tel"
                value={formState.guardianPhone}
                onChange={(e) =>
                  setFormState({ ...formState, guardianPhone: e.target.value })
                }
                placeholder="08xx-xxxx-xxxx"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="wiz-gaddr" className="block text-sm font-semibold text-[#16233F]">
                Alamat Domisili
              </label>
              <input
                id="wiz-gaddr"
                type="text"
                value={formState.guardianAddress}
                onChange={(e) =>
                  setFormState({ ...formState, guardianAddress: e.target.value })
                }
                placeholder="Nama jalan, perumahan, kota"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm"
              />
            </div>
          </div>
        )}

        {wizardStep === 3 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="wiz-blood" className="block text-sm font-semibold text-[#16233F]">
                Golongan Darah
              </label>
              <select
                id="wiz-blood"
                value={formState.bloodType}
                onChange={(e) => setFormState({ ...formState, bloodType: e.target.value })}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm"
              >
                <option value="O">O</option>
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="AB">AB</option>
              </select>
            </div>
            <div>
              <label htmlFor="wiz-sev" className="block text-sm font-semibold text-[#16233F]">
                Tingkat Alergi (bila ada)
              </label>
              <select
                id="wiz-sev"
                value={formState.allergySeverity}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    allergySeverity: e.target.value as 'Ringan' | 'Sedang' | 'Berat',
                  })
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm"
              >
                <option value="Ringan">Ringan</option>
                <option value="Sedang">Sedang</option>
                <option value="Berat">Berat</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="wiz-allergies" className="block text-sm font-semibold text-[#16233F]">
                Daftar Alergi (pisahkan dengan koma, kosongkan bila tidak ada)
              </label>
              <input
                id="wiz-allergies"
                type="text"
                value={formState.allergiesRaw}
                onChange={(e) =>
                  setFormState({ ...formState, allergiesRaw: e.target.value })
                }
                placeholder="Contoh: Kacang tanah, Susu sapi"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="wiz-needs" className="block text-sm font-semibold text-[#16233F]">
                Kebutuhan Khusus / Catatan Pendampingan
              </label>
              <textarea
                id="wiz-needs"
                rows={3}
                value={formState.specialNeeds}
                onChange={(e) =>
                  setFormState({ ...formState, specialNeeds: e.target.value })
                }
                placeholder="Catat rutinitas khusus, obat pribadi, atau catatan kenyamanan anak"
                className="mt-1.5 w-full rounded-xl border border-[#D4DCEB] p-3.5 text-sm"
              />
            </div>
          </div>
        )}

        {wizardStep === 4 && (
          <div className="space-y-3">
            <p className="text-sm text-[#5A6B8A]">
              Tandai dokumen pendaftaran yang sudah diterima dari orang tua:
            </p>
            {[
              { key: 'hasAkta' as const, label: 'Salinan Akta Kelahiran Anak' },
              { key: 'hasKK' as const, label: 'Salinan Kartu Keluarga (KK)' },
              { key: 'hasFoto' as const, label: 'Pas Foto Anak Terbaru' },
            ].map((doc) => (
              <label
                key={doc.key}
                className="flex min-h-[48px] cursor-pointer items-center justify-between rounded-xl border border-[#E6EAF2] px-4 py-3 hover:bg-[#FFF9F0]"
              >
                <span className="text-sm font-medium text-[#16233F]">{doc.label}</span>
                <input
                  type="checkbox"
                  checked={formState[doc.key]}
                  onChange={(e) =>
                    setFormState({ ...formState, [doc.key]: e.target.checked })
                  }
                  className="h-5 w-5 accent-[#173FAD]"
                />
              </label>
            ))}
            <div className="flex items-start gap-2.5 rounded-xl bg-[#F2FBF7] p-3.5 text-xs text-[#0E4D45]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#008F83]" />
              <span>
                Data anak akan tersimpan ke daftar cabang aktif dan langsung dapat dipilih saat membuat Laporan Harian atau Tagihan SPP.
              </span>
            </div>
          </div>
        )}

        {/* Footer Buttons */}
        <div className="mt-6 flex items-center justify-between border-t border-[#E6EAF2] pt-4">
          <button
            type="button"
            disabled={wizardStep === 1}
            onClick={() => setWizardStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))}
            className="btn-press min-h-[44px] rounded-xl border border-[#E6EAF2] px-4 py-2 text-sm font-semibold text-[#16233F] disabled:opacity-40"
          >
            Kembali
          </button>

          {wizardStep < 4 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="btn-press min-h-[44px] rounded-xl bg-[#173FAD] px-5 py-2 text-sm font-semibold text-white hover:bg-[#102C7A]"
            >
              Lanjut
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSaveNewChild}
              className="btn-press min-h-[44px] rounded-xl bg-[#008F83] px-5 py-2 text-sm font-semibold text-white hover:bg-[#00776D]"
            >
              Simpan Data Anak
            </button>
          )}
        </div>
      </Modal>
    </div>
  );
}
