'use client';

import React, { useMemo, useState } from 'react';
import {
  Megaphone,
  MessageCircle,
  Plus,
  Send,
} from 'lucide-react';
import {
  ChildAvatar,
  EmptyState,
  Modal,
  StatusChip,
} from '@/components/ui-primitives';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import { cn, formatShortDate } from '@/lib/utils';
import type {
  Branch,
  Child,
  DemoRole,
  ParentMessage,
  SchoolAnnouncement,
} from '@/lib/types';

interface KomunikasiViewProps {
  demoRole: DemoRole;
  activeBranchId: string;
  branches: Branch[];
  childrenList: Child[];
  messages: ParentMessage[];
  announcements: SchoolAnnouncement[];
  actorName: string;
  onSendSchoolMessage: (childId: string, text: string) => void;
  onAddAnnouncement: (announcement: SchoolAnnouncement) => void;
}

export function KomunikasiView({
  demoRole,
  activeBranchId,
  branches,
  childrenList,
  messages,
  announcements,
  actorName,
  onSendSchoolMessage,
  onAddAnnouncement,
}: KomunikasiViewProps) {
  const [activeTab, setActiveTab] = useState<'pesan' | 'pengumuman'>('pesan');
  const [selectedChildId, setSelectedChildId] = useState<string>('');
  const [replyText, setReplyText] = useState('');

  // Announcement creation state
  const [createAnnOpen, setCreateAnnOpen] = useState(false);
  const [annBranchId, setAnnBranchId] = useState(
    activeBranchId === 'all' ? branches[0]?.id || 'cabang-malang' : activeBranchId
  );
  const [annTitle, setAnnTitle] = useState('');
  const [annTarget, setAnnTarget] = useState('Semua Kelas Cabang');
  const [annBody, setAnnBody] = useState('');
  const [annError, setAnnError] = useState('');

  const canSend = hasPermission(demoRole, PERMISSIONS.COMMS_MANAGE);

  const branchChildren = useMemo(
    () =>
      childrenList.filter(
        (c) => activeBranchId === 'all' || c.branchId === activeBranchId
      ),
    [childrenList, activeBranchId]
  );

  const activeChild =
    branchChildren.find((c) => c.id === selectedChildId) || branchChildren[0] || null;

  const activeThread = useMemo(
    () =>
      activeChild
        ? messages.filter((m) => m.childId === activeChild.id)
        : [],
    [messages, activeChild]
  );

  const branchAnnouncements = useMemo(
    () =>
      announcements.filter(
        (a) => activeBranchId === 'all' || a.branchId === activeBranchId
      ),
    [announcements, activeBranchId]
  );

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChild || !replyText.trim()) return;
    onSendSchoolMessage(activeChild.id, replyText.trim());
    setReplyText('');
  };

  const handleSubmitAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) {
      setAnnError('Judul dan isi pengumuman wajib diisi.');
      return;
    }
    onAddAnnouncement({
      id: `ann-${Date.now()}`,
      branchId: annBranchId,
      title: annTitle.trim(),
      date: '2026-11-27',
      target: annTarget.trim() || 'Semua Kelas',
      body: annBody.trim(),
    });
    setCreateAnnOpen(false);
    setAnnTitle('');
    setAnnBody('');
    setAnnError('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
            Kanal Resmi Sekolah & Orang Tua
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
            Komunikasi Dua Arah & Pengumuman Cabang
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Balas pesan orang tua per anak secara terarsip dan bagikan pengumuman resmi ke Balita Connect.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#E6EAF2] bg-[#FFF9F0] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('pesan')}
            className={cn(
              'min-h-[40px] rounded-lg px-4 text-xs font-semibold transition-colors',
              activeTab === 'pesan'
                ? 'bg-[#173FAD] text-white'
                : 'text-[#16233F] hover:bg-white/80'
            )}
          >
            Pesan per Anak
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pengumuman')}
            className={cn(
              'min-h-[40px] rounded-lg px-4 text-xs font-semibold transition-colors',
              activeTab === 'pengumuman'
                ? 'bg-[#173FAD] text-white'
                : 'text-[#16233F] hover:bg-white/80'
            )}
          >
            Pengumuman ({branchAnnouncements.length})
          </button>
        </div>
      </section>

      {/* Tab 1: Two-Way Parent-School Messaging */}
      {activeTab === 'pesan' ? (
        branchChildren.length === 0 ? (
          <EmptyState
            icon={MessageCircle}
            title="Belum ada anak pada cabang ini"
            description="Pilih cabang yang memiliki anak aktif untuk membuka percakapan dengan orang tua."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Child Conversation List */}
            <div className="rounded-2xl border border-[#E6EAF2] bg-white p-4 lg:col-span-4">
              <p className="text-xs font-semibold text-[#5A6B8A]">
                Percakapan per Anak ({branchChildren.length})
              </p>
              <div className="mt-3 space-y-2">
                {branchChildren.map((child) => {
                  const childMsgs = messages.filter((m) => m.childId === child.id);
                  const lastMsg = childMsgs[childMsgs.length - 1];
                  const selected = activeChild?.id === child.id;
                  return (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() => setSelectedChildId(child.id)}
                      className={cn(
                        'flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors',
                        selected
                          ? 'border-[#173FAD] bg-[#EEF4FF]'
                          : 'border-[#E6EAF2] bg-white hover:bg-[#FFF9F0]'
                      )}
                    >
                      <ChildAvatar
                        name={child.fullName}
                        gender={child.gender}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-bold text-[#16233F]">
                            {child.fullName}
                          </p>
                          <span className="font-mono text-[11px] text-[#5A6B8A]">
                            {childMsgs.length}
                          </span>
                        </div>
                        <p className="text-xs text-[#5A6B8A]">
                          {child.guardian.name} · {child.program}
                        </p>
                        {lastMsg && (
                          <p className="mt-1 truncate text-xs text-[#5A6B8A]">
                            {lastMsg.text}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Chat Panel */}
            <div className="flex flex-col rounded-2xl border border-[#E6EAF2] bg-white lg:col-span-8">
              {activeChild && (
                <>
                  <div className="flex items-center justify-between border-b border-[#E6EAF2] p-4">
                    <div className="flex items-center gap-3">
                      <ChildAvatar
                        name={activeChild.fullName}
                        gender={activeChild.gender}
                      />
                      <div>
                        <h3 className="font-display text-base font-bold text-[#16233F]">
                          {activeChild.guardian.name} ({activeChild.guardian.relation})
                        </h3>
                        <p className="text-xs text-[#5A6B8A]">
                          Wali dari {activeChild.fullName} · {activeChild.program}
                        </p>
                      </div>
                    </div>
                    <StatusChip label="Tersinkron Balita Connect" tone="teal" />
                  </div>

                  <div className="max-h-[420px] min-h-[280px] flex-1 space-y-3 overflow-y-auto bg-[#FFF9F0]/50 p-4">
                    {activeThread.length === 0 ? (
                      <p className="py-12 text-center text-xs text-[#5A6B8A]">
                        Belum ada riwayat pesan untuk {activeChild.fullName}. Mulai percakapan resmi di bawah ini.
                      </p>
                    ) : (
                      activeThread.map((msg) => {
                        const isSchool = msg.sender === 'sekolah';
                        return (
                          <div
                            key={msg.id}
                            className={cn(
                              'flex flex-col',
                              isSchool ? 'items-end' : 'items-start'
                            )}
                          >
                            <div
                              className={cn(
                                'max-w-[85%] rounded-2xl px-4 py-3 text-sm',
                                isSchool
                                  ? 'bg-[#173FAD] text-white'
                                  : 'border border-[#E6EAF2] bg-white text-[#16233F]'
                              )}
                            >
                              <p
                                className={cn(
                                  'text-[11px] font-semibold',
                                  isSchool ? 'text-[#BCE9D7]' : 'text-[#008F83]'
                                )}
                              >
                                {msg.senderName} · {msg.timestamp}
                              </p>
                              <p className="mt-1 leading-relaxed">{msg.text}</p>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <form
                    onSubmit={handleSendReply}
                    className="flex flex-col gap-2 border-t border-[#E6EAF2] p-4 sm:flex-row"
                  >
                    <label htmlFor="school-reply-input" className="sr-only">
                      Tulis balasan sekolah
                    </label>
                    <input
                      id="school-reply-input"
                      type="text"
                      disabled={!canSend}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={`Balas sebagai ${actorName}...`}
                      className="h-11 flex-1 rounded-xl border border-[#E6EAF2] px-3.5 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none disabled:bg-[#F5F7FA]"
                    />
                    <button
                      type="submit"
                      disabled={!canSend || !replyText.trim()}
                      className="btn-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-5 text-sm font-semibold text-white hover:bg-[#102C7A] disabled:opacity-50"
                    >
                      <Send className="h-4 w-4" />
                      Kirim Pesan
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        )
      ) : (
        /* Tab 2: Announcements */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#16233F]">
              Pengumuman per Cabang & Kelas
            </h3>
            {canSend && (
              <button
                type="button"
                onClick={() => {
                  setAnnBranchId(
                    activeBranchId === 'all'
                      ? branches[0]?.id || 'cabang-malang'
                      : activeBranchId
                  );
                  setCreateAnnOpen(true);
                }}
                className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white hover:bg-[#102C7A]"
              >
                <Plus className="h-4 w-4" />
                Buat Pengumuman
              </button>
            )}
          </div>

          {branchAnnouncements.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title="Belum ada pengumuman di cabang ini"
              description="Buat pengumuman kelas atau cabang agar seluruh orang tua mendapatkan info seragam di Balita Connect."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {branchAnnouncements.map((ann) => {
                const branch = branches.find((b) => b.id === ann.branchId);
                return (
                  <article
                    key={ann.id}
                    className="rounded-2xl border border-[#E6EAF2] bg-white p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusChip label={ann.target} tone="teal" />
                      <span className="text-xs text-[#5A6B8A]">
                        {branch?.shortName} · {formatShortDate(ann.date)}
                      </span>
                    </div>
                    <h4 className="mt-3 font-display text-base font-bold text-[#16233F]">
                      {ann.title}
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed text-[#5A6B8A]">
                      {ann.body}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Create Announcement Modal */}
      <Modal
        open={createAnnOpen}
        onClose={() => setCreateAnnOpen(false)}
        title="Buat Pengumuman Cabang / Kelas"
        subtitle="Pengumuman langsung diterbitkan ke papan info Balita Connect orang tua."
      >
        <form onSubmit={handleSubmitAnnouncement} className="space-y-4">
          {annError && (
            <div className="rounded-xl border border-[#F2C6C4] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]">
              {annError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ann-branch" className="block text-xs font-semibold text-[#16233F]">
                Cabang
              </label>
              <select
                id="ann-branch"
                value={annBranchId}
                onChange={(e) => setAnnBranchId(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F]"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ann-target" className="block text-xs font-semibold text-[#16233F]">
                Sasaran Kelas
              </label>
              <input
                id="ann-target"
                type="text"
                value={annTarget}
                onChange={(e) => setAnnTarget(e.target.value)}
                placeholder="Contoh: Playgroup & TK A"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ann-title" className="block text-xs font-semibold text-[#16233F]">
              Judul Pengumuman
            </label>
            <input
              id="ann-title"
              type="text"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Contoh: Jadwal Menu Camilan Bebas Kacang Pekan Depan"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
            />
          </div>

          <div>
            <label htmlFor="ann-body" className="block text-xs font-semibold text-[#16233F]">
              Isi Pengumuman
            </label>
            <textarea
              id="ann-body"
              rows={4}
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              placeholder="Tuliskan informasi lengkap, tanggal berlaku, dan hal yang perlu disiapkan orang tua..."
              className="mt-1.5 w-full rounded-xl border border-[#E6EAF2] p-3 text-sm text-[#16233F]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateAnnOpen(false)}
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl border border-[#E6EAF2] px-4 text-sm font-semibold text-[#16233F]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl bg-[#173FAD] px-5 text-sm font-semibold text-white"
            >
              Terbitkan Pengumuman
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
