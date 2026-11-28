'use client';

import React, { useMemo, useState } from 'react';
import {
  ClipboardCheck,
  Info,
  Plus,
} from 'lucide-react';
import {
  ChildAvatar,
  EmptyState,
  Modal,
  StatusChip,
} from '@/components/ui-primitives';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import { cn } from '@/lib/utils';
import type {
  Child,
  DemoRole,
  DevelopmentalScreening,
  PaudAspectName,
  ProgramLevel,
} from '@/lib/types';

interface SkriningViewProps {
  demoRole: DemoRole;
  activeBranchId: string;
  childrenList: Child[];
  screenings: DevelopmentalScreening[];
  actorName: string;
  onSaveScreening: (screening: DevelopmentalScreening) => void;
}

const AGE_INSTRUMENTS: {
  program: ProgramLevel;
  ageRange: string;
  focus: string;
}[] = [
  {
    program: 'Toddler',
    ageRange: '1,5 - 3 tahun',
    focus: 'Kemandirian dasar, motorik kasar, kosakata awal, dan regulasi rasa aman.',
  },
  {
    program: 'Playgroup',
    ageRange: '3 - 4 tahun',
    focus: 'Koordinasi tangan-mata, interaksi sebaya, gradasi sensorik, dan kalimat runtut.',
  },
  {
    program: 'TK A',
    ageRange: '4 - 5 tahun',
    focus: 'Kesiapan fonetik, konsep kuantitas konkret, empati kelompok, dan ekspresi karya.',
  },
  {
    program: 'TK B',
    ageRange: '5 - 6 tahun',
    focus: 'Kematangan pra-SD: membaca fonetik, desimal dasar, kemandirian penuh, dan kepemimpinan.',
  },
];

const SIX_ASPECTS: PaudAspectName[] = [
  'Nilai Agama & Moral',
  'Fisik-Motorik',
  'Kognitif',
  'Bahasa',
  'Sosial-Emosional',
  'Seni',
];

type AspectStatus =
  | 'Berkembang Sangat Baik'
  | 'Berkembang Sesuai Harapan'
  | 'Perlu Pendampingan';

function getAspectTone(status: AspectStatus) {
  if (status === 'Berkembang Sangat Baik') return 'teal' as const;
  if (status === 'Perlu Pendampingan') return 'amber' as const;
  return 'blue' as const;
}

