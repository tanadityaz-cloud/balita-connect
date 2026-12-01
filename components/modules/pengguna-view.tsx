'use client';

import React, { useMemo, useState } from 'react';
import {
  MailPlus,
  Pencil,
  Search,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { EmptyState, Modal, StatusChip } from '@/components/ui-primitives';
import { normalizeAccountEmail } from '@/lib/account-access';
import {
  canViewAllBranches,
  hasPermission,
  isSuperAdminEmail,
  PERMISSIONS,
  ROLE_ORDER,
  ROLE_PERMISSIONS,
  ROLE_SPECS,
} from '@/lib/rbac';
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
  const [rbacKey, setRbacKey] = useState<DemoRole>('guru');
  const [assignedClasses, setAssignedClasses] = useState<ProgramLevel[]>(['Playgroup']);
  const [baseSalary, setBaseSalary] = useState('3500000');
  const [active, setActive] = useState(true);
  const [formError, setFormError] = useState('');

  const canManage = hasPermission(demoRole, PERMISSIONS.USERS_MANAGE);
  const selectedRoleMultiBranch = canViewAllBranches(rbacKey);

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
      activeBranchId === 'all' ? branches[0]?.id || 'all' : activeBranchId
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
    const resolvedRole = (
      ROLE_ORDER.includes(member.rbacKey as DemoRole) ? member.rbacKey : 'guru'
    ) as DemoRole;
    setRbacKey(resolvedRole);
    setAssignedClasses(member.assignedClasses);
    setBaseSalary(String(member.baseSalary));
    setActive(member.active !== false);
    setFormError('');
    setModalOpen(true);
  };

  const handleRoleSelectChange = (nextRole: DemoRole) => {
    setRbacKey(nextRole);
    if (canViewAllBranches(nextRole)) {
      setBranchId('all');
    } else if (branchId === 'all' && branches.length > 0) {
      setBranchId(branches[0].id);
    }
    if (nextRole === 'guru' && assignedClasses.length === 0) {
      setAssignedClasses(['Playgroup']);
    }
  };

  const toggleClass = (prog: ProgramLevel) => {
    setAssignedClasses((prev) =>
      prev.includes(prog) ? prev.filter((p) => p !== prog) : [...prev, prog]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = normalizeAccountEmail(email);
    if (!name.trim() || !normalizedEmail) {
      setFormError('Nama lengkap dan alamat email Google wajib diisi.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setFormError('Format alamat email tidak valid. Gunakan email Google aktif pengguna.');
      return;
    }
    if (
      !editingStaff &&
      staffList.some((s) => normalizeAccountEmail(s.email) === normalizedEmail)
    ) {
      setFormError(
        `Email ${normalizedEmail} sudah terdaftar. Gunakan tombol Edit pada baris pengguna tersebut untuk mengubah peran.`
      );
      return;
    }
    if (rbacKey === 'guru' && assignedClasses.length === 0) {
      setFormError(
        'Untuk peran Guru, pilih minimal 1 kelas ampu agar data anak terisolasi sesuai kelasnya.'
      );
      return;
    }
    if (!canViewAllBranches(rbacKey) && branchId === 'all' && branches.length > 0) {
      setFormError('Pilih satu cabang penempatan khusus untuk peran ini.');
      return;
    }

    const roleSpec = ROLE_SPECS[rbacKey];
    const saved: StaffMember = {
      id: editingStaff?.id || `staf-${Date.now()}`,
      branchId: canViewAllBranches(rbacKey) ? branchId || 'all' : branchId,
      name: name.trim(),
      roleLabel: roleSpec.label,
      rbacKey,
      assignedClasses:
        rbacKey === 'guru' || rbacKey === 'koordinator_akademik'
          ? assignedClasses
          : [],
      attendanceToday: editingStaff?.attendanceToday || 'Hadir',
      checkInTime: editingStaff?.checkInTime || '07:30',
      baseSalary: Math.max(Number(baseSalary) || 3500000, 1000000),
      email: normalizedEmail,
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
            Manajemen Akun Operasional &amp; Penugasan Peran RBAC
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
            Undang Staf &amp; Tetapkan Peran Akun Asli
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Owner dan Super Admin mengundang staf dengan alamat email Google, menetapkan peran, cabang, kelas ampu, atau menonaktifkan akun. Setiap perubahan peran langsung tercatat di Jejak Audit.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="btn-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white hover:bg-[#102C7A]"
          >
            <MailPlus className="h-4 w-4" />
            Undang Staf (Email)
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
            placeholder="Cari nama staf, email Google, atau peran..."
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
            <option value="all">Semua Peran RBAC ({ROLE_ORDER.length} peran)</option>
            {ROLE_ORDER.map((rKey) => (
              <option key={rKey} value={rKey}>
                {ROLE_SPECS[rKey].label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Users Table */}
      {filteredStaff.length === 0 ? (
        <EmptyState
          icon={UserCog}
          title="Belum ada pengguna di filter ini"
          description="Undang staf baru lewat tombol Undang Staf (Email) agar mereka bisa masuk ke Mode Operasional sesuai peran dan kelasnya."
          action={
            canManage ? (
              <button
                type="button"
                onClick={openCreate}
                className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white hover:bg-[#102C7A]"
              >
                <MailPlus className="h-4 w-4" />
                Undang Staf Pertama
              </button>
            ) : undefined
          }
        />
      ) : (
        <section className="overflow-hidden rounded-2xl border border-[#E6EAF2] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-[#FFF9F0] text-xs font-semibold text-[#5A6B8A]">
                <tr>
                  <th className="px-5 py-3">Pengguna (Email Google)</th>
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
                  const roleKey = ROLE_ORDER.includes(member.rbacKey as DemoRole)
                    ? (member.rbacKey as DemoRole)
                    : null;
                  const permCount = roleKey ? ROLE_PERMISSIONS[roleKey].length : 0;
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
                              <p className="font-semibold text-[#16233F]">
                                {member.name}
                              </p>
                              {isPrimarySuperAdmin && (
                                <span className="rounded-md bg-[#E8F8F4] px-2 py-0.5 text-[10px] font-semibold text-[#00695F]">
                                  Super Admin Utama
                                </span>
                              )}
                            </div>
                            <p className="font-mono text-xs text-[#5A6B8A]">
                              {member.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <StatusChip label={member.roleLabel} tone="blue" />
                        {permCount > 0 && (
                          <p className="mt-1 text-[11px] text-[#5A6B8A]">
                            {permCount}/23 izin akses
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
                                Ubah Peran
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

      {/* Invite / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingStaff
            ? 'Ubah Peran, Cabang & Status Akun'
            : 'Undang Staf Baru (Email Google)'
        }
        subtitle="Setelah disimpan, pengguna langsung bisa masuk dengan akun Google miliknya dan otomatis mendapat peran ini."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-[#F2C6C4] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="usr-name"
                className="block text-xs font-semibold text-[#16233F]"
              >
                Nama Lengkap Pengguna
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
              <label
                htmlFor="usr-email"
                className="block text-xs font-semibold text-[#16233F]"
              >
                Email Google Akun
              </label>
              <input
                id="usr-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={Boolean(editingStaff)}
                placeholder="email.staf@gmail.com"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F] disabled:bg-[#F4F6FA] disabled:text-[#5A6B8A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="usr-role"
                className="block text-xs font-semibold text-[#16233F]"
              >
                Peran RBAC
              </label>
              <select
                id="usr-role"
                value={rbacKey}
                onChange={(e) =>
                  handleRoleSelectChange(e.target.value as DemoRole)
                }
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F]"
              >
                {ROLE_ORDER.map((rKey) => (
                  <option key={rKey} value={rKey}>
                    {ROLE_SPECS[rKey].label} ({ROLE_PERMISSIONS[rKey].length} izin)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="usr-branch"
                className="block text-xs font-semibold text-[#16233F]"
              >
                Cabang Penempatan
              </label>
              <select
                id="usr-branch"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F]"
              >
                {(selectedRoleMultiBranch || branches.length === 0) && (
                  <option value="all">Semua Cabang</option>
                )}
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.shortName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#16233F]">
              Kelas Ampu{' '}
              {rbacKey === 'guru'
                ? '(Wajib minimal 1 kelas untuk Guru)'
                : '(Opsional untuk Koordinator Akademik)'}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PROGRAMS.map((prog) => {
                const checked = assignedClasses.includes(prog);
                return (
                  <button
                    key={prog}
                    type="button"
                    onClick={() => toggleClass(prog)}
                    aria-pressed={checked}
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

          {editingStaff && (
            <label className="flex items-center gap-2.5 rounded-xl border border-[#E6EAF2] bg-white px-3.5 py-2.5 text-xs font-medium text-[#16233F]">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 rounded border-[#D8D2C8] text-[#173FAD]"
              />
              <span>Akun aktif (bila tidak dicentang, pengguna tidak dapat masuk ke sistem)</span>
            </label>
          )}

          <div className="flex items-center gap-2 rounded-xl bg-[#FFF9F0] p-3 text-xs text-[#5A6B8A]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#008F83]" />
            <span>
              Undangan email, perubahan peran, penugasan cabang/kelas, dan penonaktifan akun otomatis menulis entri sebelum-sesudah di modul Audit.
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
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl bg-[#173FAD] px-5 text-sm font-semibold text-white hover:bg-[#102C7A]"
            >
              {editingStaff ? 'Simpan Perubahan Peran' : 'Kirim Undangan & Simpan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
