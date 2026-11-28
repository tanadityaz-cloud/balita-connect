'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { EmptyState, Modal, StatusChip } from '@/components/ui-primitives';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import { formatShortDate } from '@/lib/utils';
import type { Branch, DemoRole, SchoolEvent } from '@/lib/types';

interface EventViewProps {
  demoRole: DemoRole;
  activeBranchId: string;
  branches: Branch[];
  events: SchoolEvent[];
  onSaveEvent: (ev: SchoolEvent) => void;
  onDeleteEvent: (eventId: string) => void;
}

export function EventView({
  demoRole,
  activeBranchId,
  branches,
  events,
  onSaveEvent,
  onDeleteEvent,
}: EventViewProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [branchId, setBranchId] = useState(
    activeBranchId === 'all' ? branches[0]?.id || 'cabang-malang' : activeBranchId
  );
  const [date, setDate] = useState('2026-12-12');
  const [time, setTime] = useState('08.30 - 11.00 WIB');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  const canManage = hasPermission(demoRole, PERMISSIONS.COMMS_MANAGE);

  const branchEvents = useMemo(
    () =>
      events.filter(
        (e) => activeBranchId === 'all' || e.branchId === activeBranchId
      ),
    [events, activeBranchId]
  );

  const handleOpenCreate = () => {
    setBranchId(
      activeBranchId === 'all' ? branches[0]?.id || 'cabang-malang' : activeBranchId
    );
    setFormError('');
    setCreateOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !location.trim()) {
      setFormError('Judul acara dan lokasi wajib diisi.');
      return;
    }
    const created: SchoolEvent = {
      id: `ev-${Date.now()}`,
      branchId,
      title: title.trim(),
      date,
      time: time.trim() || '08.30 - 11.00 WIB',
      location: location.trim(),
      description:
        description.trim() ||
        'Acara cabang Balita Center terbuka untuk seluruh orang tua dan anak.',
      rsvpStatus: 'belum',
    };
    onSaveEvent(created);
    setCreateOpen(false);
    setTitle('');
    setLocation('');
    setDescription('');
    setFormError('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
            Manajemen Acara Sekolah
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
            Buat Event per Cabang & Pantau RSVP Orang Tua
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Setiap event yang dibuat di sini otomatis tampil di Kalender Sekolah dan portal Balita Connect orang tua.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={handleOpenCreate}
            className="btn-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white hover:bg-[#102C7A]"
          >
            <Plus className="h-4 w-4" />
            Buat Event Cabang
          </button>
        )}
      </section>

      {/* RSVP Summary */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E6EAF2] bg-white p-4">
          <p className="text-xs font-semibold text-[#5A6B8A]">Total Event Cabang</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#16233F]">
            {branchEvents.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#BCE9D7] bg-[#F4FBF8] p-4">
          <p className="text-xs font-semibold text-[#00695F]">RSVP Konfirmasi Hadir</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#008F83]">
            {branchEvents.filter((e) => e.rsvpStatus === 'hadir').length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6EAF2] bg-white p-4">
          <p className="text-xs font-semibold text-[#5A6B8A]">Menunggu Konfirmasi Wali</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#173FAD]">
            {branchEvents.filter((e) => e.rsvpStatus === 'belum').length}
          </p>
        </div>
      </section>

      {/* Event List */}
      {branchEvents.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="Belum ada event di cabang aktif"
          description="Buat acara sekolah seperti Hari Orang Tua Montessori, Open House, atau sesi konsultasi rapor."
          action={
            canManage ? (
              <button
                type="button"
                onClick={handleOpenCreate}
                className="btn-press inline-flex min-h-[44px] items-center rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white"
              >
                Buat Event Pertama
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {branchEvents.map((ev) => {
            const branch = branches.find((b) => b.id === ev.branchId);
            return (
              <article
                key={ev.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E6EAF2] bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <StatusChip label={branch?.shortName || ev.branchId} tone="blue" />
                    <StatusChip
                      label={
                        ev.rsvpStatus === 'hadir'
                          ? 'Wali Hadir (RSVP)'
                          : ev.rsvpStatus === 'tidak_hadir'
                          ? 'Wali Berhalangan'
                          : 'Belum RSVP'
                      }
                      tone={
                        ev.rsvpStatus === 'hadir'
                          ? 'teal'
                          : ev.rsvpStatus === 'tidak_hadir'
                          ? 'red'
                          : 'amber'
                      }
                    />
                  </div>

                  <h3 className="mt-3 font-display text-lg font-bold text-[#16233F]">
                    {ev.title}
                  </h3>

                  <div className="mt-3 space-y-1.5 text-xs text-[#5A6B8A]">
                    <p className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-[#173FAD]" />
                      <span>{formatShortDate(ev.date)}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 text-[#173FAD]" />
                      <span>{ev.time}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-[#008F83]" />
                      <span>{ev.location}</span>
                    </p>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#5A6B8A]">
                    {ev.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E6EAF2] pt-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A6B8A]">
                    <Users className="h-3.5 w-3.5 text-[#008F83]" />
                    Tersinkron ke Balita Connect
                  </span>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => onDeleteEvent(ev.id)}
                      className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#F2C6C4] px-3 text-xs font-semibold text-[#B3261E] hover:bg-[#FDECEA]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Event Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Buat Event Sekolah Baru"
        subtitle="Disimpan ke Cloud Firestore dan langsung muncul di Balita Connect untuk konfirmasi RSVP orang tua."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-[#F2C6C4] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="ev-title" className="block text-xs font-semibold text-[#16233F]">
              Judul Acara
            </label>
            <input
              id="ev-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Lokakarya Montessori di Rumah untuk Orang Tua"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ev-branch" className="block text-xs font-semibold text-[#16233F]">
                Cabang Penyelenggara
              </label>
              <select
                id="ev-branch"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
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
              <label htmlFor="ev-date" className="block text-xs font-semibold text-[#16233F]">
                Tanggal
              </label>
              <input
                id="ev-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ev-time" className="block text-xs font-semibold text-[#16233F]">
                Waktu
              </label>
              <input
                id="ev-time"
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="08.30 - 11.00 WIB"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
              />
            </div>
            <div>
              <label htmlFor="ev-location" className="block text-xs font-semibold text-[#16233F]">
                Lokasi
              </label>
              <input
                id="ev-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Aula Montessori Cabang Malang"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ev-desc" className="block text-xs font-semibold text-[#16233F]">
              Deskripsi Acara
            </label>
            <textarea
              id="ev-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan agenda utama dan perlengkapan yang perlu disiapkan orang tua..."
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
              Terbitkan Event
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
