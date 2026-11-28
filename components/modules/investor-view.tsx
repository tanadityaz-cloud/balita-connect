'use client';

import React, { useMemo } from 'react';
import {
  Building2,
  Eye,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { StatusChip } from '@/components/ui-primitives';
import { formatRupiah } from '@/lib/utils';
import type {
  AdmissionLead,
  Branch,
  CashBookEntry,
  Child,
  Invoice,
  ProgramLevel,
} from '@/lib/types';

interface InvestorViewProps {
  activeBranchId: string;
  branches: Branch[];
  childrenList: Child[];
  leads: AdmissionLead[];
  invoices: Invoice[];
  cashBook: CashBookEntry[];
}

const PROGRAMS: ProgramLevel[] = ['Toddler', 'Playgroup', 'TK A', 'TK B'];

export function InvestorView({
  activeBranchId,
  branches,
  childrenList,
  leads,
  invoices,
  cashBook,
}: InvestorViewProps) {
  const scopedBranches = useMemo(
    () =>
      activeBranchId === 'all'
        ? branches
        : branches.filter((b) => b.id === activeBranchId),
    [branches, activeBranchId]
  );

  const consolidated = useMemo(() => {
    const branchIds = new Set(scopedBranches.map((b) => b.id));
    const kids = childrenList.filter((c) => branchIds.has(c.branchId) && c.status === 'Aktif');
    const brLeads = leads.filter((l) => branchIds.has(l.branchId));
    const activePipeline = brLeads.filter(
      (l) => l.stage !== 'terdaftar' && l.stage !== 'tidak_lanjut'
    ).length;
    const brInvoices = invoices.filter((i) => branchIds.has(i.branchId));
    const totalBilled = brInvoices.reduce((s, i) => s + i.amount, 0);
    const totalPaid = brInvoices
      .filter((i) => i.status === 'lunas')
      .reduce((s, i) => s + i.amount, 0);
    const brCash = cashBook.filter((c) => branchIds.has(c.branchId));
    const cashIn = brCash
      .filter((c) => c.type === 'masuk')
      .reduce((s, c) => s + c.amount, 0);
    const cashOut = brCash
      .filter((c) => c.type === 'keluar')
      .reduce((s, c) => s + c.amount, 0);

    return {
      totalKids: kids.length,
      activePipeline,
      totalBilled,
      totalPaid,
      collectionRate: totalBilled ? Math.round((totalPaid / totalBilled) * 100) : 0,
      cashIn,
      cashOut,
      netCash: cashIn - cashOut,
    };
  }, [scopedBranches, childrenList, leads, invoices, cashBook]);

  const branchCards = useMemo(() => {
    return scopedBranches.map((br) => {
      const kids = childrenList.filter((c) => c.branchId === br.id && c.status === 'Aktif');
      const brInv = invoices.filter((i) => i.branchId === br.id);
      const billed = brInv.reduce((s, i) => s + i.amount, 0);
      const paid = brInv
        .filter((i) => i.status === 'lunas')
        .reduce((s, i) => s + i.amount, 0);
      const brCash = cashBook.filter((c) => c.branchId === br.id);
      const cashIn = brCash
        .filter((c) => c.type === 'masuk')
        .reduce((s, c) => s + c.amount, 0);
      const cashOut = brCash
        .filter((c) => c.type === 'keluar')
        .reduce((s, c) => s + c.amount, 0);
      const brLeads = leads.filter(
        (l) =>
          l.branchId === br.id &&
          l.stage !== 'terdaftar' &&
          l.stage !== 'tidak_lanjut'
      ).length;

      const byProgram = PROGRAMS.map((p) => ({
        program: p,
        count: kids.filter((c) => c.program === p).length,
      }));

      return {
        branch: br,
        studentCount: kids.length,
        activeLeads: brLeads,
        billed,
        paid,
        collectionRate: billed ? Math.round((paid / billed) * 100) : 0,
        cashIn,
        cashOut,
        netCash: cashIn - cashOut,
        byProgram,
      };
    });
  }, [scopedBranches, childrenList, invoices, cashBook, leads]);

  const maxRevenue = Math.max(
    ...branchCards.map((b) => Math.max(b.billed, b.cashIn)),
    1
  );

  return (
    <div className="space-y-6">
      {/* Strictly Read-Only Banner */}
      <section className="rounded-2xl bg-[#102C7A] p-6 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 rounded-lg bg-white/12 px-2.5 py-1 text-xs font-semibold text-[#BCE9D7]">
              <Eye className="h-3.5 w-3.5" />
              Mode Baca-Saja (Read-Only) · Pemegang Saham & Owner
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold">
              Ringkasan Pertumbuhan Siswa & Pendapatan per Cabang
            </h2>
            <p className="mt-1 text-sm text-[#D6E1FA]">
              Seluruh angka di bawah dihitung langsung dari data operasional cabang aktif tanpa menyertakan data medis atau identitas pribadi anak.
            </p>
          </div>
        </div>
      </section>

      {/* Consolidated Top Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E6EAF2] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#5A6B8A]">Siswa Aktif</p>
            <Users className="h-4 w-4 text-[#173FAD]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#16233F]">
            {consolidated.totalKids} anak
          </p>
          <p className="mt-1 text-xs text-[#008F83]">
            +{consolidated.activePipeline} prospek aktif di Admission
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6EAF2] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#5A6B8A]">SPP Terkumpul</p>
            <Wallet className="h-4 w-4 text-[#008F83]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#16233F]">
            {formatRupiah(consolidated.totalPaid)}
          </p>
          <p className="mt-1 text-xs text-[#5A6B8A]">
            {consolidated.collectionRate}% dari {formatRupiah(consolidated.totalBilled)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6EAF2] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#5A6B8A]">Total Kas Masuk</p>
            <TrendingUp className="h-4 w-4 text-[#173FAD]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#16233F]">
            {formatRupiah(consolidated.cashIn)}
          </p>
          <p className="mt-1 text-xs text-[#5A6B8A]">
            Kas keluar: {formatRupiah(consolidated.cashOut)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#BCE9D7] bg-[#F4FBF8] p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#00695F]">Arus Kas Bersih</p>
            <Building2 className="h-4 w-4 text-[#008F83]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-[#00695F]">
            {formatRupiah(consolidated.netCash)}
          </p>
          <p className="mt-1 text-xs text-[#5A6B8A]">
            Cakupan {scopedBranches.length} cabang aktif
          </p>
        </div>
      </section>

      {/* Revenue Comparison Bars */}
      <section className="rounded-2xl border border-[#E6EAF2] bg-white p-5">
        <h3 className="font-display text-base font-bold text-[#16233F]">
          Cabang mana yang menyumbang realisasi SPP dan kas masuk tertinggi?
        </h3>
        <div className="mt-4 space-y-4">
          {branchCards.map((item) => {
            const paidPct = Math.round((item.paid / maxRevenue) * 100);
            const cashPct = Math.round((item.cashIn / maxRevenue) * 100);
            return (
              <div key={item.branch.id} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#16233F]">
                    {item.branch.shortName} ({item.studentCount} siswa aktif)
                  </span>
                  <span className="font-mono text-[#5A6B8A]">
                    SPP Lunas {formatRupiah(item.paid)} · Kas Masuk {formatRupiah(item.cashIn)}
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-[#EEF2F7]">
                  <div
                    className="h-full rounded-full bg-[#173FAD]"
                    style={{ width: `${Math.max(cashPct, item.cashIn > 0 ? 6 : 0)}%` }}
                  />
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF2F7]">
                  <div
                    className="h-full rounded-full bg-[#008F83]"
                    style={{ width: `${Math.max(paidPct, item.paid > 0 ? 6 : 0)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#5A6B8A]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#173FAD]" />
            Total Kas Masuk Cabang
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#008F83]" />
            Realisasi SPP Lunas
          </span>
        </div>
      </section>

      {/* Per-Branch Detail Cards */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {branchCards.map((item) => (
          <article
            key={item.branch.id}
            className="rounded-2xl border border-[#E6EAF2] bg-white p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="font-display text-base font-bold text-[#16233F]">
                  {item.branch.shortName}
                </h4>
                <p className="text-xs text-[#5A6B8A]">
                  {item.branch.city} · {item.branch.activeYear}
                </p>
              </div>
              <StatusChip
                label={`Kolektibilitas ${item.collectionRate}%`}
                tone={item.collectionRate >= 70 ? 'teal' : 'amber'}
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl bg-[#FFF9F0] p-3 text-xs">
              <div>
                <p className="text-[#5A6B8A]">Siswa Aktif</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[#16233F]">
                  {item.studentCount} anak
                </p>
              </div>
              <div>
                <p className="text-[#5A6B8A]">Lead Berjalan</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[#173FAD]">
                  {item.activeLeads} prospek
                </p>
              </div>
              <div>
                <p className="text-[#5A6B8A]">SPP Lunas</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[#008F83]">
                  {formatRupiah(item.paid)}
                </p>
              </div>
              <div>
                <p className="text-[#5A6B8A]">Kas Bersih</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[#16233F]">
                  {formatRupiah(item.netCash)}
                </p>
              </div>
            </div>

            <div className="mt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5A6B8A]">
                Komposisi Program
              </p>
              <div className="mt-2 grid grid-cols-4 gap-1.5 text-center text-xs">
                {item.byProgram.map((bp) => (
                  <div
                    key={bp.program}
                    className="rounded-lg border border-[#E6EAF2] py-1.5"
                  >
                    <p className="font-mono font-bold text-[#16233F]">{bp.count}</p>
                    <p className="text-[10px] text-[#5A6B8A]">{bp.program}</p>
                  </div>
                ))}
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
