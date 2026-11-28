'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Plus,
  UserCheck,
} from 'lucide-react';
import { Modal, StatusChip } from '@/components/ui-primitives';
import { cn, formatShortDate } from '@/lib/utils';
import type { AdmissionLead, LeadStage, ProgramLevel } from '@/lib/types';

const STAGES: { id: LeadStage; label: string; tone: 'blue' | 'amber' | 'teal' | 'neutral' }[] = [
  { id: 'lead_baru', label: 'Lead Baru', tone: 'blue' },
  { id: 'trial_terjadwal', label: 'Trial Terjadwal', tone: 'amber' },
  { id: 'tindak_lanjut', label: 'Tindak Lanjut', tone: 'blue' },
  { id: 'terdaftar', label: 'Terdaftar', tone: 'teal' },
  { id: 'tidak_lanjut', label: 'Tidak Lanjut', tone: 'neutral' },
];

interface AdmissionViewProps {
  leads: AdmissionLead[];
  activeBranchId: string;
  onMoveLead: (leadId: string, nextStage: LeadStage) => void;
  onAddLead: (lead: AdmissionLead) => void;
  onConvertLeadToChild: (lead: AdmissionLead) => void;
}

export function AdmissionView({
  leads,
  activeBranchId,
  onMoveLead,
  onAddLead,
  onConvertLeadToChild,
}: AdmissionViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    childName: '',
    ageLabel: '',
    targetProgram: 'Playgroup' as ProgramLevel,
    parentName: '',
    parentPhone: '',
    source: 'WhatsApp Ailsa' as AdmissionLead['source'],
    followupDate: '2026-12-02',
    notes: '',
  });

  const scopedLeads = leads.filter(
    (l) => activeBranchId === 'all' || l.branchId === activeBranchId
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.childName.trim() || !form.parentName.trim()) {
      setFormError('Nama calon anak dan nama orang tua wajib diisi.');
      return;
    }
    onAddLead({
      id: `lead-${Date.now()}`,
      branchId: activeBranchId === 'all' ? 'cabang-malang' : activeBranchId,
      childName: form.childName.trim(),
      ageLabel: form.ageLabel.trim() || '3 thn',
      targetProgram: form.targetProgram,
      parentName: form.parentName.trim(),
      parentPhone: form.parentPhone.trim() || '0812-0000-0000',
      source: form.source,
      stage: 'lead_baru',
      followupDate: form.followupDate,
      notes: form.notes.trim() || 'Lead baru dicatat melalui modul Admission.',
    });
    setModalOpen(false);
    setFormError('');
    setForm({
      childName: '',
      ageLabel: '',
      targetProgram: 'Playgroup',
      parentName: '',
      parentPhone: '',
      source: 'WhatsApp Ailsa',
      followupDate: '2026-12-02',
      notes: '',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 rounded-[20px] border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-[#16233F]">
            Pipeline Penerimaan Siswa Baru
          </h2>
          <p className="mt-0.5 text-sm text-[#5A6B8A]">
            Kelola calon siswa dari masuk hingga terdaftar. Lead berstatus Terdaftar dapat langsung dikonversi menjadi Data Anak.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="btn-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#102C7A] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Tambah Lead
        </button>
      </div>

      {/* Responsive 5-Stage Kanban Board */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        {STAGES.map((stage) => {
          const cards = scopedLeads.filter((l) => l.stage === stage.id);
          return (
            <section
              key={stage.id}
              aria-label={`Kolom ${stage.label}`}
              className="flex flex-col rounded-[18px] border border-[#E6EAF2] bg-white/85 p-3.5"
            >
              <div className="flex items-center justify-between pb-3">
                <h3 className="font-display text-sm font-bold text-[#16233F]">
                  {stage.label}
                </h3>
                <StatusChip label={`${cards.length}`} tone={stage.tone} />
              </div>

              <div className="flex-1 space-y-3">
                {cards.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#DCE3EE] bg-[#FFF9F0]/40 px-3 py-6 text-center text-xs text-[#5A6B8A]">
                    Belum ada calon siswa di tahap ini.
                  </div>
                ) : (
                  cards.map((lead) => (
                    <article
                      key={lead.id}
                      className="rounded-2xl border border-[#E6EAF2] bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-display text-sm font-bold text-[#16233F]">
                            {lead.childName}
                          </p>
                          <p className="text-xs text-[#5A6B8A]">
                            {lead.ageLabel} · {lead.targetProgram}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 space-y-1 text-xs text-[#5A6B8A]">
                        <p className="font-medium text-[#16233F]">
                          {lead.parentName}
                        </p>
                        <p>Sumber: {lead.source}</p>
                        <p className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#173FAD]" />
                          Tindak lanjut: {formatShortDate(lead.followupDate)}
                        </p>
                      </div>

                      {lead.notes && (
                        <p className="mt-2.5 rounded-xl bg-[#FFF9F0] p-2.5 text-xs leading-relaxed text-[#16233F]">
                          {lead.notes}
                        </p>
                      )}

                      {/* Stage Switcher Control */}
                      <div className="mt-3.5 space-y-2 border-t border-[#E6EAF2] pt-3">
                        <label
                          htmlFor={`move-${lead.id}`}
                          className="block text-[11px] font-semibold text-[#5A6B8A]"
                        >
                          Pindah tahap
                        </label>
                        <select
                          id={`move-${lead.id}`}
                          value={lead.stage}
                          onChange={(e) =>
                            onMoveLead(lead.id, e.target.value as LeadStage)
                          }
                          className="min-h-[40px] w-full rounded-xl border border-[#D4DCEB] bg-white px-2.5 text-xs font-semibold text-[#16233F] focus:border-[#173FAD] focus:outline-none"
                        >
                          {STAGES.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>

                        {lead.stage === 'terdaftar' &&
                          (lead.convertedChildId ? (
                            <div className="flex items-center gap-1.5 rounded-xl bg-[#F2FBF7] px-3 py-2 text-xs font-semibold text-[#0E4D45]">
                              <CheckCircle2 className="h-4 w-4 text-[#008F83]" />
                              Sudah masuk Data Anak
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onConvertLeadToChild(lead)}
                              className="btn-press flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#008F83] px-3 py-2 text-xs font-semibold text-white hover:bg-[#00776D]"
                            >
                              <UserCheck className="h-4 w-4" />
                              Jadikan Data Anak
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          ))}
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Add Lead Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Tambah Lead Admission Baru"
        subtitle="Catat calon siswa baru untuk ditindaklanjuti oleh tim cabang."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-[#F6C5C0] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="lead-child" className="block text-sm font-semibold text-[#16233F]">
                Nama Calon Anak
              </label>
              <input
                id="lead-child"
                type="text"
                value={form.childName}
                onChange={(e) => setForm({ ...form, childName: e.target.value })}
                placeholder="Nama calon anak"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="lead-age" className="block text-sm font-semibold text-[#16233F]">
                Usia Anak
              </label>
              <input
                id="lead-age"
                type="text"
                value={form.ageLabel}
                onChange={(e) => setForm({ ...form, ageLabel: e.target.value })}
                placeholder="Contoh: 3 thn 2 bln"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="lead-parent" className="block text-sm font-semibold text-[#16233F]">
                Nama Orang Tua
              </label>
              <input
                id="lead-parent"
                type="text"
                value={form.parentName}
                onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                placeholder="Nama Ibu / Ayah"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="lead-phone" className="block text-sm font-semibold text-[#16233F]">
                Nomor WhatsApp
              </label>
              <input
                id="lead-phone"
                type="tel"
                value={form.parentPhone}
                onChange={(e) => setForm({ ...form, parentPhone: e.target.value })}
                placeholder="08xx-xxxx-xxxx"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="lead-prog" className="block text-sm font-semibold text-[#16233F]">
                Program Tujuan
              </label>
              <select
                id="lead-prog"
                value={form.targetProgram}
                onChange={(e) =>
                  setForm({ ...form, targetProgram: e.target.value as ProgramLevel })
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm"
              >
                <option value="Toddler">Toddler</option>
                <option value="Playgroup">Playgroup</option>
                <option value="TK A">TK A</option>
                <option value="TK B">TK B</option>
              </select>
            </div>
            <div>
              <label htmlFor="lead-src" className="block text-sm font-semibold text-[#16233F]">
                Sumber Lead
              </label>
              <select
                id="lead-src"
                value={form.source}
                onChange={(e) =>
                  setForm({
                    ...form,
                    source: e.target.value as AdmissionLead['source'],
                  })
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3.5 text-sm"
              >
                <option value="WhatsApp Ailsa">WhatsApp Ailsa</option>
                <option value="Instagram">Instagram</option>
                <option value="Referensi Wali">Referensi Wali</option>
                <option value="Kunjungan Langsung">Kunjungan Langsung</option>
              </select>
            </div>
            <div>
              <label htmlFor="lead-date" className="block text-sm font-semibold text-[#16233F]">
                Tanggal Tindak Lanjut
              </label>
              <input
                id="lead-date"
                type="date"
                value={form.followupDate}
                onChange={(e) => setForm({ ...form, followupDate: e.target.value })}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="lead-notes" className="block text-sm font-semibold text-[#16233F]">
              Catatan Awal
            </label>
            <textarea
              id="lead-notes"
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Pertanyaan orang tua, jadwal kunjungan yang diinginkan, dsb."
              className="mt-1.5 w-full rounded-xl border border-[#D4DCEB] p-3.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-[#E6EAF2] pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-press min-h-[44px] rounded-xl border border-[#E6EAF2] px-4 py-2 text-sm font-semibold text-[#16233F]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn-press min-h-[44px] rounded-xl bg-[#173FAD] px-5 py-2 text-sm font-semibold text-white hover:bg-[#102C7A]"
            >
              Simpan Lead
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
