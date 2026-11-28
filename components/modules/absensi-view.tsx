'use client';

import React, { useMemo, useState } from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Users,
} from 'lucide-react';
import {
  ChildAvatar,
  EmptyState,
  StatusChip,
  getAttendanceTone,
} from '@/components/ui-primitives';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import { cn, formatShortDate } from '@/lib/utils';
import type {
  Branch,
  Child,
  DemoRole,
  ProgramLevel,
  StaffMember,
} from '@/lib/types';

interface AbsensiViewProps {
  demoRole: DemoRole;
  activeBranchId: string;
  branches: Branch[];
  childrenList: Child[];
  staffList: StaffMember[];
  onToggleChildAttendance: (
    childId: string,
    nextStatus: 'Hadir' | 'Izin' | 'Sakit'
  ) => void;
  onToggleStaffAttendance: (
    staffId: string,
    nextStatus: 'Hadir' | 'Izin' | 'Sakit'
  ) => void;
}

const ATTENDANCE_OPTIONS: ('Hadir' | 'Izin' | 'Sakit')[] = [
  'Hadir',
  'Izin',
  'Sakit',
];
const PROGRAMS: ProgramLevel[] = ['Toddler', 'Playgroup', 'TK A', 'TK B'];

export function AbsensiView({
  demoRole,
  activeBranchId,
  branches,
  childrenList,
  staffList,
  onToggleChildAttendance,
  onToggleStaffAttendance,
}: AbsensiViewProps) {
  const [activeTab, setActiveTab] = useState<'anak' | 'staf'>('anak');
  const [selectedDate, setSelectedDate] = useState('2026-11-27');
  const [programFilter, setProgramFilter] = useState<'Semua' | ProgramLevel>('Semua');

  const canEdit = hasPermission(demoRole, PERMISSIONS.ATTENDANCE_MANAGE);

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

  const branchStaff = useMemo(
    () =>
      staffList.filter(
        (s) =>
          s.active !== false &&
          (activeBranchId === 'all' || s.branchId === activeBranchId)
      ),
    [staffList, activeBranchId]
  );

  const childSummary = useMemo(() => {
    const total = branchChildren.length;
    const hadir = branchChildren.filter((c) => c.attendanceToday === 'Hadir').length;
    const izin = branchChildren.filter((c) => c.attendanceToday === 'Izin').length;
    const sakit = branchChildren.filter((c) => c.attendanceToday === 'Sakit').length;
    const rate = total > 0 ? Math.round((hadir / total) * 100) : 0;
    return { total, hadir, izin, sakit, rate };
  }, [branchChildren]);

  const staffSummary = useMemo(() => {
    const total = branchStaff.length;
    const hadir = branchStaff.filter((s) => s.attendanceToday === 'Hadir').length;
    const izin = branchStaff.filter((s) => s.attendanceToday === 'Izin').length;
    const sakit = branchStaff.filter((s) => s.attendanceToday === 'Sakit').length;
    const rate = total > 0 ? Math.round((hadir / total) * 100) : 0;
    return { total, hadir, izin, sakit, rate };
  }, [branchStaff]);

  const summary = activeTab === 'anak' ? childSummary : staffSummary;

  return (
    <div className="space-y-6">
      {/* Header + Date Selector */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
            Pencatatan Kehadiran Harian
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
            Absensi Anak & Staf Sekolah
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Perubahan status kehadiran anak langsung tersinkron ke profil anak, Dasbor, dan Portal Guru.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="absensi-date" className="text-xs font-semibold text-[#5A6B8A]">
            Tanggal:
          </label>
          <input
            id="absensi-date"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="h-11 rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/70 px-3 text-sm font-semibold text-[#16233F] focus:border-[#173FAD] focus:bg-white focus:outline-none"
          />
        </div>
      </section>

      {/* Tabs + Summary Strip */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex rounded-xl border border-[#E6EAF2] bg-[#FFF9F0] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('anak')}
              className={cn(
                'min-h-[40px] rounded-lg px-4 text-xs font-semibold transition-colors',
                activeTab === 'anak'
                  ? 'bg-[#173FAD] text-white'
                  : 'text-[#16233F] hover:bg-white/70'
              )}
            >
              Kehadiran Anak ({childSummary.total})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('staf')}
              className={cn(
                'min-h-[40px] rounded-lg px-4 text-xs font-semibold transition-colors',
                activeTab === 'staf'
                  ? 'bg-[#173FAD] text-white'
                  : 'text-[#16233F] hover:bg-white/70'
              )}
            >
              Kehadiran Staf ({staffSummary.total})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <StatusChip label={`Hadir: ${summary.hadir}`} tone="teal" />
            <StatusChip label={`Izin: ${summary.izin}`} tone="amber" />
            <StatusChip label={`Sakit: ${summary.sakit}`} tone="red" />
            <span className="rounded-lg bg-[#EEF4FF] px-2.5 py-1 font-mono font-bold text-[#173FAD]">
              {summary.rate}% hadir · {formatShortDate(selectedDate)}
            </span>
          </div>
        </div>

        {activeTab === 'anak' && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[#E6EAF2] pt-3">
            <button
              type="button"
              onClick={() => setProgramFilter('Semua')}
              className={cn(
                'min-h-[38px] rounded-xl border px-3 text-xs font-semibold',
                programFilter === 'Semua'
                  ? 'border-[#173FAD] bg-[#173FAD] text-white'
                  : 'border-[#E6EAF2] bg-white text-[#16233F]'
              )}
            >
              Semua Kelas
            </button>
            {PROGRAMS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setProgramFilter(p)}
                className={cn(
                  'min-h-[38px] rounded-xl border px-3 text-xs font-semibold',
                  programFilter === p
                    ? 'border-[#173FAD] bg-[#173FAD] text-white'
                    : 'border-[#E6EAF2] bg-white text-[#16233F]'
                )}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Roster List */}
      {activeTab === 'anak' ? (
        branchChildren.length === 0 ? (
          <EmptyState
            icon={CalendarCheck2}
            title="Tidak ada anak aktif pada kelas ini"
            description="Ubah filter kelas atau cabang untuk melihat daftar absensi anak."
          />
        ) : (
          <div className="space-y-2.5">
            {branchChildren.map((child) => {
              const branch = branches.find((b) => b.id === child.branchId);
              return (
                <div
                  key={child.id}
                  className="flex flex-col gap-3 rounded-2xl border border-[#E6EAF2] bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3">
                    <ChildAvatar name={child.fullName} gender={child.gender} />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-sm font-bold text-[#16233F]">
                          {child.fullName}
                        </p>
                        <StatusChip label={child.program} tone="blue" />
                        {child.health.allergies.length > 0 && (
                          <StatusChip
                            label={`Alergi: ${child.health.allergies.join(', ')}`}
                            tone="red"
                          />
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#5A6B8A]">
                        {branch?.shortName} · Wali: {child.guardian.name} ({child.guardian.phone})
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {ATTENDANCE_OPTIONS.map((opt) => {
                      const active = child.attendanceToday === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={!canEdit}
                          onClick={() => onToggleChildAttendance(child.id, opt)}
                          className={cn(
                            'btn-press min-h-[44px] min-w-[76px] rounded-xl border px-3 text-xs font-semibold transition-colors disabled:opacity-60',
                            active
                              ? opt === 'Hadir'
                                ? 'border-[#008F83] bg-[#008F83] text-white'
                                : opt === 'Izin'
                                ? 'border-[#D97706] bg-[#FEF3C7] text-[#92400E]'
                                : 'border-[#B3261E] bg-[#FDECEA] text-[#B3261E]'
                              : 'border-[#E6EAF2] bg-white text-[#5A6B8A] hover:bg-[#FFF9F0]'
                          )}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : branchStaff.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Belum ada data staf pada cabang ini"
          description="Pilih cabang lain atau tambahkan staf di modul Pengguna."
        />
      ) : (
        <div className="space-y-2.5">
          {branchStaff.map((staff) => {
            const branch = branches.find((b) => b.id === staff.branchId);
            return (
              <div
                key={staff.id}
                className="flex flex-col gap-3 rounded-2xl border border-[#E6EAF2] bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-sm font-bold text-[#16233F]">
                      {staff.name}
                    </p>
                    <StatusChip label={staff.roleLabel} tone="blue" />
                    <StatusChip
                      label={staff.attendanceToday}
                      tone={getAttendanceTone(staff.attendanceToday)}
                    />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#5A6B8A]">
                    <span>{branch?.shortName}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      Check-in: {staff.attendanceToday === 'Hadir' ? staff.checkInTime : '-'}
                    </span>
                    {staff.assignedClasses.length > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#008F83]" />
                        Kelas: {staff.assignedClasses.join(', ')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {ATTENDANCE_OPTIONS.map((opt) => {
                    const active = staff.attendanceToday === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={!canEdit}
                        onClick={() => onToggleStaffAttendance(staff.id, opt)}
                        className={cn(
                          'btn-press min-h-[44px] min-w-[76px] rounded-xl border px-3 text-xs font-semibold transition-colors disabled:opacity-60',
                          active
                            ? opt === 'Hadir'
                              ? 'border-[#008F83] bg-[#008F83] text-white'
                              : opt === 'Izin'
                              ? 'border-[#D97706] bg-[#FEF3C7] text-[#92400E]'
                              : 'border-[#B3261E] bg-[#FDECEA] text-[#B3261E]'
                            : 'border-[#E6EAF2] bg-white text-[#5A6B8A] hover:bg-[#FFF9F0]'
                        )}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
