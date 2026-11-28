'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  UserPlus,
} from 'lucide-react';
import { EmptyState, StatusChip } from '@/components/ui-primitives';
import { cn, formatShortDate } from '@/lib/utils';
import type {
  AdmissionLead,
  Branch,
  NavSectionId,
  SchoolEvent,
} from '@/lib/types';

interface KalenderViewProps {
  activeBranchId: string;
  branches: Branch[];
  events: SchoolEvent[];
  leads: AdmissionLead[];
  onNavigate: (section: NavSectionId) => void;
}

type CalendarItemType = 'event' | 'trial' | 'followup';

interface UnifiedCalendarItem {
  id: string;
  date: string;
  type: CalendarItemType;
  title: string;
  subtitle: string;
  branchId: string;
  meta: string;
  targetSection: NavSectionId;
}

const MONTHS = [
  { key: '2026-11', label: 'November 2026', year: 2026, monthIndex: 10, daysInMonth: 30, startWeekday: 0 },
  { key: '2026-12', label: 'Desember 2026', year: 2026, monthIndex: 11, daysInMonth: 31, startWeekday: 2 },
];

const WEEKDAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function getTypeMeta(type: CalendarItemType) {
  if (type === 'event') return { label: 'Event Sekolah', tone: 'blue' as const };
  if (type === 'trial') return { label: 'Trial Admission', tone: 'teal' as const };
  return { label: 'Tindak Lanjut Lead', tone: 'amber' as const };
}

