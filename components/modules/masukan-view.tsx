'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Inbox,
  Plus,
} from 'lucide-react';
import { EmptyState, Modal, StatusChip } from '@/components/ui-primitives';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import { cn, formatShortDate } from '@/lib/utils';
import type {
  Branch,
  Child,
  DemoRole,
  FeedbackStatus,
  ParentFeedback,
} from '@/lib/types';

interface MasukanViewProps {
  demoRole: DemoRole;
  activeBranchId: string;
  branches: Branch[];
  childrenList: Child[];
  feedbacks: ParentFeedback[];
  actorName: string;
  onSaveFeedback: (fb: ParentFeedback, message: string) => void;
}

const STATUSES: FeedbackStatus[] = [
  'Baru',
  'Ditinjau',
  'Ditindaklanjuti',
  'Selesai',
];

const CATEGORIES: ParentFeedback['category'][] = [
  'Akademik',
  'Fasilitas',
  'Camilan & Alergi',
  'Komunikasi',
  'Administrasi',
];

function getStatusTone(status: FeedbackStatus) {
  if (status === 'Selesai') return 'teal' as const;
  if (status === 'Ditindaklanjuti') return 'blue' as const;
  if (status === 'Ditinjau') return 'amber' as const;
  return 'red' as const;
}

export function MasukanView({
  demoRole,
  activeBranchId,
  branches,
  childrenList,
  feedbacks,
  actorName,
  onSaveFeedback,
}: MasukanViewProps) {
  const [statusFilter, setStatusFilter] = useState<'Semua' | FeedbackStatus>('Semua');
  const [createOpen, setCreateOpen] = useState(false);
  const [editingFb, setEditingFb] = useState<ParentFeedback | null>(null);
  const [editStatus, setEditStatus] = useState<FeedbackStatus>('Ditinjau');
  const [editNote, setEditNote] = useState('');

  const branchChildren = useMemo(
    () =>
      childrenList.filter(
        (c) => activeBranchId === 'all' || c.branchId === activeBranchId
      ),
    [childrenList, activeBranchId]
  );

  // Create form state
  const [childId, setChildId] = useState('');
  const [category, setCategory] = useState<ParentFeedback['category']>('Akademik');
  const [priority, setPriority] = useState<ParentFeedback['priority']>('Sedang');
  const [messageText, setMessageText] = useState('');
  const [formError, setFormError] = useState('');

  const canHandle = hasPermission(demoRole, PERMISSIONS.COMMS_MANAGE);

  const branchFeedbacks = useMemo(
    () =>
      feedbacks.filter((f) => {
        if (activeBranchId !== 'all' && f.branchId !== activeBranchId) return false;
        if (statusFilter !== 'Semua' && f.status !== statusFilter) return false;
        return true;
      }),
    [feedbacks, activeBranchId, statusFilter]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = childId || branchChildren[0]?.id;
    const child = childrenList.find((c) => c.id === targetId);
    if (!child || !messageText.trim()) {
      setFormError('Pilih anak dan tuliskan isi masukan orang tua.');
      return;
    }
    const created: ParentFeedback = {
      id: `fb-${Date.now()}`,
      branchId: child.branchId,
      childId: child.id,
      parentName: child.guardian.name,
      date: '2026-11-27',
      category,
      priority,
      message: messageText.trim(),
      status: 'Baru',
    };
    onSaveFeedback(created, `Masukan baru dari ${child.guardian.name} tercatat.`);
    setCreateOpen(false);
    setMessageText('');
    setFormError('');
  };

  const handleOpenFollowUp = (fb: ParentFeedback) => {
    setEditingFb(fb);
    setEditStatus(fb.status === 'Baru' ? 'Ditinjau' : fb.status);
    setEditNote(fb.followUpNote || '');
  };

  const handleSaveFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFb) return;
    onSaveFeedback(
      {
        ...editingFb,
        status: editStatus,
        followUpNote: editNote.trim(),
        handlerName: actorName,
      },
      `Status masukan ${editingFb.parentName} diperbarui menjadi ${editStatus}.`
    );
    setEditingFb(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
            Suara Orang Tua & Perbaikan Layanan
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
            Masukan Orang Tua & Status Tindak Lanjut
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Catat saran, apresiasi, maupun keluhan wali murid dan pastikan setiap masukan memiliki penanggung jawab hingga selesai.
          </p>
        </div>

        {canHandle && (
          <button
            type="button"
            onClick={() => {
              if (!childId && branchChildren[0]) setChildId(branchChildren[0].id);
              setCreateOpen(true);
            }}
            className="btn-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white hover:bg-[#102C7A]"
          >
            <Plus className="h-4 w-4" />
            Catat Masukan Baru
          </button>
        )}
      </section>

      {/* Status Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter('Semua')}
          className={cn(
            'min-h-[40px] rounded-xl border px-3.5 text-xs font-semibold',
            statusFilter === 'Semua'
              ? 'border-[#173FAD] bg-[#173FAD] text-white'
              : 'border-[#E6EAF2] bg-white text-[#16233F]'
          )}
        >
          Semua Status
        </button>
        {STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={cn(
              'min-h-[40px] rounded-xl border px-3.5 text-xs font-semibold',
              statusFilter === st
                ? 'border-[#173FAD] bg-[#173FAD] text-white'
                : 'border-[#E6EAF2] bg-white text-[#16233F]'
            )}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Feedback Cards */}
      {branchFeedbacks.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="Tidak ada masukan pada filter ini"
          description="Semua masukan orang tua yang tercatat pada cabang aktif akan tampil di sini bersama status tindak lanjutnya."
        />
      ) : (
        <div className="space-y-4">
          {branchFeedbacks.map((fb) => {
            const child = childrenList.find((c) => c.id === fb.childId);
            const branch = branches.find((b) => b.id === fb.branchId);
            return (
              <article
                key={fb.id}
                className="rounded-2xl border border-[#E6EAF2] bg-white p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusChip label={fb.status} tone={getStatusTone(fb.status)} />
                      <StatusChip label={fb.category} tone="blue" />
                      <StatusChip
                        label={`Prioritas ${fb.priority}`}
                        tone={
                          fb.priority === 'Tinggi'
                            ? 'red'
                            : fb.priority === 'Sedang'
                            ? 'amber'
                            : 'neutral'
                        }
                      />
                    </div>
                    <h3 className="mt-2 font-display text-base font-bold text-[#16233F]">
                      {fb.parentName}
                      {child ? ` · Wali ${child.fullName} (${child.program})` : ''}
                    </h3>
                    <p className="text-xs text-[#5A6B8A]">
                      {branch?.shortName} · {formatShortDate(fb.date)}
                    </p>
                  </div>

                  {canHandle && (
                    <button
                      type="button"
                      onClick={() => handleOpenFollowUp(fb)}
                      className="btn-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[#E6EAF2] bg-white px-4 text-xs font-semibold text-[#173FAD] hover:border-[#173FAD] hover:bg-[#F4F8FD]"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Perbarui Tindak Lanjut
                    </button>
                  )}
                </div>

                <p className="mt-3 rounded-xl bg-[#FFF9F0] p-3.5 text-sm leading-relaxed text-[#16233F]">
                  {fb.message}
                </p>

                {fb.followUpNote && (
                  <div className="mt-3 rounded-xl border border-[#BCE9D7] bg-[#F4FBF8] p-3.5 text-xs">
                    <p className="font-semibold text-[#00695F]">
                      Catatan Tindak Lanjut · {fb.handlerName || 'Staf Cabang'}
                    </p>
                    <p className="mt-1 text-[#16233F]">{fb.followUpNote}</p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Create Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Catat Masukan Orang Tua"
        subtitle="Setiap masukan tercatat ke cabang terkait dan siap dipantau sampai tuntas."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-[#F2C6C4] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="fb-child" className="block text-xs font-semibold text-[#16233F]">
              Wali Murid / Anak
            </label>
            <select
              id="fb-child"
              value={childId || branchChildren[0]?.id || ''}
              onChange={(e) => setChildId(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F]"
            >
              {branchChildren.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.guardian.name} (Wali {c.fullName})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="fb-cat" className="block text-xs font-semibold text-[#16233F]">
                Kategori
              </label>
              <select
                id="fb-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ParentFeedback['category'])}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="fb-prio" className="block text-xs font-semibold text-[#16233F]">
                Prioritas
              </label>
              <select
                id="fb-prio"
                value={priority}
                onChange={(e) => setPriority(e.target.value as ParentFeedback['priority'])}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F]"
              >
                <option value="Tinggi">Tinggi</option>
                <option value="Sedang">Sedang</option>
                <option value="Rendah">Rendah</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="fb-msg" className="block text-xs font-semibold text-[#16233F]">
              Isi Masukan
            </label>
            <textarea
              id="fb-msg"
              rows={4}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Tuliskan detail masukan, saran, atau kendala yang disampaikan orang tua..."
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
              Simpan Masukan
            </button>
          </div>
        </form>
      </Modal>

      {/* Follow-up Modal */}
      <Modal
        open={Boolean(editingFb)}
        onClose={() => setEditingFb(null)}
        title="Perbarui Tindak Lanjut Masukan"
        subtitle={editingFb ? `Dari ${editingFb.parentName}` : undefined}
      >
        <form onSubmit={handleSaveFollowUp} className="space-y-4">
          <div>
            <label htmlFor="fb-edit-status" className="block text-xs font-semibold text-[#16233F]">
              Status Tindak Lanjut
            </label>
            <select
              id="fb-edit-status"
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value as FeedbackStatus)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F]"
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="fb-edit-note" className="block text-xs font-semibold text-[#16233F]">
              Catatan Tindakan Sekolah
            </label>
            <textarea
              id="fb-edit-note"
              rows={3}
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              placeholder="Jelaskan tindakan konkret yang sudah atau sedang dilakukan..."
              className="mt-1.5 w-full rounded-xl border border-[#E6EAF2] p-3 text-sm text-[#16233F]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingFb(null)}
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl border border-[#E6EAF2] px-4 text-sm font-semibold text-[#16233F]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl bg-[#008F83] px-5 text-sm font-semibold text-white"
            >
              Simpan Tindak Lanjut
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
