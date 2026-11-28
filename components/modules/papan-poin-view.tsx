'use client';

import React, { useMemo, useState } from 'react';
import {
  Award,
  HeartHandshake,
  Plus,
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
  ClassPointAward,
  DemoRole,
  ProgramLevel,
} from '@/lib/types';

interface PapanPoinViewProps {
  demoRole: DemoRole;
  activeBranchId: string;
  branches: Branch[];
  childrenList: Child[];
  pointAwards: ClassPointAward[];
  actorName: string;
  onAddPointAward: (award: ClassPointAward) => void;
}

const VALUE_TAGS: ClassPointAward['valueTag'][] = [
  'Grace & Courtesy',
  'Kemandirian',
  'Kerapian Apparatus',
  'Empati Teman',
  'Fokus Kerja',
];

const PROGRAMS: ProgramLevel[] = ['Toddler', 'Playgroup', 'TK A', 'TK B'];

export function PapanPoinView({
  demoRole,
  activeBranchId,
  branches,
  childrenList,
  pointAwards,
  actorName,
  onAddPointAward,
}: PapanPoinViewProps) {
  const [programFilter, setProgramFilter] = useState<'Semua' | ProgramLevel>('Semua');
  const [createOpen, setCreateOpen] = useState(false);

  const branchChildren = useMemo(
    () =>
      childrenList.filter((c) => {
        if (c.status !== 'Aktif') return false;
        if (activeBranchId !== 'all' && c.branchId !== activeBranchId) return false;
        if (programFilter !== 'Semua' && c.program !== programFilter) return false;
        return true;
      }),
    [childrenList, activeBranchId, programFilter]
  );

  const branchAwards = useMemo(
    () =>
      pointAwards.filter((p) => {
        if (activeBranchId !== 'all' && p.branchId !== activeBranchId) return false;
        if (programFilter === 'Semua') return true;
        const child = childrenList.find((c) => c.id === p.childId);
        return child?.program === programFilter;
      }),
    [pointAwards, activeBranchId, programFilter, childrenList]
  );

  const childTotals = useMemo(() => {
    return branchChildren
      .map((child) => {
        const awards = branchAwards.filter((a) => a.childId === child.id);
        const total = awards.reduce((sum, a) => sum + a.points, 0);
        return { child, total, count: awards.length };
      })
      .sort((a, b) => b.total - a.total || a.child.fullName.localeCompare(b.child.fullName, 'id'));
  }, [branchChildren, branchAwards]);

  const [childId, setChildId] = useState('');
  const [valueTag, setValueTag] = useState<ClassPointAward['valueTag']>('Grace & Courtesy');
  const [points, setPoints] = useState(10);
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState('');

  const canGive = hasPermission(demoRole, PERMISSIONS.ASSESSMENT_MANAGE);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = childId || branchChildren[0]?.id;
    const child = childrenList.find((c) => c.id === targetId);
    if (!child || !reason.trim()) {
      setFormError('Pilih anak dan tuliskan alasan apresiasi perilaku baik.');
      return;
    }
    onAddPointAward({
      id: `pts-${Date.now()}`,
      branchId: child.branchId,
      childId: child.id,
      date: '2026-11-27',
      valueTag,
      points,
      reason: reason.trim(),
      givenBy: actorName,
    });
    setCreateOpen(false);
    setReason('');
    setFormError('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
            Apresiasi Karakter Montessori
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
            Papan Poin & Apresiasi Kebiasaan Baik Kelas
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Beri penguatan positif untuk kemandirian, empati, fokus kerja, dan kerapian apparatus tanpa kompetisi yang menekan anak.
          </p>
        </div>

        {canGive && (
          <button
            type="button"
            onClick={() => {
              if (!childId && branchChildren[0]) setChildId(branchChildren[0].id);
              setCreateOpen(true);
            }}
            className="btn-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white hover:bg-[#102C7A]"
          >
            <Plus className="h-4 w-4" />
            Beri Apresiasi
          </button>
        )}
      </section>

      {/* Class Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setProgramFilter('Semua')}
          className={`min-h-[40px] rounded-xl border px-3.5 text-xs font-semibold ${
            programFilter === 'Semua'
              ? 'border-[#173FAD] bg-[#173FAD] text-white'
              : 'border-[#E6EAF2] bg-white text-[#16233F]'
          }`}
        >
          Semua Kelas
        </button>
        {PROGRAMS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setProgramFilter(p)}
            className={`min-h-[40px] rounded-xl border px-3.5 text-xs font-semibold ${
              programFilter === p
                ? 'border-[#173FAD] bg-[#173FAD] text-white'
                : 'border-[#E6EAF2] bg-white text-[#16233F]'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Per-child Appreciation Summary */}
        <section className="rounded-2xl border border-[#E6EAF2] bg-white p-5 lg:col-span-5">
          <h3 className="font-display text-base font-bold text-[#16233F]">
            Akumulasi Apresiasi Anak
          </h3>
          <p className="mt-1 text-xs text-[#5A6B8A]">
            Total poin apresiasi karakter di kelas aktif.
          </p>

          {childTotals.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={Award}
                title="Belum ada anak pada kelas ini"
                description="Pilih kelas atau cabang lain untuk melihat papan apresiasi."
              />
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {childTotals.map(({ child, total, count }) => (
                <div
                  key={child.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/60 px-3.5 py-3"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <ChildAvatar name={child.fullName} gender={child.gender} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#16233F]">
                        {child.fullName}
                      </p>
                      <p className="text-xs text-[#5A6B8A]">
                        {child.program} · {count} apresiasi
                      </p>
                    </div>
                  </div>
                  <span className="rounded-xl bg-[#BCE9D7]/70 px-3 py-1 font-mono text-sm font-bold text-[#00695F]">
                    +{total}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Awards Log */}
        <section className="rounded-2xl border border-[#E6EAF2] bg-white p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#16233F]">
              Catatan Apresiasi Terbaru
            </h3>
            <span className="text-xs text-[#5A6B8A]">
              {branchAwards.length} catatan
            </span>
          </div>

          {branchAwards.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={HeartHandshake}
                title="Belum ada apresiasi tercatat"
                description="Klik Beri Apresiasi untuk mencatat momen baik anak hari ini."
              />
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {branchAwards.map((aw) => {
                const child = childrenList.find((c) => c.id === aw.childId);
                const branch = branches.find((b) => b.id === aw.branchId);
                return (
                  <article
                    key={aw.id}
                    className="rounded-xl border border-[#E6EAF2] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-bold text-[#16233F]">
                          {child?.fullName || 'Anak'}
                        </span>
                        <StatusChip label={aw.valueTag} tone="teal" />
                      </div>
                      <span className="rounded-lg bg-[#EEF4FF] px-2.5 py-0.5 font-mono text-xs font-bold text-[#173FAD]">
                        +{aw.points} poin
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-[#16233F]">{aw.reason}</p>
                    <p className="mt-2 text-xs text-[#5A6B8A]">
                      {formatShortDate(aw.date)} · {branch?.shortName} · Oleh {aw.givenBy}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Give Appreciation Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Beri Apresiasi Kelas"
        subtitle="Catat tindakan positif spesifik agar anak dan orang tua mengetahui hal baik yang ditumbuhkan."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-[#F2C6C4] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="pts-child" className="block text-xs font-semibold text-[#16233F]">
              Nama Anak
            </label>
            <select
              id="pts-child"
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pts-tag" className="block text-xs font-semibold text-[#16233F]">
                Nilai Karakter Montessori
              </label>
              <select
                id="pts-tag"
                value={valueTag}
                onChange={(e) =>
                  setValueTag(e.target.value as ClassPointAward['valueTag'])
                }
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F]"
              >
                {VALUE_TAGS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pts-val" className="block text-xs font-semibold text-[#16233F]">
                Jumlah Poin
              </label>
              <select
                id="pts-val"
                value={points}
                onChange={(e) => setPoints(Number(e.target.value))}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F]"
              >
                <option value={5}>+5 poin</option>
                <option value={10}>+10 poin</option>
                <option value={15}>+15 poin</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="pts-reason" className="block text-xs font-semibold text-[#16233F]">
              Perilaku Spesifik yang Diapresiasi
            </label>
            <textarea
              id="pts-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Menunggu giliran dengan sabar dan mengembalikan baki air ke rak dalam keadaan kering."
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
              Simpan Apresiasi
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
