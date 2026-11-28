'use client';

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Layers,
  Plus,
  Search,
  Target,
} from 'lucide-react';
import {
  EmptyState,
  Modal,
  MontessoriAreaVisual,
  StatusChip,
} from '@/components/ui-primitives';
import { hasPermission, PERMISSIONS } from '@/lib/rbac';
import { cn } from '@/lib/utils';
import type {
  DemoRole,
  MontessoriArea,
  PaudAspectName,
  ProgramLevel,
  TeachingMaterial,
} from '@/lib/types';

interface BahanAjarViewProps {
  demoRole: DemoRole;
  materials: TeachingMaterial[];
  onAddMaterial: (material: TeachingMaterial) => void;
}

const MONTESSORI_AREAS: {
  area: MontessoriArea;
  subtitle: string;
}[] = [
  { area: 'Practical Life', subtitle: 'Kemandirian, koordinasi, merawat diri & lingkungan' },
  { area: 'Sensorial', subtitle: 'Diskriminasi ukuran, bentuk, tekstur, bunyi & warna' },
  { area: 'Bahasa', subtitle: 'Fonetik, perbendaharaan kata, kesiapan menulis & membaca' },
  { area: 'Matematika', subtitle: 'Kuantitas konkret, simbol angka & sistem desimal' },
  { area: 'Budaya dan Alam', subtitle: 'Botani, zoologi, geografi, seni & kepedulian alam' },
];

const PROGRAMS: ProgramLevel[] = ['Toddler', 'Playgroup', 'TK A', 'TK B'];

const PAUD_ASPECTS: PaudAspectName[] = [
  'Nilai Agama & Moral',
  'Fisik-Motorik',
  'Kognitif',
  'Bahasa',
  'Sosial-Emosional',
  'Seni',
];

