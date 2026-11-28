'use client';

import React, { useMemo, useState } from 'react';
import {
  BookOpenCheck,
  MessageSquarePlus,
  Plus,
} from 'lucide-react';
import { EmptyState, Modal, StatusChip } from '@/components/ui-primitives';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import { formatShortDate } from '@/lib/utils';
import type {
  Branch,
  DemoRole,
  ProgramLevel,
  StaffMember,
  TeacherReflection,
} from '@/lib/types';

interface RefleksiViewProps {
  demoRole: DemoRole;
  activeBranchId: string;
  branches: Branch[];
  staffList: StaffMember[];
  reflections: TeacherReflection[];
  actorName: string;
  onSaveReflection: (reflection: TeacherReflection, message: string) => void;
}

const PROGRAMS: ProgramLevel[] = ['Toddler', 'Playgroup', 'TK A', 'TK B'];

export function RefleksiView({
  demoRole,
  activeBranchId,
  branches,
  staffList,
  reflections,
  actorName,
  onSaveReflection,
}: RefleksiViewProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [coachingTarget, setCoachingTarget] = useState<TeacherReflection | null>(null);
  const [coachingText, setCoachingText] = useState('');

  const [program, setProgram] = useState<ProgramLevel>('Playgroup');
  const [periodLabel, setPeriodLabel] = useState('Pekan 4 · November 2026');
  const [wentWell, setWentWell] = useState('');
  const [classChallenge, setClassChallenge] = useState('');
  const [environmentAdjustment, setEnvironmentAdjustment] = useState('');
  const [nextPlan, setNextPlan] = useState('');
  const [formError, setFormError] = useState('');

  const canWrite = hasPermission(demoRole, PERMISSIONS.ASSESSMENT_MANAGE);
  const canCoach = hasPermission(demoRole, PERMISSIONS.DAILY_REPORTS_APPROVE);

  const branchReflections = useMemo(
    () =>
      reflections.filter(
        (r) => activeBranchId === 'all' || r.branchId === activeBranchId
      ),
    [reflections, activeBranchId]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wentWell.trim() || !classChallenge.trim()) {
      setFormError('Hal yang berjalan baik dan tantangan kelas wajib diisi.');
      return;
    }
    const matchedStaff =
      staffList.find((s) => s.name === actorName) || staffList[0];
    const targetBranch =
      activeBranchId === 'all'
        ? matchedStaff?.branchId || branches[0]?.id || 'cabang-malang'
        : activeBranchId;

    onSaveReflection(
      {
        id: `ref-${Date.now()}`,
        branchId: targetBranch,
        staffId: matchedStaff?.id || 'staf-3',
        teacherName: actorName,
        program,
        periodLabel: periodLabel.trim() || 'Pekan 4 · November 2026',
        date: '2026-11-27',
        wentWell: wentWell.trim(),
        classChallenge: classChallenge.trim(),
        environmentAdjustment:
          environmentAdjustment.trim() ||
          'Menata ulang rak apparatus sesuai tinggi jangkauan anak.',
        nextPlan:
          nextPlan.trim() ||
          'Melanjutkan observasi individu dan sinkronisasi catatan anekdotal.',
      },
      'Refleksi guru berkala berhasil disimpan.'
    );
    setCreateOpen(false);
    setWentWell('');
    setClassChallenge('');
    setEnvironmentAdjustment('');
    setNextPlan('');
    setFormError('');
  };

  const handleSaveCoaching = (e: React.FormEvent) => {
    e.preventDefault();
    if (!coachingTarget || !coachingText.trim()) return;
    onSaveReflection(
      {
        ...coachingTarget,
        principalFeedback: `${coachingText.trim()} (${actorName})`,
      },
      `Catatan pembinaan untuk ${coachingTarget.teacherName} berhasil disimpan.`
    );
    setCoachingTarget(null);
    setCoachingText('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
            Pengembangan Praktik Montessori
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
            Refleksi Guru Berkala & Pembinaan Kepala Sekolah
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Ruang refleksi rutin fasilitator mengenai dinamika kelas, penyesuaian lingkungan belajar (prepared environment), dan rencana pekan berikutnya.
          </p>
        </div>

        {canWrite && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="btn-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white hover:bg-[#102C7A]"
          >
            <Plus className="h-4 w-4" />
            Tulis Refleksi Mingguan
          </button>
        )}
      </section>

      {/* Reflections Feed */}
      {branchReflections.length === 0 ? (
        <EmptyState
          icon={BookOpenCheck}
          title="Belum ada refleksi guru di cabang aktif"
          description="Mulai kebiasaan refleksi mingguan untuk mengevaluasi kesiapan kelas dan dukungan bagi setiap anak."
        />
      ) : (
        <div className="space-y-4">
          {branchReflections.map((ref) => {
            const branch = branches.find((b) => b.id === ref.branchId);
            return (
              <article
                key={ref.id}
                className="rounded-2xl border border-[#E6EAF2] bg-white p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-[#16233F]">
                        {ref.teacherName}
                      </h3>
                      <StatusChip label={ref.program} tone="blue" />
                      <StatusChip label={ref.periodLabel} tone="teal" />
                    </div>
                    <p className="mt-1 text-xs text-[#5A6B8A]">
                      {branch?.shortName} · {formatShortDate(ref.date)}
                    </p>
                  </div>

                  {canCoach && (
                    <button
                      type="button"
                      onClick={() => {
                        setCoachingTarget(ref);
                        setCoachingText(ref.principalFeedback || '');
                      }}
                      className="btn-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E6EAF2] bg-white px-3.5 text-xs font-semibold text-[#173FAD] hover:bg-[#F4F8FD]"
                    >
                      <MessageSquarePlus className="h-4 w-4" />
                      {ref.principalFeedback ? 'Ubah Umpan Balik' : 'Beri Umpan Balik'}
                    </button>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-xl bg-[#F4FBF8] p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#00695F]">
                      Yang Berjalan Baik
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#16233F]">
                      {ref.wentWell}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FFF9F0] p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#92400E]">
                      Tantangan Kelas
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#16233F]">
                      {ref.classChallenge}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E6EAF2] p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#173FAD]">
                      Penyesuaian Lingkungan Belajar
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#16233F]">
                      {ref.environmentAdjustment}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E6EAF2] p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5A6B8A]">
                      Rencana Pekan Berikutnya
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#16233F]">
                      {ref.nextPlan}
                    </p>
                  </div>
                </div>

                {ref.principalFeedback && (
                  <div className="mt-4 rounded-xl border border-[#173FAD]/20 bg-[#EEF4FF] p-3.5 text-xs">
                    <p className="font-semibold text-[#173FAD]">
                      Catatan Pembinaan Kepala Sekolah / Koordinator
                    </p>
                    <p className="mt-1 leading-relaxed text-[#16233F]">
                      {ref.principalFeedback}
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Create Reflection Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tulis Refleksi Guru Berkala"
        subtitle={`Penulis: ${actorName}`}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-[#F2C6C4] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ref-prog" className="block text-xs font-semibold text-[#16233F]">
                Kelas / Program
              </label>
              <select
                id="ref-prog"
                value={program}
                onChange={(e) => setProgram(e.target.value as ProgramLevel)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F]"
              >
                {PROGRAMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ref-period" className="block text-xs font-semibold text-[#16233F]">
                Periode Refleksi
              </label>
              <input
                id="ref-period"
                type="text"
                value={periodLabel}
                onChange={(e) => setPeriodLabel(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ref-well" className="block text-xs font-semibold text-[#16233F]">
              Apa yang berjalan baik pekan ini?
            </label>
            <textarea
              id="ref-well"
              rows={2}
              value={wentWell}
              onChange={(e) => setWentWell(e.target.value)}
              placeholder="Contoh: Anak-anak lebih tenang saat transisi menuju kerja mandiri..."
              className="mt-1.5 w-full rounded-xl border border-[#E6EAF2] p-3 text-sm text-[#16233F]"
            />
          </div>

          <div>
            <label htmlFor="ref-chal" className="block text-xs font-semibold text-[#16233F]">
              Tantangan yang dihadapi di kelas
            </label>
            <textarea
              id="ref-chal"
              rows={2}
              value={classChallenge}
              onChange={(e) => setClassChallenge(e.target.value)}
              placeholder="Contoh: Antrean di rak Practical Life terlalu padat pada 15 menit awal..."
              className="mt-1.5 w-full rounded-xl border border-[#E6EAF2] p-3 text-sm text-[#16233F]"
            />
          </div>

          <div>
            <label htmlFor="ref-env" className="block text-xs font-semibold text-[#16233F]">
              Penyesuaian Lingkungan Belajar (Prepared Environment)
            </label>
            <textarea
              id="ref-env"
              rows={2}
              value={environmentAdjustment}
              onChange={(e) => setEnvironmentAdjustment(e.target.value)}
              placeholder="Perubahan rak, apparatus, atau alur ruang yang akan diterapkan..."
              className="mt-1.5 w-full rounded-xl border border-[#E6EAF2] p-3 text-sm text-[#16233F]"
            />
          </div>

          <div>
            <label htmlFor="ref-plan" className="block text-xs font-semibold text-[#16233F]">
              Rencana Fokus Pekan Depan
            </label>
            <textarea
              id="ref-plan"
              rows={2}
              value={nextPlan}
              onChange={(e) => setNextPlan(e.target.value)}
              placeholder="Target presentasi materi atau observasi anak pekan berikutnya..."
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
              Simpan Refleksi
            </button>
          </div>
        </form>
      </Modal>

      {/* Principal Coaching Modal */}
      <Modal
        open={Boolean(coachingTarget)}
        onClose={() => setCoachingTarget(null)}
        title="Umpan Balik Pembinaan"
        subtitle={
          coachingTarget
            ? `${coachingTarget.teacherName} · ${coachingTarget.program}`
            : undefined
        }
      >
        <form onSubmit={handleSaveCoaching} className="space-y-4">
          <div>
            <label htmlFor="coach-note" className="block text-xs font-semibold text-[#16233F]">
              Catatan Pembinaan & Dukungan
            </label>
            <textarea
              id="coach-note"
              rows={4}
              value={coachingText}
              onChange={(e) => setCoachingText(e.target.value)}
              placeholder="Tuliskan apresiasi dan saran konkret untuk mendukung kelas pekan depan..."
              className="mt-1.5 w-full rounded-xl border border-[#E6EAF2] p-3 text-sm text-[#16233F]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCoachingTarget(null)}
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl border border-[#E6EAF2] px-4 text-sm font-semibold text-[#16233F]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl bg-[#008F83] px-5 text-sm font-semibold text-white"
            >
              Simpan Umpan Balik
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
