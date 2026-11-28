'use client';

import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  Plus,
  Send,
} from 'lucide-react';
import { EmptyState, Modal, StatusChip } from '@/components/ui-primitives';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import { cn, formatShortDate } from '@/lib/utils';
import type { Branch, DemoRole, SchoolRuleDoc } from '@/lib/types';

interface PeraturanViewProps {
  demoRole: DemoRole;
  activeBranchId: string;
  branches: Branch[];
  rules: SchoolRuleDoc[];
  onAddRule: (rule: SchoolRuleDoc) => void;
  onSyncRuleToAilsa: (rule: SchoolRuleDoc) => void;
}

const CATEGORIES: SchoolRuleDoc['category'][] = [
  'Kehadiran',
  'Pembayaran SPP',
  'Kesehatan & Alergi',
  'Penjemputan',
  'Komunikasi',
];

export function PeraturanView({
  demoRole,
  activeBranchId,
  branches,
  rules,
  onAddRule,
  onSyncRuleToAilsa,
}: PeraturanViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | SchoolRuleDoc['category']>('Semua');
  const [createOpen, setCreateOpen] = useState(false);

  const [branchId, setBranchId] = useState(
    activeBranchId === 'all' ? branches[0]?.id || 'cabang-malang' : activeBranchId
  );
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<SchoolRuleDoc['category']>('Kehadiran');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [formError, setFormError] = useState('');

  const canManage = hasPermission(demoRole, PERMISSIONS.RULES_AILSA_MANAGE);

  const filteredRules = useMemo(
    () =>
      rules.filter((r) => {
        if (activeBranchId !== 'all' && r.branchId !== activeBranchId) return false;
        if (selectedCategory !== 'Semua' && r.category !== selectedCategory) return false;
        return true;
      }),
    [rules, activeBranchId, selectedCategory]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim() || !content.trim()) {
      setFormError('Judul peraturan, ringkasan, dan isi dokumen wajib diisi.');
      return;
    }
    const code = `PER-${String(rules.length + 1).padStart(2, '0')}`;
    onAddRule({
      id: `rule-${Date.now()}`,
      branchId,
      code,
      title: title.trim(),
      category,
      effectiveDate: '2026-11-27',
      summary: summary.trim(),
      content: content.trim(),
      referencedByAilsa: false,
    });
    setCreateOpen(false);
    setTitle('');
    setSummary('');
    setContent('');
    setFormError('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
            Kebijakan & Tata Tertib Resmi
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
            Dokumen Peraturan Sekolah yang Dapat Dirujuk Ailsa
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Simpan tata tertib cabang dan kirim langsung ke Bank Pengetahuan Ailsa agar jawaban WhatsApp orang tua selalu akurat sesuai kebijakan resmi.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => {
              setBranchId(
                activeBranchId === 'all'
                  ? branches[0]?.id || 'cabang-malang'
                  : activeBranchId
              );
              setCreateOpen(true);
            }}
            className="btn-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white hover:bg-[#102C7A]"
          >
            <Plus className="h-4 w-4" />
            Tambah Peraturan
          </button>
        )}
      </section>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategory('Semua')}
          className={cn(
            'min-h-[40px] rounded-xl border px-3.5 text-xs font-semibold',
            selectedCategory === 'Semua'
              ? 'border-[#173FAD] bg-[#173FAD] text-white'
              : 'border-[#E6EAF2] bg-white text-[#16233F]'
          )}
        >
          Semua Kategori
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={cn(
              'min-h-[40px] rounded-xl border px-3.5 text-xs font-semibold',
              selectedCategory === cat
                ? 'border-[#173FAD] bg-[#173FAD] text-white'
                : 'border-[#E6EAF2] bg-white text-[#16233F]'
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Rules List */}
      {filteredRules.length === 0 ? (
        <EmptyState
          icon={BookMarked}
          title="Belum ada dokumen peraturan di kategori ini"
          description="Tambahkan dokumen peraturan sekolah agar seluruh staf dan Ailsa merujuk pedoman yang seragam."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredRules.map((rule) => {
            const branch = branches.find((b) => b.id === rule.branchId);
            return (
              <article
                key={rule.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E6EAF2] bg-white p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-[#EEF4FF] px-2 py-0.5 font-mono text-xs font-bold text-[#173FAD]">
                        {rule.code}
                      </span>
                      <StatusChip label={rule.category} tone="blue" />
                    </div>
                    <StatusChip
                      label={
                        rule.referencedByAilsa
                          ? 'Dirujuk oleh Ailsa'
                          : 'Belum ke Ailsa'
                      }
                      tone={rule.referencedByAilsa ? 'teal' : 'neutral'}
                    />
                  </div>

                  <h3 className="mt-3 font-display text-base font-bold text-[#16233F]">
                    {rule.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#5A6B8A]">
                    {branch?.shortName} · Berlaku sejak {formatShortDate(rule.effectiveDate)}
                  </p>

                  <div className="mt-3 rounded-xl bg-[#FFF9F0] p-3 text-xs font-medium text-[#16233F]">
                    {rule.summary}
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#5A6B8A]">
                    {rule.content}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E6EAF2] pt-3">
                  {rule.referencedByAilsa ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#008F83]">
                      <CheckCircle2 className="h-4 w-4" />
                      Terhubung ke Bank Pengetahuan Ailsa
                    </span>
                  ) : (
                    <span className="text-xs text-[#5A6B8A]">
                      Siap disinkronkan ke Ailsa
                    </span>
                  )}

                  {canManage && !rule.referencedByAilsa && (
                    <button
                      type="button"
                      onClick={() => onSyncRuleToAilsa(rule)}
                      className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#008F83] px-3.5 text-xs font-semibold text-white hover:bg-[#006F66]"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Kirim ke Ailsa
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Rule Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tambah Dokumen Peraturan Sekolah"
        subtitle="Setelah tersimpan, Anda dapat menghubungkan dokumen ini ke Bank Pengetahuan Ailsa."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-[#F2C6C4] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="rule-branch" className="block text-xs font-semibold text-[#16233F]">
                Cabang
              </label>
              <select
                id="rule-branch"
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
              <label htmlFor="rule-cat" className="block text-xs font-semibold text-[#16233F]">
                Kategori Kebijakan
              </label>
              <select
                id="rule-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as SchoolRuleDoc['category'])}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="rule-title" className="block text-xs font-semibold text-[#16233F]">
              Judul Peraturan
            </label>
            <input
              id="rule-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Kebijakan Seragam & Pakaian Nyaman Montessori"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
            />
          </div>

          <div>
            <label htmlFor="rule-summary" className="block text-xs font-semibold text-[#16233F]">
              Ringkasan Singkat (1-2 kalimat)
            </label>
            <input
              id="rule-summary"
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Inti kebijakan yang cepat dipahami orang tua..."
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F]"
            />
          </div>

          <div>
            <label htmlFor="rule-content" className="block text-xs font-semibold text-[#16233F]">
              Isi Lengkap Dokumen
            </label>
            <textarea
              id="rule-content"
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Tuliskan aturan operasional lengkap beserta prosedur pengecualian..."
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
              Simpan Peraturan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