export function BahanAjarView({
  demoRole,
  materials,
  onAddMaterial,
}: BahanAjarViewProps) {
  const [selectedArea, setSelectedArea] = useState<'Semua' | MontessoriArea>('Semua');
  const [selectedProgram, setSelectedProgram] = useState<'Semua' | ProgramLevel>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState<TeachingMaterial | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [name, setName] = useState('');
  const [area, setArea] = useState<MontessoriArea>('Practical Life');
  const [program, setProgram] = useState<ProgramLevel>('Playgroup');
  const [apparatus, setApparatus] = useState('');
  const [paudAspect, setPaudAspect] = useState<PaudAspectName>('Fisik-Motorik');
  const [objective, setObjective] = useState('');
  const [presentationSteps, setPresentationSteps] = useState('');
  const [formError, setFormError] = useState('');

  const canCreate = hasPermission(demoRole, PERMISSIONS.CURRICULUM_MANAGE);

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return materials.filter((item) => {
      if (selectedArea !== 'Semua' && item.area !== selectedArea) return false;
      if (selectedProgram !== 'Semua' && item.program !== selectedProgram) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.apparatus.toLowerCase().includes(q) ||
        item.paudAspect.toLowerCase().includes(q) ||
        item.objective.toLowerCase().includes(q)
      );
    });
  }, [materials, selectedArea, selectedProgram, searchQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !apparatus.trim() || !objective.trim()) {
      setFormError('Nama materi, apparatus Montessori, dan tujuan perkembangan wajib diisi.');
      return;
    }
    const created: TeachingMaterial = {
      id: `mat-${Date.now()}`,
      name: name.trim(),
      area,
      program,
      apparatus: apparatus.trim(),
      paudAspect,
      objective: objective.trim(),
      presentationSteps:
        presentationSteps.trim() ||
        '1. Siapkan matras kerja. 2. Demonstrasikan langkah perlahan tanpa bicara berlebih. 3. Persilakan anak mencoba mandiri dan kembalikan apparatus ke rak.',
    };
    onAddMaterial(created);
    setCreateOpen(false);
    setName('');
    setApparatus('');
    setObjective('');
    setPresentationSteps('');
    setFormError('');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#008F83]">
            Katalog Kurikulum Montessori
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-[#16233F]">
            Bahan Ajar 5 Area Montessori & Pemetaan Aspek PAUD
          </h2>
          <p className="mt-1 text-sm text-[#5A6B8A]">
            Panduan apparatus, jenjang program, tujuan perkembangan, dan langkah presentasi bagi fasilitator kelas.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="btn-press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white hover:bg-[#102C7A]"
          >
            <Plus className="h-4 w-4" />
            Tambah Bahan Ajar
          </button>
        )}
      </section>

      {/* 5 Montessori Area Cards */}
      <section aria-label="Ringkasan 5 area Montessori" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {MONTESSORI_AREAS.map(({ area: areaName, subtitle }) => {
          const count = materials.filter((m) => m.area === areaName).length;
          const active = selectedArea === areaName;
          return (
            <button
              key={areaName}
              type="button"
              onClick={() =>
                setSelectedArea((prev) => (prev === areaName ? 'Semua' : areaName))
              }
              className={cn(
                'btn-press flex flex-col items-start rounded-2xl border p-4 text-left transition-colors',
                active
                  ? 'border-[#173FAD] bg-[#EEF4FF]'
                  : 'border-[#E6EAF2] bg-white hover:border-[#BCE9D7]'
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <MontessoriAreaVisual area={areaName} />
                <span className="rounded-lg bg-[#FFF9F0] px-2 py-1 font-mono text-xs font-bold text-[#16233F]">
                  {count} materi
                </span>
              </div>
              <p className="mt-3 font-display text-sm font-bold text-[#16233F]">
                {areaName}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#5A6B8A]">
                {subtitle}
              </p>
            </button>
          );
        })}
      </section>

      {/* Filter Bar */}
      <section className="flex flex-col gap-3 rounded-2xl border border-[#E6EAF2] bg-white p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6B8A]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Cari bahan ajar atau apparatus"
            placeholder="Cari nama materi, apparatus, atau aspek PAUD..."
            className="h-11 w-full rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/60 pl-9 pr-3 text-sm text-[#16233F] placeholder:text-[#5A6B8A] focus:border-[#173FAD] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedProgram('Semua')}
            className={cn(
              'min-h-[40px] rounded-xl border px-3 text-xs font-semibold transition-colors',
              selectedProgram === 'Semua'
                ? 'border-[#173FAD] bg-[#173FAD] text-white'
                : 'border-[#E6EAF2] bg-white text-[#16233F] hover:bg-[#FFF9F0]'
            )}
          >
            Semua Jenjang
          </button>
          {PROGRAMS.map((prog) => (
            <button
              key={prog}
              type="button"
              onClick={() => setSelectedProgram(prog)}
              className={cn(
                'min-h-[40px] rounded-xl border px-3 text-xs font-semibold transition-colors',
                selectedProgram === prog
                  ? 'border-[#173FAD] bg-[#173FAD] text-white'
                  : 'border-[#E6EAF2] bg-white text-[#16233F] hover:bg-[#FFF9F0]'
              )}
            >
              {prog}
            </button>
          ))}
        </div>
      </section>

      {/* Catalog Grid */}
      {filteredMaterials.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Belum ada bahan ajar sesuai filter"
          description="Ubah filter area Montessori atau jenjang program, atau tambahkan materi presentasi baru untuk guru kelas."
          action={
            <button
              type="button"
              onClick={() => {
                setSelectedArea('Semua');
                setSelectedProgram('Semua');
                setSearchQuery('');
              }}
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl bg-[#173FAD] px-4 text-sm font-semibold text-white"
            >
              Tampilkan Semua Bahan Ajar
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredMaterials.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E6EAF2] bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <StatusChip label={item.area} tone="teal" />
                  <StatusChip label={item.program} tone="blue" />
                </div>

                <h3 className="mt-3 font-display text-base font-bold text-[#16233F]">
                  {item.name}
                </h3>

                <div className="mt-3 space-y-2 rounded-xl bg-[#FFF9F0] p-3 text-xs">
                  <div className="flex items-start gap-2">
                    <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#173FAD]" />
                    <div>
                      <span className="font-semibold text-[#16233F]">Apparatus: </span>
                      <span className="text-[#5A6B8A]">{item.apparatus}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#008F83]" />
                    <div>
                      <span className="font-semibold text-[#16233F]">Aspek PAUD: </span>
                      <span className="text-[#5A6B8A]">{item.paudAspect}</span>
                    </div>
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#5A6B8A]">
                  {item.objective}
                </p>
              </div>

              <div className="mt-4 border-t border-[#E6EAF2] pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedMaterial(item)}
                  className="btn-press inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#E6EAF2] bg-white px-3 text-xs font-semibold text-[#173FAD] hover:border-[#173FAD] hover:bg-[#F4F8FD]"
                >
                  Lihat Panduan Presentasi
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Presentation Guide Modal */}
      <Modal
        open={Boolean(selectedMaterial)}
        onClose={() => setSelectedMaterial(null)}
        title={selectedMaterial?.name || 'Panduan Presentasi'}
        subtitle={
          selectedMaterial
            ? `${selectedMaterial.area} · Jenjang ${selectedMaterial.program}`
            : undefined
        }
      >
        {selectedMaterial && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E6EAF2] bg-[#FFF9F0] p-3.5">
                <p className="text-xs font-semibold text-[#5A6B8A]">Apparatus Montessori</p>
                <p className="mt-1 font-semibold text-[#16233F]">
                  {selectedMaterial.apparatus}
                </p>
              </div>
              <div className="rounded-xl border border-[#E6EAF2] bg-[#FFF9F0] p-3.5">
                <p className="text-xs font-semibold text-[#5A6B8A]">Aspek Perkembangan PAUD</p>
                <p className="mt-1 font-semibold text-[#16233F]">
                  {selectedMaterial.paudAspect}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#E6EAF2] bg-white p-4">
              <p className="text-xs font-semibold text-[#008F83]">Tujuan Perkembangan</p>
              <p className="mt-1 leading-relaxed text-[#16233F]">
                {selectedMaterial.objective}
              </p>
            </div>

            <div className="rounded-xl border border-[#BCE9D7] bg-[#F4FBF8] p-4">
              <p className="text-xs font-semibold text-[#00695F]">
                Langkah Presentasi Guru
              </p>
              <p className="mt-1.5 leading-relaxed text-[#16233F]">
                {selectedMaterial.presentationSteps}
              </p>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Material Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tambah Bahan Ajar Montessori"
        subtitle="Materi baru akan langsung tersedia di katalog kurikulum dan formulir Daily Reports."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-[#F2C6C4] bg-[#FDECEA] px-3.5 py-2.5 text-xs font-medium text-[#B3261E]">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="mat-name" className="block text-xs font-semibold text-[#16233F]">
              Nama Materi / Aktivitas
            </label>
            <input
              id="mat-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Bingkai Baju Kancing Besar"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="mat-area" className="block text-xs font-semibold text-[#16233F]">
                Area Montessori
              </label>
              <select
                id="mat-area"
                value={area}
                onChange={(e) => setArea(e.target.value as MontessoriArea)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
              >
                {MONTESSORI_AREAS.map((a) => (
                  <option key={a.area} value={a.area}>
                    {a.area}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="mat-program" className="block text-xs font-semibold text-[#16233F]">
                Jenjang Program
              </label>
              <select
                id="mat-program"
                value={program}
                onChange={(e) => setProgram(e.target.value as ProgramLevel)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
              >
                {PROGRAMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="mat-apparatus" className="block text-xs font-semibold text-[#16233F]">
                Apparatus Montessori
              </label>
              <input
                id="mat-apparatus"
                type="text"
                value={apparatus}
                onChange={(e) => setApparatus(e.target.value)}
                placeholder="Contoh: Dressing Frame (Large Buttons)"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] px-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="mat-aspect" className="block text-xs font-semibold text-[#16233F]">
                Aspek Perkembangan PAUD
              </label>
              <select
                id="mat-aspect"
                value={paudAspect}
                onChange={(e) => setPaudAspect(e.target.value as PaudAspectName)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E6EAF2] bg-white px-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
              >
                {PAUD_ASPECTS.map((asp) => (
                  <option key={asp} value={asp}>
                    {asp}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="mat-objective" className="block text-xs font-semibold text-[#16233F]">
              Tujuan Perkembangan
            </label>
            <textarea
              id="mat-objective"
              rows={2}
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="Jelaskan keterampilan utama yang dibangun melalui apparatus ini"
              className="mt-1.5 w-full rounded-xl border border-[#E6EAF2] p-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="mat-steps" className="block text-xs font-semibold text-[#16233F]">
              Langkah Presentasi Singkat
            </label>
            <textarea
              id="mat-steps"
              rows={3}
              value={presentationSteps}
              onChange={(e) => setPresentationSteps(e.target.value)}
              placeholder="1. Bawa bingkai ke meja kerja. 2. Tunjukkan cara membuka kancing perlahan..."
              className="mt-1.5 w-full rounded-xl border border-[#E6EAF2] p-3 text-sm text-[#16233F] focus:border-[#173FAD] focus:outline-none"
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
              className="btn-press inline-flex min-h-[44px] items-center rounded-xl bg-[#173FAD] px-5 text-sm font-semibold text-white hover:bg-[#102C7A]"
            >
              Simpan Bahan Ajar
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
