'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { EmptyState, StatusChip } from '@/components/ui-primitives';
import { cn } from '@/lib/utils';
import type { AuditEntityType, AuditLogEntry, Branch } from '@/lib/types';

interface AuditViewProps {
  activeBranchId: string;
  branches: Branch[];
  auditLogs: AuditLogEntry[];
}

const ACTION_FILTERS: ('Semua' | AuditLogEntry['action'])[] = [
  'Semua',
  'Akses Data Anak',
  'Ditolak RBAC',
  'Buat',
  'Ubah',
  'Setujui',
  'Terbitkan',
  'Hapus',
];

const ENTITY_FILTERS: { id: 'semua' | AuditEntityType; label: string }[] = [
  { id: 'semua', label: 'Semua Entitas' },
  { id: 'anak', label: 'Data Anak' },
  { id: 'tagihan', label: 'Tagihan SPP' },
  { id: 'laporan_harian', label: 'Laporan Harian' },
  { id: 'buku_kas', label: 'Buku Kas' },
];

function getActionTone(action: AuditLogEntry['action']) {
  if (action === 'Akses Data Anak') return 'amber' as const;
  if (action === 'Terbitkan' || action === 'Setujui') return 'teal' as const;
  if (action === 'Hapus' || action === 'Ditolak RBAC') return 'red' as const;
  return 'blue' as const;
}

function inferEntityType(log: AuditLogEntry): AuditEntityType {
  if (log.entityType) return log.entityType;
  const mod = log.module.toLowerCase();
  if (mod.includes('anak') || mod.includes('absensi') || mod.includes('admission')) {
    return 'anak';
  }
  if (mod.includes('daily') || mod.includes('laporan')) {
    return 'laporan_harian';
  }
  if (mod.includes('keuangan')) {
    return log.targetLabel.toLowerCase().includes('buku kas') ? 'buku_kas' : 'tagihan';
  }
  return 'sistem';
}

