'use client';

import React, { useMemo, useState } from 'react';
import {
  Compass,
  Lightbulb,
  Plus,
  Search,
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
  Branch,
  Child,
  DemoRole,
  MontessoriArea,
  TalentObservation,
} from '@/lib/types';

interface MinatBakatViewProps {
  demoRole: DemoRole;
  activeBranchId: string;
  branches: Branch[];
  childrenList: Child[];
  observations: TalentObservation[];
  actorName: string;
  onAddObservation: (obs: TalentObservation) => void;
}

const INTEREST_CATEGORIES: TalentObservation['interestCategory'][] = [
  'Konstruksi & Logika',
  'Bahasa & Cerita',
  'Alam & Kepedulian',
  'Musik & Gerak',
  'Seni Rupa & Sensorik',
  'Kepemimpinan Sosial',
];

const MONTESSORI_AREAS: MontessoriArea[] = [
  'Practical Life',
  'Sensorial',
  'Bahasa',
  'Matematika',
  'Budaya dan Alam',
];

export function MinatBakatView({
  demoRole,
  activeBranchId,
  branches,
  childrenList,
  observations,
  actorName,
  onAddObservation,
}: MinatBakatViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const branchChildren = useMemo(
    () =>
      childrenList.filter(
        (c) => activeBranchId === 'all' || c.branchId === activeBranchId
      ),
    [childrenList, activeBranchId]
  );

  const [childId, setChildId] = useState('');
  const [date, setDate] = useState('2026-11-27');
  const [dominantArea, setDominantArea] = useState<MontessoriArea>('Sensorial');
  const [interestCategory, setInterestCategory] =
    useState<TalentObservation['interestCategory']>('Konstruksi & Logika');
  const [chosenApparatus, setChosenApparatus] = useState('');
  const [evidence, setEvidence] = useState('');
  const [supportSuggestion, setSupportSuggestion] = useState('');
  const [formError, setFormError] = useState('');

  const canCreate = hasPermission(demoRole, PERMISSIONS.ASSESSMENT_MANAGE);

  const branchObservations = useMemo(
    () =>
      observations.filter(
        (o) => activeBranchId === 'all' || o.branchId === activeBranchId
      ),
    [observations, activeBranchId]
  );

  const filteredObservations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return branchObservations.filter((obs) => {
      if (selectedCategory !== 'all' && obs.interestCategory !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const child = childrenList.find((c) => c.id === obs.childId);
      return (
        obs.chosenApparatus.toLowerCase().includes(q) ||
        obs.evidence.toLowerCase().includes(q) ||
        obs.interestCategory.toLowerCase().includes(q) ||
        (child?.fullName.toLowerCase().includes(q) ?? false)
      );
    });
  }, [branchObservations, selectedCategory, searchQuery, childrenList]);

  const categoryCounts = useMemo(() => {
    return INTEREST_CATEGORIES.map((cat) => ({
      category: cat,
      count: branchObservations.filter((o) => o.interestCategory === cat).length,
    })).sort((a, b) => b.count - a.count);
  }, [branchObservations]);

  const handleOpenCreate = () => {
    if (!childId && branchChildren[0]) {
      setChildId(branchChildren[0].id);
    }
    setFormError('');
    setCreateOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = childId || branchChildren[0]?.id;
    const child = childrenList.find((c) => c.id === targetId);
    if (!child) {
      setFormError('Pilih anak terlebih dahulu.');
      return;
    }
    if (!chosenApparatus.trim() || !evidence.trim()) {
      setFormError('Apparatus pilihan anak dan bukti observasi wajib diisi.');
      return;
    }
    onAddObservation({
      id: `tal-${Date.now()}`,
      branchId: child.branchId,
      childId: child.id,
      date,
      dominantArea,
      interestCategory,
      chosenApparatus: chosenApparatus.trim(),
      evidence: evidence.trim(),
      supportSuggestion:
        supportSuggestion.trim() ||
        'Sediakan variasi ekstensi apparatus di area yang sama pada siklus belajar berikutnya.',
      observerName: actorName,
    });
    setCreateOpen(false);
    setChosenApparatus('');
    setEvidence('');
    setSupportSuggestion('');
    setFormError('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
            Pemetaan Kecenderungan Alami Anak
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
            Observasi Minat & Bakat dari Pilihan Kerja Montessori
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Catat pilihan apparatus berulang, kedalaman konsentrasi, dan rekomendasi dukungan kelas serta rumah.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={handleOpenCreate}
            className="btn-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white hover:bg-[#102C7A]"
          >
            <Plus className="h-4 w-4" />
            Catat Minat & Bakat
          </button>
        )}
      </section>

      {/* Distribution Summary */}
      <section className="rounded-2xl border border-[#E6EAF2] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-[#16233F]">
            Kecenderungan minat apa yang paling sering muncul di cabang aktif?
          </h3>
          <span className="text-xs text-[#5A6B8A]">
            Total {branchObservations.length} catatan observasi
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categoryCounts.map(({ category, count }) => {
            const pct =
              branchObservations.length > 0
                ? Math.round((count / branchObservations.length) * 100)
                : 0;
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() =>
                  setSelectedCategory((prev) => (prev === category ? 'all' : category))
                }
                className={`btn-press rounded-xl border p-3.5 text-left transition-colors ${
                  active
                    ? 'border-[#173FAD] bg-[#EEF4FF]'
                    : 'border-[#E6EAF2] bg-[#FFF9F0]/60 hover:border-[#BCE9D7]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#16233F]">
                  <span>{category}</span>
                  <span className="font-mono text-[#173FAD]">
                    {count} anak ({pct}%)
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E6EAF2]">
                  <div
                    className="h-full rounded-full bg-[#008F83]"
                    style={{ width: `${Math.max(pct, count > 0 ? 12 : 0)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Search Bar */}
      <section className="flex flex-col gap-3 rounded-2xl border border-[#E6EAF2] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6B8A]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Cari observasi minat bakat"
            placeholder="Cari nama anak, apparatus, atau kategori minat..."
            className="h-11 w-full rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/60 pl-9 pr-3 text-sm text-[#16233F] placeholder:text-[#5A6B8A] focus:border-[#173FAD] focus:bg-white focus:outline-none"
          />
        </div>
        {selectedCategory !== 'all' && (
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className="btn-press inline-flex min-h-[44px] items-center rounded-xl border border-[#E6EAF2] px-4 text-xs font-semibold text-[#173FAD]"
          >
            Reset Filter: {selectedCategory}
          </button>
        )}
      </section>

      {/* Observation Cards */}
      {filteredObservations.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="Belum ada catatan minat & bakat pada filter ini"
          description="Catat kecenderungan pilihan kerja Montessori anak agar guru dan orang tua dapat memberi stimulasi lanjutan yang tepat."
          action={
            canCreate ? (
              <button
                type="button"
                onClick={handleOpenCreate}
                className="btn-press inline-flex min-h-[44px] items-center rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white"
              >
                Catat Observasi Pertama
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredObservations.map((obs) => {
            const child = childrenList.find((c) => c.id === obs.childId);
            const branch = branches.find((b) => b.id === obs.branchId);
            return (
              <article
                key={obs.id}
                className="rounded-2xl border border-[#E6EAF2] bg-white p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <ChildAvatar
                      name={child?.fullName || 'Anak'}
                      gender={child?.gender || 'P'}
                    />
                    <div>
                      <h3 className="font-display text-base font-bold text-[#16233F]">
                        {child?.fullName || 'Siswa'}
                      </h3>
                      <p className="text-xs text-[#5A6B8A]">
                        {child?.program} · {branch?.shortName} · {formatShortDate(obs.date)}
                      </p>
                    </div>
                  </div>
                  <StatusChip label={obs.interestCategory} tone="blue" />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <StatusChip label={`Area: ${obs.dominantArea}`} tone="teal" />
                  <StatusChip label={`Apparatus: ${obs.chosenApparatus}`} tone="neutral" />
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#16233F]">
                  {obs.evidence}
                </p>

                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#BCE9D7] bg-[#F4FBF8] p-3.5 text-xs">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#008F83]" />
                  <div>
                    <p className="font-semibold text-[#00695F]">Rekomendasi Dukungan</p>
                    <p className="mt-0.5 leading-relaxed text-[#16233F]">
                      {obs.supportSuggestion}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-xs text-[#5A6B8A]">
                  Dicatat oleh {obs.observerName}
                </p>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Catat Observasi Minat & Bakat"
        subtitle="Dokumentasikan pilihan aktivitas yang memicu konsentrasi mendalam pada anak."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-[#F2C6C4] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="tal-child" className="block text-xs font-semibold text-[#16233F]">
                Nama Anak
              </label>
              <select
                id="tal-child"
                value={childId || branchChildren[0]?.id || ''}
                onChange={(e) => setChildId(e.target.value)}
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
              <label htmlFor="tal-date" className="block text-xs font-semibold text-[#16233F]">
                Tanggal
              </label>
              <input
                id="tal-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="tal-area" className="block text-xs font-semibold text-[#16233F]">
                Area Montessori Dominan
              </label>
              <select
                id="tal-area"
                value={dominantArea}
                onChange={(e) => setDominantArea(e.target.value as MontessoriArea)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F]"
              >
                {MONTESSORI_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tal-cat" className="block text-xs font-semibold text-[#16233F]">
                Kategori Minat
              </label>
              <select
                id="tal-cat"
                value={interestCategory}
                onChange={(e) =>
                  setInterestCategory(e.target.value as TalentObservation['interestCategory'])
                }
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F]"
              >
                {INTEREST_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="tal-apparatus" className="block text-xs font-semibold text-[#16233F]">
              Apparatus / Aktivitas Pilihan Anak
            </label>
            <input
              id="tal-apparatus"
              type="text"
              value={chosenApparatus}
              onChange={(e) => setChosenApparatus(e.target.value)}
              placeholder="Contoh: Kotak Bunyi & Lonceng Montessori"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
            />
          </div>

          <div>
            <label htmlFor="tal-evidence" className="block text-xs font-semibold text-[#16233F]">
              Bukti Observasi
            </label>
            <textarea
              id="tal-evidence"
              rows={3}
              value={evidence}
              onChange={(e) => setEvidence(e.target.value)}
              placeholder="Ceritakan pengulangan aktivitas, durasi fokus, atau inisiatif anak..."
              className="mt-1.5 w-full rounded-xl border border-[#E6EAF2] p-3 text-sm text-[#16233F]"
            />
          </div>

          <div>
            <label htmlFor="tal-support" className="block text-xs font-semibold text-[#16233F]">
              Saran Dukungan di Kelas / Rumah
            </label>
            <textarea
              id="tal-support"
              rows={2}
              value={supportSuggestion}
              onChange={(e) => setSupportSuggestion(e.target.value)}
              placeholder="Contoh: Sediakan alat musik ritmis sederhana di rumah..."
              className="mt-1.5 w-full rounded-xl border border-[#E6EAF2] p-3 text-sm text-[#16233F]"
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
              Simpan Observasi
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
