'use client';

import React from 'react';
import {
  Check,
  CheckCircle2,
  ReceiptText,
  X,
} from 'lucide-react';
import {
  ChildAvatar,
  StatusChip,
  getAttendanceTone,
} from '@/components/ui-primitives';
import { formatRupiah } from '@/lib/utils';
import type {
  Branch,
  CashBookEntry,
  LeaveRequest,
  StaffMember,
} from '@/lib/types';

interface HrViewProps {
  activeBranchId: string;
  branches: Branch[];
  staffList: StaffMember[];
  leaveRequests: LeaveRequest[];
  cashBook: CashBookEntry[];
  onDecideLeave: (leaveId: string, status: 'Disetujui' | 'Ditolak') => void;
  onPostPayrollToCashBook: (totalAmount: number, branchId: string) => void;
}

export function HrView({
  activeBranchId,
  branches,
  staffList,
  leaveRequests,
  cashBook,
  onDecideLeave,
  onPostPayrollToCashBook,
}: HrViewProps) {
  const scopedStaff = staffList.filter(
    (s) => activeBranchId === 'all' || s.branchId === activeBranchId
  );

  const scopedLeaves = leaveRequests.filter(
    (lv) => activeBranchId === 'all' || lv.branchId === activeBranchId
  );

  const totalMonthlyPayroll = scopedStaff.reduce(
    (sum, s) => sum + s.baseSalary,
    0
  );

  const payrollAlreadyPosted = cashBook.some(
    (entry) =>
      entry.sourceType === 'payroll' &&
      entry.reference === 'PAY-FULL-202611'
  );

  const presentCount = scopedStaff.filter(
    (s) => s.attendanceToday === 'Hadir'
  ).length;

  return (
    <div className="space-y-6">
      {/* Top Summary Strip */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="rounded-[20px] border border-[#BCE9D7] bg-[#F2FBF7] p-6 md:col-span-5">
          <p className="text-xs font-semibold text-[#0E4D45]">
            Kehadiran Staf Hari Ini
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-3xl font-extrabold tabular-nums text-[#16233F]">
              {presentCount} / {scopedStaff.length}
            </span>
            <span className="text-xs font-medium text-[#5A6B8A]">
              staf hadir di cabang
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#5A6B8A]">
            {scopedLeaves.filter((l) => l.status === 'Menunggu').length} pengajuan cuti menunggu keputusan kepala sekolah.
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-[20px] border border-[#E6EAF2] bg-white p-6 md:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#5A6B8A]">
                Estimasi Payroll Bulanan ({scopedStaff.length} Staf)
              </p>
              <p className="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-[#16233F]">
                {formatRupiah(totalMonthlyPayroll)}
              </p>
              <p className="mt-1 text-xs text-[#5A6B8A]">
                Terhubung ke Buku Kas dengan sumber dana sah <code className="font-mono text-[#173FAD]">payroll</code>.
              </p>
            </div>

            {payrollAlreadyPosted ? (
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#F2FBF7] px-3.5 py-2 text-xs font-semibold text-[#0E4D45]">
                <CheckCircle2 className="h-4 w-4 text-[#008F83]" />
                Payroll Nov Tercatat di Buku Kas
              </div>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onPostPayrollToCashBook(
                    totalMonthlyPayroll,
                    activeBranchId === 'all' ? 'cabang-malang' : activeBranchId
                  )
                }
                className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-4 py-2 text-xs font-semibold text-white hover:bg-[#102C7A]"
              >
                <ReceiptText className="h-4 w-4" />
                Catat Payroll ke Buku Kas
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Pengajuan Cuti */}
      <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-6">
        <h2 className="font-display text-lg font-bold text-[#16233F]">
          Pengajuan Cuti &amp; Izin Staf
        </h2>
        <p className="mt-0.5 text-xs text-[#5A6B8A]">
          Persetujuan atau penolakan cuti langsung memperbarui status pengajuan secara instan.
        </p>

        <div className="mt-4 space-y-3">
          {scopedLeaves.map((lv) => {
            const staff = staffList.find((s) => s.id === lv.staffId);
            return (
              <article
                key={lv.id}
                className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/50 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-sm font-bold text-[#16233F]">
                      {staff?.name || 'Staf'}
                    </p>
                    <StatusChip
                      label={lv.status}
                      tone={
                        lv.status === 'Disetujui'
                          ? 'teal'
                          : lv.status === 'Ditolak'
                          ? 'red'
                          : 'amber'
                      }
                    />
                  </div>
                  <p className="text-xs font-medium text-[#173FAD]">
                    {lv.type} · {lv.dateRange} ({lv.days} hari)
                  </p>
                  <p className="text-xs text-[#5A6B8A]">{lv.reason}</p>
                </div>

                {lv.status === 'Menunggu' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onDecideLeave(lv.id, 'Ditolak')}
                      className="btn-press inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#F6C5C0] bg-white px-3.5 py-2 text-xs font-semibold text-[#B3261E] hover:bg-[#FDECEA]"
                    >
                      <X className="h-4 w-4" />
                      Tolak
                    </button>
                    <button
                      type="button"
                      onClick={() => onDecideLeave(lv.id, 'Disetujui')}
                      className="btn-press inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#008F83] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00776D]"
                    >
                      <Check className="h-4 w-4" />
                      Setujui
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Daftar Staf & Kehadiran */}
      <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-6">
        <h2 className="font-display text-lg font-bold text-[#16233F]">
          Daftar Staf &amp; Kehadiran Hari Ini
        </h2>

        <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {scopedStaff.map((staff) => {
            const branch = branches.find((b) => b.id === staff.branchId);
            return (
              <div
                key={staff.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[#E6EAF2] p-4"
              >
                <div className="flex items-center gap-3">
                  <ChildAvatar name={staff.name} seed={staff.id} size="md" />
                  <div>
                    <p className="font-display text-sm font-bold text-[#16233F]">
                      {staff.name}
                    </p>
                    <p className="text-xs text-[#5A6B8A]">
                      {staff.roleLabel} · {branch?.shortName || 'Cabang Malang'}
                    </p>
                    <p className="mt-1 text-xs tabular-nums text-[#5A6B8A]">
                      Masuk: {staff.checkInTime} · Gaji pokok:{' '}
                      <span className="font-semibold text-[#16233F]">
                        {formatRupiah(staff.baseSalary)}
                      </span>
                    </p>
                  </div>
                </div>
                <StatusChip
                  label={staff.attendanceToday}
                  tone={getAttendanceTone(staff.attendanceToday)}
                />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