export function SkriningView({
  demoRole,
  activeBranchId,
  childrenList,
  screenings,
  actorName,
  onSaveScreening,
}: SkriningViewProps) {
  const [selectedProgram, setSelectedProgram] = useState<'Semua' | ProgramLevel>('Semua');
  const [selectedChildId, setSelectedChildId] = useState<string>('');
  const [createOpen, setCreateOpen] = useState(false);

  const branchChildren = useMemo(
    () =>
      childrenList.filter((c) => {
        if (activeBranchId !== 'all' && c.branchId !== activeBranchId) return false;
        if (selectedProgram !== 'Semua' && c.program !== selectedProgram) return false;
        return true;
      }),
    [childrenList, activeBranchId, selectedProgram]
  );

  const activeChild =
    branchChildren.find((c) => c.id === selectedChildId) || branchChildren[0] || null;

  const activeScreening = useMemo(
    () =>
      activeChild
        ? screenings.find((s) => s.childId === activeChild.id) || null
        : null,
    [screenings, activeChild]
  );

  const canEdit = hasPermission(demoRole, PERMISSIONS.ASSESSMENT_MANAGE);

  // Form state for new / updated screening
  const [formPeriod, setFormPeriod] = useState('Triwulan 4 · November 2026');
  const [formAspects, setFormAspects] = useState<
    { name: PaudAspectName; status: AspectStatus; note: string }[]
  >(
    SIX_ASPECTS.map((name) => ({
      name,
      status: 'Berkembang Sesuai Harapan',
      note: '',
    }))
  );

  const handleOpenForm = () => {
    if (!activeChild) return;
    if (activeScreening) {
      setFormPeriod(activeScreening.period);
      setFormAspects(
        SIX_ASPECTS.map((name) => {
          const existing = activeScreening.aspects.find((a) => a.name === name);
          return (
            existing || {
              name,
              status: 'Berkembang Sesuai Harapan' as AspectStatus,
              note: '',
            }
          );
        })
      );
    } else {
      setFormPeriod('Triwulan 4 · November 2026');
      setFormAspects(
        SIX_ASPECTS.map((name) => ({
          name,
          status: 'Berkembang Sesuai Harapan',
          note: '',
        }))
      );
    }
    setCreateOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChild) return;
    const instrument = AGE_INSTRUMENTS.find((i) => i.program === activeChild.program);
    onSaveScreening({
      id: activeScreening?.id || `skr-${Date.now()}`,
      branchId: activeChild.branchId,
      childId: activeChild.id,
      period: formPeriod.trim() || 'Triwulan 4 · November 2026',
      ageRange: instrument?.ageRange,
      assessor: actorName,
      aspects: formAspects.map((a) => ({
        name: a.name,
        status: a.status,
        note:
          a.note.trim() ||
          'Menunjukkan perkembangan sesuai tahap usia pada aktivitas harian kelas.',
      })),
    });
    setCreateOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
            Instrumen 6 Aspek PAUD
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
            Skrining Perkembangan per Rentang Usia
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Pemetaan berkala 6 aspek perkembangan anak sebagai acuan pendampingan guru dan komunikasi orang tua.
          </p>
        </div>

        {canEdit && activeChild && (
          <button
            type="button"
            onClick={handleOpenForm}
            className="btn-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white hover:bg-[#102C7A]"
          >
            <Plus className="h-4 w-4" />
            {activeScreening ? 'Perbarui Skrining Anak' : 'Isi Skrining Anak'}
          </button>
        )}
      </section>

      {/* Honest Non-Medical Notice per PRD */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#BCE9D7] bg-[#F4FBF8] px-4 py-3.5 text-xs text-[#16233F]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#008F83]" />
        <p className="leading-relaxed">
          <span className="font-semibold">Catatan Penting:</span> Instrumen Skrining Balita Center adalah alat observasi pendidik PAUD untuk memetakan kebutuhan dukungan belajar di kelas, bukan diagnosis medis atau klinis. Jika ditemukan indikator Perlu Pendampingan yang konsisten, kepala sekolah mendiskusikan rujukan tenaga profesional bersama orang tua.
        </p>
      </div>

      {/* Age-Range Instruments */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {AGE_INSTRUMENTS.map((inst) => {
          const active = selectedProgram === inst.program;
          const count = childrenList.filter(
            (c) =>
              c.program === inst.program &&
              (activeBranchId === 'all' || c.branchId === activeBranchId)
          ).length;
          return (
            <button
              key={inst.program}
              type="button"
              onClick={() =>
                setSelectedProgram((prev) =>
                  prev === inst.program ? 'Semua' : inst.program
                )
              }
              className={cn(
                'btn-press rounded-2xl border p-4 text-left transition-colors',
                active
                  ? 'border-[#173FAD] bg-[#EEF4FF]'
                  : 'border-[#E6EAF2] bg-white hover:border-[#BCE9D7]'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold text-[#16233F]">
                  {inst.program}
                </span>
                <span className="rounded-lg bg-[#FFF9F0] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#173FAD]">
                  {inst.ageRange}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#5A6B8A]">
                {inst.focus}
              </p>
              <p className="mt-2 text-[11px] font-semibold text-[#008F83]">
                {count} anak di cabang aktif
              </p>
            </button>
          );
        })}
      </section>

      {/* Main Split: Child Selector + 6-Aspect Result */}
      {branchChildren.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Tidak ada anak pada jenjang ini"
          description="Pilih jenjang usia lain atau ubah filter cabang di header atas."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Child Roster */}
          <div className="rounded-2xl border border-[#E6EAF2] bg-white p-4 lg:col-span-4">
            <p className="text-xs font-semibold text-[#5A6B8A]">
              Daftar Anak ({branchChildren.length})
            </p>
            <div className="mt-3 space-y-2">
              {branchChildren.map((child) => {
                const hasSkr = screenings.some((s) => s.childId === child.id);
                const selected = activeChild?.id === child.id;
                return (
                  <button
                    key={child.id}
                    type="button"
                    onClick={() => setSelectedChildId(child.id)}
                    className={cn(
                      'flex min-h-[52px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors',
                      selected
                        ? 'border-[#173FAD] bg-[#EEF4FF]'
                        : 'border-[#E6EAF2] bg-white hover:bg-[#FFF9F0]'
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <ChildAvatar name={child.fullName} gender={child.gender} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#16233F]">
                          {child.fullName}
                        </p>
                        <p className="text-xs text-[#5A6B8A]">
                          {child.program} · {child.ageLabel}
                        </p>
                      </div>
                    </div>
                    <StatusChip
                      label={hasSkr ? 'Terskrining' : 'Belum'}
                      tone={hasSkr ? 'teal' : 'neutral'}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6 Aspect Card */}
          <div className="rounded-2xl border border-[#E6EAF2] bg-white p-5 lg:col-span-8">
            {activeChild && activeScreening ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6EAF2] pb-4">
                  <div className="flex items-center gap-3">
                    <ChildAvatar
                      name={activeChild.fullName}
                      gender={activeChild.gender}
                    />
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#16233F]">
                        {activeChild.fullName}
                      </h3>
                      <p className="text-xs text-[#5A6B8A]">
                        Instrumen {activeChild.program} ({activeChild.ageLabel}) · {activeScreening.period} · Penilai: {activeScreening.assessor}
                      </p>
                    </div>
                  </div>
                  <StatusChip label="6 Aspek Lengkap" tone="teal" />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {activeScreening.aspects.map((asp) => (
                    <div
                      key={asp.name}
                      className="rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-display text-sm font-bold text-[#16233F]">
                          {asp.name}
                        </p>
                        <StatusChip
                          label={asp.status}
                          tone={getAspectTone(asp.status)}
                        />
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[#5A6B8A]">
                        {asp.note}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyState
                icon={ClipboardCheck}
                title={`Belum ada hasil skrining untuk ${activeChild?.nickname || 'anak ini'}`}
                description="Isi lembar skrining 6 aspek PAUD sesuai rentang usia agar terhubung langsung saat penyusunan Rapor."
                action={
                  canEdit ? (
                    <button
                      type="button"
                      onClick={handleOpenForm}
                      className="btn-press inline-flex min-h-[44px] items-center rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white"
                    >
                      Isi Skrining 6 Aspek
                    </button>
                  ) : undefined
                }
              />
            )}
          </div>
        </div>
      )}

      {/* Screening Form Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={`Lembar Skrining · ${activeChild?.fullName || ''}`}
        subtitle={`Instrumen ${activeChild?.program || ''} · Penilai: ${actorName}`}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="skr-period" className="block text-xs font-semibold text-[#16233F]">
              Periode Skrining
            </label>
            <input
              id="skr-period"
              type="text"
              value={formPeriod}
              onChange={(e) => setFormPeriod(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
            />
          </div>

          <div className="space-y-3">
            {formAspects.map((item, idx) => (
              <div
                key={item.name}
                className="rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-3.5"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <label
                    htmlFor={`skr-status-${idx}`}
                    className="font-display text-sm font-bold text-[#16233F]"
                  >
                    {idx + 1}. {item.name}
                  </label>
                  <select
                    id={`skr-status-${idx}`}
                    value={item.status}
                    onChange={(e) => {
                      const val = e.target.value as AspectStatus;
                      setFormAspects((prev) =>
                        prev.map((a, i) => (i === idx ? { ...a, status: val } : a))
                      );
                    }}
                    className="h-10 rounded-xl border border-[#E6EAF2] bg-white px-3 text-xs font-semibold text-[#16233F]"
                  >
                    <option value="Berkembang Sangat Baik">Berkembang Sangat Baik</option>
                    <option value="Berkembang Sesuai Harapan">Berkembang Sesuai Harapan</option>
                    <option value="Perlu Pendampingan">Perlu Pendampingan</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  aria-label={`Catatan ${item.name}`}
                  value={item.note}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFormAspects((prev) =>
                      prev.map((a, i) => (i === idx ? { ...a, note: val } : a))
                    );
                  }}
                  placeholder={`Tuliskan observasi konkret untuk aspek ${item.name}...`}
                  className="mt-2 w-full rounded-xl border border-[#E6EAF2] bg-white p-2.5 text-xs text-[#16233F]"
                />
              </div>
            ))}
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
              Simpan Hasil Skrining
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
