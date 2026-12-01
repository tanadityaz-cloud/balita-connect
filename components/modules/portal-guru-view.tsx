'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
} from 'lucide-react';
import {
  ChildAvatar,
  EmptyState,
  StatusChip,
  getAttendanceTone,
  getReportStatusMeta,
} from '@/components/ui-primitives';
import { cn } from '@/lib/utils';
import type {
  AnecdotalNote,
  Branch,
  Child,
  DailyReport,
  DemoRole,
  NavSectionId,
  ProgramLevel,
  StaffMember,
  TeacherReflection,
} from '@/lib/types';

interface PortalGuruViewProps {
  demoRole: DemoRole;
  assignedClasses?: ProgramLevel[];
  activeBranchId: string;
  branches: Branch[];
  childrenList: Child[];
  reports: DailyReport[];
  anecdotalNotes: AnecdotalNote[];
  reflections: TeacherReflection[];
  staffList: StaffMember[];
  actorName: string;
  onNavigate: (section: NavSectionId) => void;
  onCreateDailyReport: () => void;
  onOpenChild: (childId: string) => void;
}

export function PortalGuruView({
  demoRole,
  assignedClasses,
  activeBranchId,
  branches,
  childrenList,
  reports,
  anecdotalNotes,
  reflections,
  staffList,
  actorName,
  onNavigate,
  onCreateDailyReport,
  onOpenChild,
}: PortalGuruViewProps) {
  const teacherProfile = useMemo(() => {
    const byName = staffList.find((s) => s.name === actorName);
    if (byName && byName.assignedClasses.length > 0) return byName;
    return (
      staffList.find(
        (s) =>
          s.assignedClasses.length > 0 &&
          (activeBranchId === 'all' || s.branchId === activeBranchId)
      ) || staffList[0]
    );
  }, [staffList, actorName, activeBranchId]);

  const myClasses: ProgramLevel[] = useMemo(() => {
    if (demoRole === 'guru') {
      if (Array.isArray(assignedClasses)) {
        return assignedClasses;
      }
      return teacherProfile?.assignedClasses || [];
    }
    return ['Toddler', 'Playgroup', 'TK A', 'TK B'];
  }, [demoRole, assignedClasses, teacherProfile]);

  const [selectedClass, setSelectedClass] = useState<'Semua' | ProgramLevel>('Semua');
  const [checkedTasks, setCheckedTasks] = useState<Record<string, boolean>>({});

  const myChildren = useMemo(() => {
    return childrenList.filter((c) => {
      if (c.status !== 'Aktif') return false;
      if (activeBranchId !== 'all' && c.branchId !== activeBranchId) return false;
      if (!myClasses.includes(c.program)) return false;
      if (selectedClass !== 'Semua' && c.program !== selectedClass) return false;
      return true;
    });
  }, [childrenList, activeBranchId, myClasses, selectedClass]);

  const todayReports = useMemo(
    () => reports.filter((r) => r.date === '2026-11-27'),
    [reports]
  );

  const pendingReportsCount = useMemo(() => {
    const presentKids = myChildren.filter((c) => c.attendanceToday === 'Hadir');
    return presentKids.filter((c) => {
      const rep = todayReports.find((r) => r.childId === c.id);
      return !rep || rep.status === 'draft' || rep.status === 'revisi';
    }).length;
  }, [myChildren, todayReports]);

  const allergyChildren = useMemo(
    () => myChildren.filter((c) => c.health.allergies.length > 0),
    [myChildren]
  );

  const todayTasks = useMemo(
    () => [
      {
        id: 'task-absensi',
        title: 'Verifikasi kehadiran pagi anak di kelas saya',
        detail: `${myChildren.filter((c) => c.attendanceToday === 'Hadir').length} dari ${myChildren.length} anak tercatat Hadir hari ini.`,
        target: 'absensi' as NavSectionId,
        actionLabel: 'Buka Absensi',
      },
      {
        id: 'task-dr',
        title: 'Selesaikan & ajukan Daily Reports hari ini',
        detail:
          pendingReportsCount > 0
            ? `${pendingReportsCount} anak hadir masih perlu draft/revisi Daily Report dilengkapi.`
            : 'Semua anak hadir sudah memiliki Daily Report lengkap.',
        target: 'daily-reports' as NavSectionId,
        actionLabel: 'Buka Daily Reports',
      },
      {
        id: 'task-anek',
        title: 'Catat minimal 1 observasi anekdotal pekan ini',
        detail: `${anecdotalNotes.filter((a) => activeBranchId === 'all' || a.branchId === activeBranchId).length} catatan anekdotal tercatat di cabang aktif.`,
        target: 'anekdotal' as NavSectionId,
        actionLabel: 'Buka Anekdotal',
      },
      {
        id: 'task-ref',
        title: 'Perbarui refleksi guru mingguan',
        detail: `${reflections.filter((r) => activeBranchId === 'all' || r.branchId === activeBranchId).length} refleksi tersedia untuk pembinaan Kepala Sekolah.`,
        target: 'refleksi' as NavSectionId,
        actionLabel: 'Buka Refleksi',
      },
    ],
    [myChildren, pendingReportsCount, anecdotalNotes, reflections, activeBranchId]
  );

  const activeBranch =
    branches.find((b) => b.id === activeBranchId) || branches[0];

  return (
    <div className="space-y-6">
      {/* Warm Teacher Workspace Banner */}
      <section className="rounded-2xl bg-[#102C7A] p-6 text-white">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#BCE9D7]">
              Portal Guru · {activeBranchId === 'all' ? 'Semua Cabang' : activeBranch?.shortName}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold">
              Ruang Kerja Kelas · {actorName}
            </h2>
            <p className="mt-1 text-sm text-[#D6E1FA]">
              Kelas ampu: {myClasses.join(', ')} · {myChildren.length} anak aktif · {pendingReportsCount} Daily Report perlu diselesaikan hari ini.
            </p>
          </div>

          <button
            type="button"
            onClick={onCreateDailyReport}
            className="btn-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#BCE9D7] px-5 text-sm font-bold text-[#102C7A] hover:bg-white"
          >
            <ClipboardList className="h-4 w-4" />
            Buat Laporan Harian
          </button>
        </div>
      </section>

      {/* Allergy Safety Reminder */}
      {allergyChildren.length > 0 && (
        <section className="rounded-2xl border border-[#F2C6C4] bg-[#FDECEA] p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B3261E]" />
            <div>
              <p className="font-display text-sm font-bold text-[#B3261E]">
                Pengingat Keamanan Alergi Kelas Hari Ini ({allergyChildren.length} anak)
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {allergyChildren.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onOpenChild(c.id)}
                    className="rounded-xl border border-[#F2C6C4] bg-white px-3 py-1.5 text-xs font-semibold text-[#16233F] hover:border-[#B3261E]"
                  >
                    {c.nickname} ({c.program}): {c.health.allergies.join(', ')}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Tugasku Hari Ini */}
        <section className="rounded-2xl border border-[#E6EAF2] bg-white p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#16233F]">
              Tugasku Hari Ini
            </h3>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#008F83]">
              <Clock className="h-3.5 w-3.5" />
              27 Nov 2026
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {todayTasks.map((task) => {
              const done = Boolean(checkedTasks[task.id]);
              return (
                <div
                  key={task.id}
                  className={cn(
                    'rounded-xl border p-3.5 transition-colors',
                    done
                      ? 'border-[#BCE9D7] bg-[#F4FBF8]'
                      : 'border-[#E6EAF2] bg-[#FFF9F0]/60'
                  )}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setCheckedTasks((prev) => ({
                          ...prev,
                          [task.id]: !prev[task.id],
                        }))
                      }
                      aria-label={`Tandai selesai: ${task.title}`}
                      className={cn(
                        'mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border',
                        done
                          ? 'border-[#008F83] bg-[#008F83] text-white'
                          : 'border-[#C5CEDE] bg-white text-transparent'
                      )}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          'text-sm font-bold text-[#16233F]',
                          done && 'line-through text-[#5A6B8A]'
                        )}
                      >
                        {task.title}
                      </p>
                      <p className="mt-1 text-xs text-[#5A6B8A]">{task.detail}</p>
                      <button
                        type="button"
                        onClick={() => onNavigate(task.target)}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#173FAD] hover:underline"
                      >
                        {task.actionLabel}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Kelas Saya */}
        <section className="rounded-2xl border border-[#E6EAF2] bg-white p-5 lg:col-span-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#16233F]">
                Kelas Saya ({myChildren.length} anak)
              </h3>
              <p className="text-xs text-[#5A6B8A]">
                Pantau kehadiran, catatan alergi, dan status Daily Report tiap anak.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedClass('Semua')}
                className={cn(
                  'min-h-[36px] rounded-xl border px-3 text-xs font-semibold',
                  selectedClass === 'Semua'
                    ? 'border-[#173FAD] bg-[#173FAD] text-white'
                    : 'border-[#E6EAF2] bg-white text-[#16233F]'
                )}
              >
                Semua
              </button>
              {myClasses.map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setSelectedClass(cls)}
                  className={cn(
                    'min-h-[36px] rounded-xl border px-3 text-xs font-semibold',
                    selectedClass === cls
                      ? 'border-[#173FAD] bg-[#173FAD] text-white'
                      : 'border-[#E6EAF2] bg-white text-[#16233F]'
                  )}
                >
                  {cls}
                </button>
              ))}
            </div>
          </div>

          {myChildren.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={FileText}
                title="Tidak ada anak di kelas ini"
                description="Pilih kelas lain atau ubah filter cabang di header."
              />
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {myChildren.map((child) => {
                const todayRep = todayReports.find((r) => r.childId === child.id);
                const repMeta = todayRep
                  ? getReportStatusMeta(todayRep.status)
                  : { label: 'Belum Ada Report', tone: 'neutral' as const };
                return (
                  <div
                    key={child.id}
                    className="rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/50 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <ChildAvatar
                          name={child.fullName}
                          gender={child.gender}
                          size="sm"
                        />
                        <div>
                          <p className="font-display text-sm font-bold text-[#16233F]">
                            {child.fullName}
                          </p>
                          <p className="text-xs text-[#5A6B8A]">
                            {child.program} · {child.ageLabel}
                          </p>
                        </div>
                      </div>
                      <StatusChip
                        label={child.attendanceToday}
                        tone={getAttendanceTone(child.attendanceToday)}
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <StatusChip label={repMeta.label} tone={repMeta.tone} />
                      {child.health.allergies.length > 0 && (
                        <StatusChip
                          label={`Alergi: ${child.health.allergies[0]}`}
                          tone="red"
                        />
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-[#E6EAF2] pt-2.5 text-xs">
                      <button
                        type="button"
                        onClick={() => onOpenChild(child.id)}
                        className="font-semibold text-[#173FAD] hover:underline"
                      >
                        Profil Anak
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('daily-reports')}
                        className="font-semibold text-[#008F83] hover:underline"
                      >
                        Daily Report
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
