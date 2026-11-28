'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  FileText,
  Plus,
  Search,
  UserCheck,
} from 'lucide-react';
import {
  ChildAvatar,
  EmptyState,
  Modal,
  StatusChip,
} from '@/components/ui-primitives';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import { formatShortDate } from '@/lib/utils';
import type {
  AnecdotalNote,
  Branch,
  Child,
  DemoRole,
  PaudAspectName,
} from '@/lib/types';

interface AnekdotalViewProps {
  demoRole: DemoRole;
  activeBranchId: string;
  branches: Branch[];
  childrenList: Child[];
  anecdotalNotes: AnecdotalNote[];
  actorName: string;
  onAddAnecdotal: (note: AnecdotalNote) => void;
}

const PAUD_ASPECTS: PaudAspectName[] = [
  'Nilai Agama & Moral',
  'Fisik-Motorik',
  'Kognitif',
  'Bahasa',
  'Sosial-Emosional',
  'Seni',
];

export function AnekdotalView({
  demoRole,
  activeBranchId,
  branches,
  childrenList,
  anecdotalNotes,
  actorName,
  onAddAnecdotal,
}: AnekdotalViewProps) {
  const [selectedChildFilter, setSelectedChildFilter] = useState<string>('all');
  const [selectedAspectFilter, setSelectedAspectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const branchChildren = useMemo(
    () =>
      childrenList.filter(
        (c) => activeBranchId === 'all' || c.branchId === activeBranchId
      ),
    [childrenList, activeBranchId]
  );

  const [childId, setChildId] = useState<string>('');
  const [date, setDate] = useState('2026-11-27');
  const [context, setContext] = useState('');
  const [observedBehavior, setObservedBehavior] = useState('');
  const [teacherInterpretation, setTeacherInterpretation] = useState('');
  const [paudAspect, setPaudAspect] = useState<PaudAspectName>('Sosial-Emosional');
  const [formError, setFormError] = useState('');

  const canCreate = hasPermission(demoRole, PERMISSIONS.ASSESSMENT_MANAGE);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return anecdotalNotes.filter((note) => {
      if (activeBranchId !== 'all' && note.branchId !== activeBranchId) return false;
      if (selectedChildFilter !== 'all' && note.childId !== selectedChildFilter) return false;
      if (selectedAspectFilter !== 'all' && note.paudAspect !== selectedAspectFilter) return false;
      if (!q) return true;
      const child = childrenList.find((c) => c.id === note.childId);
      return (
        note.context.toLowerCase().includes(q) ||
        note.observedBehavior.toLowerCase().includes(q) ||
        note.teacherInterpretation.toLowerCase().includes(q) ||
        (child?.fullName.toLowerCase().includes(q) ?? false)
      );
    });
  }, [
    anecdotalNotes,
    activeBranchId,
    selectedChildFilter,
    selectedAspectFilter,
    searchQuery,
    childrenList,
  ]);

  const handleOpenCreate = () => {
    if (!childId && branchChildren[0]) {
      setChildId(branchChildren[0].id);
    }
    setFormError('');
    setCreateOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetChildId = childId || branchChildren[0]?.id;
    const targetChild = childrenList.find((c) => c.id === targetChildId);
    if (!targetChild) {
      setFormError('Pilih anak terlebih dahulu.');
      return;
    }
    if (!context.trim() || !observedBehavior.trim()) {
      setFormError('Konteks aktivitas dan perilaku teramati wajib diisi.');
      return;
    }

    const newNote: AnecdotalNote = {
      id: `an-${Date.now()}`,
      branchId: targetChild.branchId,
      childId: targetChild.id,
      date,
      context: context.trim(),
      observedBehavior: observedBehavior.trim(),
      teacherInterpretation:
        teacherInterpretation.trim() ||
        'Perilaku teramati menjadi bahan lanjutan penyusunan rapor berkala dan dukungan kelas.',
      paudAspect,
      authorName: actorName,
    };

    onAddAnecdotal(newNote);
    setCreateOpen(false);
    setContext('');
    setObservedBehavior('');
    setTeacherInterpretation('');
    setFormError('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
            Observasi Perkembangan Anak
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
            Catatan Anekdotal Terstruktur
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Rekam momen belajar objektif per anak (konteks, perilaku teramati, dan interpretasi guru) sebagai bukti penyusunan Rapor.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={handleOpenCreate}
            className="btn-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white hover:bg-[#102C7A]"
          >
            <Plus className="h-4 w-4" />
            Tulis Catatan Anekdotal
          </button>
        )}
      </section>

      {/* Filters */}
      <section className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E6EAF2] bg-white p-4 md:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6B8A]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Cari catatan anekdotal"
            placeholder="Cari anak, konteks, atau perilaku..."
            className="h-11 w-full rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/60 pl-9 pr-3 text-sm text-[#16233F] placeholder:text-[#5A6B8A] focus:border-[#173FAD] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="anek-child-filter" className="sr-only">
            Filter berdasarkan anak
          </label>
          <select
            id="anek-child-filter"
            value={selectedChildFilter}
            onChange={(e) => setSelectedChildFilter(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm font-medium text-[#16233F] focus:border-[#173FAD] focus:outline-none"
          >
            <option value="all">Semua Anak ({branchChildren.length})</option>
            {branchChildren.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName} ({c.program})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="anek-aspect-filter" className="sr-only">
            Filter berdasarkan aspek PAUD
          </label>
          <select
            id="anek-aspect-filter"
            value={selectedAspectFilter}
            onChange={(e) => setSelectedAspectFilter(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm font-medium text-[#16233F] focus:border-[#173FAD] focus:outline-none"
          >
            <option value="all">Semua Aspek PAUD</option>
            {PAUD_ASPECTS.map((asp) => (
              <option key={asp} value={asp}>
                {asp}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Notes Feed */}
      {filteredNotes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Belum ada catatan anekdotal di filter ini"
          description="Catat observasi perilaku spontan anak saat masa kerja Montessori agar guru memiliki bahan autentik untuk rapor berkala."
          action={
            canCreate ? (
              <button
                type="button"
                onClick={handleOpenCreate}
                className="btn-press inline-flex min-h-[44px] items-center rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white"
              >
                Tulis Catatan Pertama
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredNotes.map((note) => {
            const child = childrenList.find((c) => c.id === note.childId);
            const branch = branches.find((b) => b.id === note.branchId);
            return (
              <article
                key={note.id}
                className="rounded-2xl border border-[#E6EAF2] bg-white p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-center gap-3">
                    <ChildAvatar
                      name={child?.fullName || 'Anak'}
                      gender={child?.gender || 'P'}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-bold text-[#16233F]">
                          {child?.fullName || 'Data Anak'}
                        </h3>
                        {child && <StatusChip label={child.program} tone="blue" />}
                        <StatusChip label={note.paudAspect} tone="teal" />
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#5A6B8A]">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatShortDate(note.date)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <UserCheck className="h-3.5 w-3.5" />
                          {note.authorName}
                        </span>
                        {branch && <span>{branch.shortName}</span>}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
                  <div className="rounded-xl bg-[#FFF9F0] p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5A6B8A]">
                      Konteks Aktivitas
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#16233F]">
                      {note.context}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#E6EAF2] bg-white p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#173FAD]">
                      Perilaku Teramati (Faktual)
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#16233F]">
                      {note.observedBehavior}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#BCE9D7] bg-[#F4FBF8] p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#00695F]">
                      Interpretasi & Tindak Lanjut Guru
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#16233F]">
                      {note.teacherInterpretation}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tulis Catatan Anekdotal Baru"
        subtitle="Tersimpan ke Cloud Firestore dan otomatis terhubung ke Rapor serta profil anak."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-[#F2C6C4] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="anek-child" className="block text-xs font-semibold text-[#16233F]">
                Nama Anak
              </label>
              <select
                id="anek-child"
                value={childId || branchChildren[0]?.id || ''}
                onChange={(e) => setChildId(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
              >
                {branchChildren.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} ({c.program})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="anek-date" className="block text-xs font-semibold text-[#16233F]">
                Tanggal Observasi
              </label>
              <input
                id="anek-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="anek-context" className="block text-xs font-semibold text-[#16233F]">
                Konteks Aktivitas
              </label>
              <input
                id="anek-context"
                type="text"
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="Contoh: Masa Kerja Pagi · Area Sensorial"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="anek-aspect" className="block text-xs font-semibold text-[#16233F]">
                Aspek PAUD
              </label>
              <select
                id="anek-aspect"
                value={paudAspect}
                onChange={(e) => setPaudAspect(e.target.value as PaudAspectName)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
              >
                {PAUD_ASPECTS.map((asp) => (
                  <option key={asp} value={asp}>
                    {asp}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="anek-behavior" className="block text-xs font-semibold text-[#16233F]">
              Perilaku Teramati (Objektif)
            </label>
            <textarea
              id="anek-behavior"
              rows={3}
              value={observedBehavior}
              onChange={(e) => setObservedBehavior(e.target.value)}
              placeholder="Tuliskan apa yang benar-benar dilakukan dan diucapkan anak tanpa label penilaian..."
              className="mt-1.5 w-full rounded-xl border border-[#E6EAF2] p-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="anek-interp" className="block text-xs font-semibold text-[#16233F]">
              Interpretasi & Dukungan Guru
            </label>
            <textarea
              id="anek-interp"
              rows={2}
              value={teacherInterpretation}
              onChange={(e) => setTeacherInterpretation(e.target.value)}
              placeholder="Apa maknanya bagi tahap perkembangan anak dan langkah lanjutan di kelas?"
              className="mt-1.5 w-full rounded-xl border border-[#E6EAF2] p-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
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
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl bg-[#173FAD] px-5 text-sm font-semibold text-white hover:bg-[#102C7A]"
            >
              Simpan Catatan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
