'use client';

import React, { useMemo, useState } from 'react';
import {
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { EmptyState, Modal, StatusChip } from '@/components/ui-primitives';
import { hasPermission, isSuperAdminEmail, PERMISSIONS } from '@/lib/rbac';
import { RBAC_ROLES_PRD as RBAC_ROLES } from '@/lib/seed-data';
import { getInitials } from '@/lib/utils';
import type {
  Branch,
  DemoRole,
  ProgramLevel,
  StaffMember,
} from '@/lib/types';

interface PenggunaViewProps {
  demoRole: DemoRole;
  activeBranchId: string;
  branches: Branch[];
  staffList: StaffMember[];
  onSaveStaff: (member: StaffMember, isNew: boolean) => void;
}

const PROGRAMS: ProgramLevel[] = ['Toddler', 'Playgroup', 'TK A', 'TK B'];

export function PenggunaView({
  demoRole,
  activeBranchId,
  branches,
  staffList,
  onSaveStaff,
}: PenggunaViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [branchId, setBranchId] = useState(branches[0]?.id || 'cabang-malang');
  const [rbacKey, setRbacKey] = useState('guru');
  const [assignedClasses, setAssignedClasses] = useState<ProgramLevel[]>(['Playgroup']);
  const [baseSalary, setBaseSalary] = useState('3500000');
  const [active, setActive] = useState(true);
  const [formError, setFormError] = useState('');

  const canManage = hasPermission(demoRole, PERMISSIONS.USERS_MANAGE);

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return staffList.filter((s) => {
      if (
        activeBranchId !== 'all' &&
        s.branchId !== 'all' &&
        s.branchId !== activeBranchId
      ) {
        return false;
      }
      if (roleFilter !== 'all' && s.rbacKey !== roleFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.roleLabel.toLowerCase().includes(q)
      );
    });
  }, [staffList, activeBranchId, roleFilter, searchQuery]);

  const openCreate = () => {
    setEditingStaff(null);
    setName('');
    setEmail('');
    setBranchId(
      activeBranchId === 'all' ? branches[0]?.id || 'cabang-malang' : activeBranchId
    );
    setRbacKey('guru');
    setAssignedClasses(['Playgroup']);
    setBaseSalary('3500000');
    setActive(true);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (member: StaffMember) => {
    setEditingStaff(member);
    setName(member.name);
    setEmail(member.email);
    setBranchId(member.branchId);
    setRbacKey(member.rbacKey);
    setAssignedClasses(member.assignedClasses);
    setBaseSalary(String(member.baseSalary));
    setActive(member.active !== false);
    setFormError('');
    setModalOpen(true);
  };

  const toggleClass = (prog: ProgramLevel) => {
    setAssignedClasses((prev) =>
      prev.includes(prog) ? prev.filter((p) => p !== prog) : [...prev, prog]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setFormError('Nama staf dan alamat email wajib diisi.');
      return;
    }
    const roleSpec =
      RBAC_ROLES.find((r) => r.key === rbacKey) || RBAC_ROLES[4];
    const saved: StaffMember = {
      id: editingStaff?.id || `staf-${Date.now()}`,
      branchId,
      name: name.trim(),
      roleLabel: roleSpec.label,
      rbacKey: roleSpec.key,
      assignedClasses,
      attendanceToday: editingStaff?.attendanceToday || 'Hadir',
      checkInTime: editingStaff?.checkInTime || '07:30',
      baseSalary: Math.max(Number(baseSalary) || 3500000, 1000000),
      email: email.trim(),
      active,
    };
    onSaveStaff(saved, !editingStaff);
    setModalOpen(false);
  };

  const handleToggleActive = (member: StaffMember) => {
    onSaveStaff({ ...member, active: member.active === false }, false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
            Manajemen Akun & Hak Akses RBAC
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
            Pengguna Staf & Penugasan Peran (10 Peran PRD)
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Kelola akun staf, penetapan cabang, peran RBAC, kelas ampu, serta status aktif akun.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="btn-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white hover:bg-[#102C7A]"
          >
            <Plus className="h-4 w-4" />
            Tambah Pengguna Staf
          </button>
        )}
      </section>

      {/* Filters */}
      <section className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E6EAF2] bg-white p-4 md:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6B8A]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Cari akun pengguna"
            placeholder="Cari nama staf, email, atau peran..."
            className="h-11 w-full rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/60 pl-9 pr-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="usr-role-filter" className="sr-only">
            Filter peran RBAC
          </label>
          <select
            id="usr-role-filter"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm font-medium text-[#16233F]"
          >
            <option value="all">Semua Peran RBAC</option>
            {RBAC_ROLES.filter((r) => r.key !== 'orang_tua').map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Users Table */}
      {filteredStaff.length === 0 ? (
        <EmptyState
          icon={UserCog}
          title="Belum ada pengguna staf di filter ini"
          description="Ubah filter peran atau tambahkan akun staf baru untuk cabang ini."
        />
      ) : (
        <section className="overflow-hidden rounded-2xl border border-[#E6EAF2] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-[#FFF9F0] text-xs font-semibold text-[#5A6B8A]">
                <tr>
                  <th className="px-5 py-3">Pengguna</th>
                  <th className="px-4 py-3">Peran RBAC</th>
                  <th className="px-4 py-3">Cabang</th>
                  <th className="px-4 py-3">Kelas Ampu</th>
                  <th className="px-4 py-3">Status</th>
                  {canManage && <th className="px-4 py-3 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EAF2]">
                {filteredStaff.map((member) => {
                  const branch = branches.find((b) => b.id === member.branchId);
                  const isActive = member.active !== false;
                  const roleSpec = RBAC_ROLES.find((r) => r.key === member.rbacKey);
                  const isPrimarySuperAdmin = isSuperAdminEmail(member.email);
                  return (
                    <tr key={member.id} className="hover:bg-[#FFF9F0]/50">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FF] font-display text-xs font-bold text-[#173FAD]">
                            {getInitials(member.name)}
                          </span>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-semibold text-[#16233F]">{member.name}</p>
                              {isPrimarySuperAdmin && (
                                <span className="rounded-md bg-[#E8F8F4] px-2 py-0.5 text-[10px] font-semibold text-[#00695F]">
                                  Super Admin Utama
                                </span>
                              )}
                            </div>
                            <p className="font-mono text-xs text-[#5A6B8A]">{member.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <StatusChip label={member.roleLabel} tone="blue" />
                        {roleSpec && (
                          <p className="mt-1 text-[11px] text-[#5A6B8A]">
                            {roleSpec.permissionCount} izin akses
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4 text-xs font-medium text-[#16233F]">
                        {member.branchId === 'all'
                          ? 'Semua Cabang'
                          : branch?.shortName || member.branchId}
                      </td>
                      <td className="px-4 py-4 text-xs text-[#5A6B8A]">
                        {member.assignedClasses.length > 0
                          ? member.assignedClasses.join(', ')
                          : 'Lintas kelas'}
                      </td>
                      <td className="px-4 py-4">
                        <StatusChip
                          label={isActive ? 'Aktif' : 'Nonaktif'}
                          tone={isActive ? 'teal' : 'neutral'}
                        />
                      </td>
                      {canManage && (
                        <td className="px-4 py-4 text-right">
                          {isPrimarySuperAdmin ? (
                            <span className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#BCE9D7] bg-[#E8F8F4] px-3 text-xs font-semibold text-[#00695F]">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Terproteksi
                            </span>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEdit(member)}
                                className="btn-press inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#E6EAF2] bg-white px-3 text-xs font-semibold text-[#173FAD] hover:bg-[#F4F8FD]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleActive(member)}
                                className="btn-press inline-flex min-h-[38px] items-center rounded-xl border border-[#E6EAF2] bg-white px-3 text-xs font-semibold text-[#5A6B8A] hover:bg-[#FFF9F0]"
                              >
                                {isActive ? 'Nonaktifkan' : 'Aktifkan'}
                              </button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingStaff ? 'Ubah Akun & Peran Staf' : 'Tambah Akun Staf Baru'}
        subtitle="Hak akses otomatis mengikuti matriks 10 peran RBAC Balita Center."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-[#F2C6C4] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="usr-name" className="block text-xs font-semibold text-[#16233F]">
                Nama Lengkap Staf
              </label>
              <input
                id="usr-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama lengkap staf"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
              />
            </div>
            <div>
              <label htmlFor="usr-email" className="block text-xs font-semibold text-[#16233F]">
                Email Kerja
              </label>
              <input
                id="usr-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@balitacenter.sch.id"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="usr-branch" className="block text-xs font-semibold text-[#16233F]">
                Cabang Penempatan
              </label>
              <select
                id="usr-branch"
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
              <label htmlFor="usr-role" className="block text-xs font-semibold text-[#16233F]">
                Peran RBAC
              </label>
              <select
                id="usr-role"
                value={rbacKey}
                onChange={(e) => setRbacKey(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F]"
              >
                {RBAC_ROLES.filter((r) => r.key !== 'orang_tua').map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.label} ({r.permissionCount} izin)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#16233F]">
              Kelas Ampu (opsional untuk Guru / Koordinator)
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PROGRAMS.map((prog) => {
                const checked = assignedClasses.includes(prog);
                return (
                  <button
                    key={prog}
                    type="button"
                    onClick={() => toggleClass(prog)}
                    className={`min-h-[40px] rounded-xl border px-3 text-xs font-semibold ${
                      checked
                        ? 'border-[#008F83] bg-[#E8F8F4] text-[#00695F]'
                        : 'border-[#E6EAF2] bg-white text-[#5A6B8A]'
                    }`}
                  >
                    {prog}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-[#FFF9F0] p-3 text-xs text-[#5A6B8A]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#008F83]" />
            <span>
              Semua perubahan peran dan akun staf otomatis tercatat di modul Audit.
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl border border-[#E6EAF2] px-4 text-sm font-semibold text-[#16233F]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl bg-[#173FAD] px-5 text-sm font-semibold text-white"
            >
              Simpan Akun Staf
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