export function KalenderView({
  activeBranchId,
  branches,
  events,
  leads,
  onNavigate,
}: KalenderViewProps) {
  const [monthIdx, setMonthIdx] = useState(0);
  const [typeFilter, setTypeFilter] = useState<'all' | CalendarItemType>('all');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const currentMonth = MONTHS[monthIdx];

  const unifiedItems = useMemo<UnifiedCalendarItem[]>(() => {
    const list: UnifiedCalendarItem[] = [];

    events.forEach((ev) => {
      if (activeBranchId !== 'all' && ev.branchId !== activeBranchId) return;
      list.push({
        id: `cal-ev-${ev.id}`,
        date: ev.date,
        type: 'event',
        title: ev.title,
        subtitle: `${ev.time} · ${ev.location}`,
        branchId: ev.branchId,
        meta:
          ev.rsvpStatus === 'hadir'
            ? 'RSVP Hadir'
            : ev.rsvpStatus === 'tidak_hadir'
            ? 'RSVP Berhalangan'
            : 'Menunggu RSVP',
        targetSection: 'event',
      });
    });

    leads.forEach((lead) => {
      if (activeBranchId !== 'all' && lead.branchId !== activeBranchId) return;
      if (lead.stage === 'terdaftar' || lead.stage === 'tidak_lanjut') return;

      if (lead.stage === 'trial_terjadwal') {
        list.push({
          id: `cal-trial-${lead.id}`,
          date: lead.followupDate,
          type: 'trial',
          title: `Kelas Trial · ${lead.childName} (${lead.targetProgram})`,
          subtitle: `Wali: ${lead.parentName} (${lead.parentPhone})`,
          branchId: lead.branchId,
          meta: lead.source,
          targetSection: 'admission',
        });
      } else {
        list.push({
          id: `cal-fu-${lead.id}`,
          date: lead.followupDate,
          type: 'followup',
          title: `Tindak Lanjut · ${lead.childName}`,
          subtitle: `${lead.parentName} · ${lead.notes}`,
          branchId: lead.branchId,
          meta: lead.stage === 'lead_baru' ? 'Lead Baru' : 'Tindak Lanjut',
          targetSection: 'admission',
        });
      }
    });

    list.sort((a, b) => a.date.localeCompare(b.date));
    return list;
  }, [events, leads, activeBranchId]);

  const filteredItems = useMemo(
    () =>
      unifiedItems.filter((item) => {
        if (typeFilter !== 'all' && item.type !== typeFilter) return false;
        if (selectedDay && item.date !== selectedDay) return false;
        return true;
      }),
    [unifiedItems, typeFilter, selectedDay]
  );

  const calendarCells = useMemo(() => {
    const cells: (number | null)[] = [];
    for (let i = 0; i < currentMonth.startWeekday; i++) cells.push(null);
    for (let d = 1; d <= currentMonth.daysInMonth; d++) cells.push(d);
    return cells;
  }, [currentMonth]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
            Jadwal Terpadu Cabang
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
            Kalender Event, Trial Admission & Tenggat Tindak Lanjut
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Semua agenda sekolah, jadwal kelas trial calon siswa, dan tenggat tindak lanjut lead dalam satu tampilan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'event', 'trial', 'followup'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={cn(
                'min-h-[40px] rounded-xl border px-3 text-xs font-semibold',
                typeFilter === t
                  ? 'border-[#173FAD] bg-[#173FAD] text-white'
                  : 'border-[#E6EAF2] bg-white text-[#16233F] hover:bg-[#FFF9F0]'
              )}
            >
              {t === 'all'
                ? 'Semua'
                : t === 'event'
                ? 'Event'
                : t === 'trial'
                ? 'Trial'
                : 'Tindak Lanjut'}
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Monthly Calendar Grid */}
        <section className="rounded-2xl border border-[#E6EAF2] bg-white p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#16233F]">
              {currentMonth.label}
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={monthIdx === 0}
                onClick={() => {
                  setMonthIdx((i) => Math.max(0, i - 1));
                  setSelectedDay(null);
                }}
                aria-label="Bulan sebelumnya"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6EAF2] text-[#16233F] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={monthIdx === MONTHS.length - 1}
                onClick={() => {
                  setMonthIdx((i) => Math.min(MONTHS.length - 1, i + 1));
                  setSelectedDay(null);
                }}
                aria-label="Bulan berikutnya"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6EAF2] text-[#16233F] disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#5A6B8A]">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1.5">
                {w}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {calendarCells.map((day, idx) => {
              if (!day) {
                return <div key={`empty-${idx}`} className="h-14 rounded-xl bg-transparent" />;
              }
              const iso = `${currentMonth.key}-${String(day).padStart(2, '0')}`;
              const dayItems = unifiedItems.filter(
                (it) =>
                  it.date === iso &&
                  (typeFilter === 'all' || it.type === typeFilter)
              );
              const isSelected = selectedDay === iso;
              const isToday = iso === '2026-11-27';

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() =>
                    setSelectedDay((prev) => (prev === iso ? null : iso))
                  }
                  className={cn(
                    'flex h-14 flex-col items-start justify-between rounded-xl border p-2 text-left transition-colors',
                    isSelected
                      ? 'border-[#173FAD] bg-[#EEF4FF]'
                      : isToday
                      ? 'border-[#008F83] bg-[#F4FBF8]'
                      : 'border-[#E6EAF2] bg-white hover:bg-[#FFF9F0]'
                  )}
                >
                  <span
                    className={cn(
                      'font-mono text-xs font-bold',
                      isToday ? 'text-[#008F83]' : 'text-[#16233F]'
                    )}
                  >
                    {day}
                  </span>
                  {dayItems.length > 0 && (
                    <div className="flex items-center gap-1">
                      {dayItems.slice(0, 3).map((it) => (
                        <span
                          key={it.id}
                          className={cn(
                            'h-2 w-2 rounded-full',
                            it.type === 'event'
                              ? 'bg-[#173FAD]'
                              : it.type === 'trial'
                              ? 'bg-[#008F83]'
                              : 'bg-[#D97706]'
                          )}
                        />
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[#E6EAF2] pt-3 text-xs text-[#5A6B8A]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#173FAD]" />
              Event Sekolah
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#008F83]" />
              Trial Admission
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
              Tindak Lanjut Lead
            </span>
            {selectedDay && (
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="ml-auto font-semibold text-[#173FAD] hover:underline"
              >
                Tampilkan semua tanggal
              </button>
            )}
          </div>
        </section>

        {/* Agenda List */}
        <section className="rounded-2xl border border-[#E6EAF2] bg-white p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#16233F]">
              {selectedDay
                ? `Agenda ${formatShortDate(selectedDay)}`
                : 'Daftar Agenda Terpadu'}
            </h3>
            <span className="text-xs text-[#5A6B8A]">
              {filteredItems.length} item
            </span>
          </div>

          {filteredItems.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={CalendarDays}
                title="Tidak ada agenda pada tanggal ini"
                description="Pilih tanggal bertanda titik di kalender atau tampilkan seluruh jadwal cabang."
              />
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {filteredItems.map((item) => {
                const meta = getTypeMeta(item.type);
                const branch = branches.find((b) => b.id === item.branchId);
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <StatusChip label={meta.label} tone={meta.tone} />
                      <span className="font-mono text-xs font-semibold text-[#5A6B8A]">
                        {formatShortDate(item.date)}
                      </span>
                    </div>
                    <p className="mt-2 font-display text-sm font-bold text-[#16233F]">
                      {item.title}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#5A6B8A]">
                      {item.type === 'event' ? (
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                      ) : item.type === 'trial' ? (
                        <UserPlus className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span className="truncate">{item.subtitle}</span>
                    </p>
                    <div className="mt-3 flex items-center justify-between border-t border-[#E6EAF2] pt-2.5 text-xs">
                      <span className="text-[#5A6B8A]">
                        {branch?.shortName} · {item.meta}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate(item.targetSection)}
                        className="inline-flex items-center gap-1 font-semibold text-[#173FAD] hover:underline"
                      >
                        Buka modul
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
