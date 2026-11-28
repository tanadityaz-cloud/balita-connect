'use client';

import React, { useState } from 'react';
import {
  Building2,
  MapPin,
  Pencil,
  Phone,
  Plus,
  UserCheck,
} from 'lucide-react';
import { Modal, StatusChip } from '@/components/ui-primitives';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import type { Branch, Child, DemoRole, StaffMember } from '@/lib/types';

interface CabangViewProps {
  demoRole: DemoRole;
  activeBranchId: string;
  organizationName: string;
  branches: Branch[];
  childrenList: Child[];
  staffList: StaffMember[];
  onSaveBranch: (branch: Branch, isNew: boolean) => void;
  onUpdateOrganizationName: (name: string) => void;
  onSelectActiveBranch: (branchId: string) => void;
}

export function CabangView({
  demoRole,
  activeBranchId,
  organizationName,
  branches,
  childrenList,
  staffList,
  onSaveBranch,
  onUpdateOrganizationName,
  onSelectActiveBranch,
}: CabangViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [orgModalOpen, setOrgModalOpen] = useState(false);
  const [orgNameInput, setOrgNameInput] = useState(organizationName);

  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [principalName, setPrincipalName] = useState('');
  const [activeYear, setActiveYear] = useState('2026/2027');
  const [formError, setFormError] = useState('');

  const canManage = hasPermission(demoRole, PERMISSIONS.BRANCHES_MANAGE);

  const openCreate = () => {
    setEditingBranch(null);
    setName('');
    setShortName('');
    setCity('');
    setAddress('');
    setPhone('');
    setPrincipalName('');
    setActiveYear('2026/2027');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (branch: Branch) => {
    setEditingBranch(branch);
    setName(branch.name);
    setShortName(branch.shortName);
    setCity(branch.city);
    setAddress(branch.address);
    setPhone(branch.phone);
    setPrincipalName(branch.principalName);
    setActiveYear(branch.activeYear);
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !shortName.trim() || !city.trim()) {
      setFormError('Nama lengkap cabang, nama singkat, dan kota wajib diisi.');
      return;
    }

    const slug = shortName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const saved: Branch = {
      id: editingBranch?.id || `cabang-${slug || Date.now()}`,
      name: name.trim(),
      shortName: shortName.trim(),
      city: city.trim(),
      address: address.trim() || `Alamat ${shortName.trim()}`,
      phone: phone.trim() || '(0341) 000000',
      principalName: principalName.trim() || 'Kepala Cabang',
      activeYear: activeYear.trim() || '2026/2027',
    };

    onSaveBranch(saved, !editingBranch);
    setModalOpen(false);
  };

  const handleSaveOrg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgNameInput.trim()) return;
    onUpdateOrganizationName(orgNameInput.trim());
    setOrgModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Parent Organization Card */}
      <section className="rounded-2xl border border-[#E6EAF2] bg-white p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#173FAD] text-white">
              <Building2 className="h-6 w-6" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
                  Organisasi Induk
                </p>
                <StatusChip label={`${branches.length} Cabang Aktif`} tone="blue" />
              </div>
              <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
                {organizationName}
              </h2>
              <p className="mt-1 text-xs text-[#5A6B8A]">
                Organisasi Induk · Semua data siswa, keuangan, dan laporan terisolasi per cabang aktif.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canManage && (
              <button
                type="button"
                onClick={() => {
                  setOrgNameInput(organizationName);
                  setOrgModalOpen(true);
                }}
                className="btn-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E6EAF2] bg-white px-4 text-xs font-semibold text-[#16233F] hover:bg-[#FFF9F0]"
              >
                <Pencil className="h-3.5 w-3.5 text-[#173FAD]" />
                Ubah Organisasi
              </button>
            )}
            {canManage && (
              <button
                type="button"
                onClick={openCreate}
                className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white hover:bg-[#102C7A]"
              >
                <Plus className="h-4 w-4" />
                Tambah Cabang
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Branches Grid */}
      {branches.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center">
          <p className="font-display text-base font-bold text-[#16233F]">
            Belum ada cabang terdaftar
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#5A6B8A]">
            Tambahkan cabang pertama sekolah Anda agar siswa, kelas Montessori, dan tagihan SPP dapat dikelompokkan dengan rapi.
          </p>
          {canManage && (
            <button
              type="button"
              onClick={openCreate}
              className="btn-press mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-5 text-sm font-semibold text-white hover:bg-[#102C7A]"
            >
              <Plus className="h-4 w-4" />
              Tambah Cabang Pertama
            </button>
          )}
        </section>
      ) : (
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {branches.map((br) => {
          const kidsCount = childrenList.filter(
            (c) => c.branchId === br.id && c.status === 'Aktif'
          ).length;
          const staffCount = staffList.filter(
            (s) => s.branchId === br.id && s.active !== false
          ).length;
          const isCurrent = activeBranchId === br.id;

          return (
            <article
              key={br.id}
              className={`flex flex-col justify-between rounded-2xl border p-5 ${
                isCurrent
                  ? 'border-[#173FAD] bg-[#F4F8FD]'
                  : 'border-[#E6EAF2] bg-white'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#16233F]">
                      {br.name}
                    </h3>
                    <p className="text-xs text-[#5A6B8A]">
                      {br.shortName} · Tahun Ajaran {br.activeYear}
                    </p>
                  </div>
                  {isCurrent && <StatusChip label="Cabang Aktif" tone="teal" />}
                </div>

                <div className="mt-4 space-y-2 text-xs text-[#5A6B8A]">
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#173FAD]" />
                    <span>
                      {br.address}, {br.city}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-[#008F83]" />
                    <span>{br.phone}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#173FAD]" />
                    <span>Kepala Sekolah: {br.principalName}</span>
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[#FFF9F0] p-3 text-xs">
                  <div>
                    <p className="text-[#5A6B8A]">Siswa Aktif</p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-[#16233F]">
                      {kidsCount} anak
                    </p>
                  </div>
                  <div>
                    <p className="text-[#5A6B8A]">Staf Aktif</p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-[#16233F]">
                      {staffCount} orang
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E6EAF2] pt-3">
                <button
                  type="button"
                  onClick={() => onSelectActiveBranch(br.id)}
                  className="btn-press inline-flex min-h-[40px] flex-1 items-center justify-center rounded-xl border border-[#173FAD] bg-white px-3 text-xs font-semibold text-[#173FAD] hover:bg-[#EEF4FF]"
                >
                  {isCurrent ? 'Sedang Dipilih' : 'Fokus Cabang Ini'}
                </button>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => openEdit(br)}
                    className="btn-press inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#E6EAF2] bg-white px-3 text-xs font-semibold text-[#16233F] hover:bg-[#FFF9F0]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </section>
      )}

      {/* Add / Edit Branch Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBranch ? 'Edit Data Cabang' : 'Tambah Cabang Baru'}
        subtitle="Cabang yang ditambahkan otomatis muncul di pemilih cabang header dan filter seluruh modul."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-[#F2C6C4] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="br-name" className="block text-xs font-semibold text-[#16233F]">
              Nama Lengkap Cabang
            </label>
            <input
              id="br-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Balita Center Cabang Sidoarjo"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="br-short" className="block text-xs font-semibold text-[#16233F]">
                Nama Singkat
              </label>
              <input
                id="br-short"
                type="text"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="Cabang Sidoarjo"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
              />
            </div>
            <div>
              <label htmlFor="br-city" className="block text-xs font-semibold text-[#16233F]">
                Kota
              </label>
              <input
                id="br-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Sidoarjo"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="br-addr" className="block text-xs font-semibold text-[#16233F]">
              Alamat Cabang
            </label>
            <input
              id="br-addr"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Jl. Taman Pinang Indah No. 8"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="br-phone" className="block text-xs font-semibold text-[#16233F]">
                Telepon
              </label>
              <input
                id="br-phone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(031) 8921144"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
              />
            </div>
            <div>
              <label htmlFor="br-principal" className="block text-xs font-semibold text-[#16233F]">
                Kepala Sekolah
              </label>
              <input
                id="br-principal"
                type="text"
                value={principalName}
                onChange={(e) => setPrincipalName(e.target.value)}
                placeholder="Ibu Maya Kusuma, S.Pd"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
              />
            </div>
            <div>
              <label htmlFor="br-year" className="block text-xs font-semibold text-[#16233F]">
                Tahun Ajaran
              </label>
              <input
                id="br-year"
                type="text"
                value={activeYear}
                onChange={(e) => setActiveYear(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
              />
            </div>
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
              {editingBranch ? 'Simpan Perubahan' : 'Tambah Cabang'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Organization Name Modal */}
      <Modal
        open={orgModalOpen}
        onClose={() => setOrgModalOpen(false)}
        title="Ubah Nama Organisasi Induk"
      >
        <form onSubmit={handleSaveOrg} className="space-y-4">
          <div>
            <label htmlFor="org-name" className="block text-xs font-semibold text-[#16233F]">
              Nama Organisasi Induk
            </label>
            <input
              id="org-name"
              type="text"
              value={orgNameInput}
              onChange={(e) => setOrgNameInput(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOrgModalOpen(false)}
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl border border-[#E6EAF2] px-4 text-sm font-semibold text-[#16233F]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl bg-[#173FAD] px-5 text-sm font-semibold text-white"
            >
              Simpan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