export function AuditView({
  activeBranchId,
  branches,
  auditLogs,
}: AuditViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] =
    useState<'Semua' | AuditLogEntry['action']>('Semua');
  const [entityFilter, setEntityFilter] =
    useState<'semua' | AuditEntityType>('semua');
  const [onlyChildData, setOnlyChildData] = useState(false);

  const branchLogs = useMemo(
    () =>
      auditLogs.filter(
        (log) =>
          activeBranchId === 'all' ||
          log.branchId === 'all' ||
          log.branchId === activeBranchId
      ),
    [auditLogs, activeBranchId]
  );

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return branchLogs.filter((log) => {
      if (onlyChildData && !log.isChildDataAccess) return false;
      if (actionFilter !== 'Semua' && log.action !== actionFilter) return false;
      if (entityFilter !== 'semua' && inferEntityType(log) !== entityFilter) {
        return false;
      }
      if (!q) return true;
      const changesMatch = (log.changes || []).some(
        (c) =>
          c.field.toLowerCase().includes(q) ||
          c.before.toLowerCase().includes(q) ||
          c.after.toLowerCase().includes(q)
      );
      return (
        log.actorName.toLowerCase().includes(q) ||
        log.module.toLowerCase().includes(q) ||
        log.targetLabel.toLowerCase().includes(q) ||
        log.detail.toLowerCase().includes(q) ||
        changesMatch
      );
    });
  }, [branchLogs, onlyChildData, actionFilter, entityFilter, searchQuery]);

  const childAccessCount = branchLogs.filter((l) => l.isChildDataAccess).length;
  const serverVerifiedCount = branchLogs.filter((l) => l.verifiedByServer).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
            Tata Kelola, Integritas Server &amp; Perlindungan Data Anak
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
            Jejak Audit (Audit Trail) Sebelum-Sesudah &amp; Akses Sensitif
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Setiap perubahan data anak, tagihan SPP, laporan harian, dan buku kas mencatat siapa mengubah apa, kapan, serta perbandingan nilai sebelum dan sesudah (baca-saja dan tidak dapat diubah di Firestore).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusChip label={`${branchLogs.length} catatan log`} tone="blue" />
          <StatusChip
            label={`${serverVerifiedCount} tervalidasi server`}
            tone="teal"
          />
          <StatusChip
            label={`${childAccessCount} akses data anak`}
            tone="amber"
          />
        </div>
      </section>

      {/* Filter Bar */}
      <section className="space-y-3 rounded-2xl border border-[#E6EAF2] bg-white p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6B8A]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Cari jejak audit"
              placeholder="Cari nama staf, modul, anak, nomor kwitansi, atau nilai sebelum/sesudah..."
              className="h-11 w-full rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/60 pl-9 pr-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setOnlyChildData((v) => !v)}
            className={cn(
              'btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition-colors',
              onlyChildData
                ? 'border-[#D97706] bg-[#FEF3C7] text-[#92400E]'
                : 'border-[#E6EAF2] bg-white text-[#16233F] hover:bg-[#FFF9F0]'
            )}
          >
            <ShieldAlert className="h-4 w-4" />
            {onlyChildData
              ? 'Filter Aktif: Khusus Akses Data Anak'
              : 'Tampilkan Khusus Akses Data Anak'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-[#E6EAF2] pb-3">
          <span className="text-xs font-semibold text-[#5A6B8A]">Entitas:</span>
          {ENTITY_FILTERS.map((ent) => (
            <button
              key={ent.id}
              type="button"
              onClick={() => setEntityFilter(ent.id)}
              className={cn(
                'min-h-[36px] rounded-xl border px-3 text-xs font-semibold transition-colors',
                entityFilter === ent.id
                  ? 'border-[#008F83] bg-[#008F83] text-white'
                  : 'border-[#E6EAF2] bg-white text-[#16233F] hover:bg-[#FFF9F0]'
              )}
            >
              {ent.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#5A6B8A]">Aksi:</span>
          {ACTION_FILTERS.map((act) => (
            <button
              key={act}
              type="button"
              onClick={() => setActionFilter(act)}
              className={cn(
                'min-h-[36px] rounded-xl border px-3 text-xs font-semibold transition-colors',
                actionFilter === act
                  ? 'border-[#173FAD] bg-[#173FAD] text-white'
                  : 'border-[#E6EAF2] bg-white text-[#16233F] hover:bg-[#FFF9F0]'
              )}
            >
              {act}
            </button>
          ))}
        </div>
      </section>

      {/* Audit Timeline / Table */}
      {filteredLogs.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="Tidak ada catatan audit sesuai filter"
          description="Setiap tambah atau ubah data anak, tagihan SPP, laporan harian, dan buku kas otomatis menulis entri sebelum-sesudah di sini."
        />
      ) : (
        <section className="overflow-hidden rounded-2xl border border-[#E6EAF2] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-[#FFF9F0] text-xs font-semibold text-[#5A6B8A]">
                <tr>
                  <th className="px-5 py-3">Waktu</th>
                  <th className="px-4 py-3">Siapa (Pengguna &amp; Peran)</th>
                  <th className="px-4 py-3">Modul &amp; Aksi</th>
                  <th className="px-4 py-3">Objek &amp; Perubahan (Sebelum -&gt; Sesudah)</th>
                  <th className="px-4 py-3">Cabang</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EAF2]">
                {filteredLogs.map((log) => {
                  const branch = branches.find((b) => b.id === log.branchId);
                  const hasDiffs =
                    Array.isArray(log.changes) && log.changes.length > 0;
                  return (
                    <tr
                      key={log.id}
                      className={cn(
                        'hover:bg-[#FFF9F0]/50',
                        log.isChildDataAccess && 'bg-[#FFFDF7]'
                      )}
                    >
                      <td className="px-5 py-4 align-top">
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#5A6B8A]">
                          <Clock className="h-3.5 w-3.5 shrink-0" />
                          {log.timestamp}
                        </span>
                        {log.verifiedByServer && (
                          <div className="mt-1.5">
                            <StatusChip label="Validasi Server" tone="sage" />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 align-top">
                        <p className="font-semibold text-[#16233F]">
                          {log.actorName}
                        </p>
                        <p className="text-xs text-[#5A6B8A]">{log.actorRole}</p>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusChip label={log.module} tone="neutral" />
                          <StatusChip
                            label={log.action}
                            tone={getActionTone(log.action)}
                          />
                        </div>
                        {log.isChildDataAccess && (
                          <p className="mt-1.5 text-[11px] font-semibold text-[#92400E]">
                            Data Anak Terlindungi
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4 align-top">
                        <p className="font-semibold text-[#16233F]">
                          {log.targetLabel}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#5A6B8A]">
                          {log.detail}
                        </p>

                        {hasDiffs ? (
                          <div className="mt-2.5 space-y-1.5 rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-2.5">
                            {log.changes!.map((chg, idx) => (
                              <div
                                key={`${log.id}-chg-${idx}`}
                                className="flex flex-wrap items-center gap-1.5 text-xs"
                              >
                                <span className="font-semibold text-[#16233F]">
                                  {chg.field}:
                                </span>
                                <span className="rounded bg-[#FDECEA] px-1.5 py-0.5 font-mono text-[11px] text-[#B3261E] line-through">
                                  {chg.before}
                                </span>
                                <ArrowRight className="h-3 w-3 shrink-0 text-[#5A6B8A]" />
                                <span className="rounded bg-[#E6F6F2] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#0E4D45]">
                                  {chg.after}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (log.beforeSummary || log.afterSummary) ? (
                          <div className="mt-2 grid grid-cols-1 gap-1.5 rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/60 p-2.5 text-[11px] sm:grid-cols-2">
                            {log.beforeSummary && (
                              <div>
                                <span className="font-semibold text-[#5A6B8A]">
                                  Sebelum:{' '}
                                </span>
                                <span className="text-[#16233F]">
                                  {log.beforeSummary}
                                </span>
                              </div>
                            )}
                            {log.afterSummary && (
                              <div>
                                <span className="font-semibold text-[#008F83]">
                                  Sesudah:{' '}
                                </span>
                                <span className="text-[#16233F]">
                                  {log.afterSummary}
                                </span>
                              </div>
                            )}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-4 py-4 align-top text-xs text-[#5A6B8A]">
                        {branch?.shortName ||
                          (log.branchId === 'all' ? 'Semua Cabang' : log.branchId)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
