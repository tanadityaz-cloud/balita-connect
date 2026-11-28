'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import {
  EmptyState,
  Modal,
  MontessoriAreaVisual,
  StatusChip,
} from '@/components/ui-primitives';
import {
  DAILY_FLOW_SCHEDULE,
  INITIAL_CYCLES,
} from '@/lib/seed-data';
import { cn, formatShortDate } from '@/lib/utils';
import type {
  AnecdotalNote,
  Child,
  DevelopmentalScreening,
  MontessoriArea,
  ProgramLevel,
  TeachingMaterial,
} from '@/lib/types';

interface AcademicViewProps {
  demoMode: boolean;
  materials: TeachingMaterial[];
  anecdotalNotes: AnecdotalNote[];
  screenings: DevelopmentalScreening[];
  childrenList: Child[];
  onAddAnecdotal: (note: AnecdotalNote) => void;
}

const AREA_METADATA: {
  area: MontessoriArea;
  goal: string;
  samplePerLevel: string;
  spanClass: string;
  surfaceClass: string;
}[] = [
  {
    area: 'Practical Life',
    goal: 'Kemandirian, konsentrasi, koordinasi mata-tangan, dan keteraturan rutinitas harian.',
    samplePerLevel:
      'Toddler: menuang air & sendok · Playgroup: bingkai kancing · TK: merawat lingkungan & tata krama.',
    spanClass: 'lg:col-span-7',
    surfaceClass: 'bg-[#F2FBF7] border-[#BCE9D7]',
  },
  {
    area: 'Sensorial',
    goal: 'Mempertajam panca indra serta membangun fondasi klasifikasi ukuran, tekstur, dan dimensi.',
    samplePerLevel:
      'Toddler: silinder berknop · Playgroup: Menara Merah Muda & Tangga Cokelat · TK: kubus binomial.',
    spanClass: 'lg:col-span-5',
    surfaceClass: 'bg-white border-[#E6EAF2]',
  },
  {
    area: 'Bahasa',
    goal: 'Mengantar anak dari kesadaran bunyi lisan menuju membaca dan menulis secara alami.',
    samplePerLevel:
      'Toddler: permainan bunyi · Playgroup: huruf amplas · TK: kotak objek & movable alphabet.',
    spanClass: 'lg:col-span-4',
    surfaceClass: 'bg-white border-[#E6EAF2]',
  },
  {
    area: 'Matematika',
    goal: 'Membangun pemahaman jumlah dan operasi hitung dari pengalaman konkret menuju simbol abstrak.',
    samplePerLevel:
      'Playgroup: batang bilangan · TK A: kotak spindel & nol · TK B: manik emas & strip board.',
    spanClass: 'lg:col-span-4',
    surfaceClass: 'bg-white border-[#E6EAF2]',
  },
  {
    area: 'Budaya dan Alam',
    goal: 'Mengenal bumi, geografi Nusantara, makhluk hidup, percobaan sains sederhana, dan seni.',
    samplePerLevel:
      'Toddler: merawat tanaman · Playgroup: globe daratan-air · TK: peta Indonesia & siklus hidup.',
    spanClass: 'lg:col-span-4',
    surfaceClass: 'bg-white border-[#E6EAF2]',
  },
];

export function AcademicView({
  demoMode,
  materials,
  anecdotalNotes,
  screenings,
  childrenList,
  onAddAnecdotal,
}: AcademicViewProps) {
  const [activeTab, setActiveTab] = useState<
    'kurikulum' | 'anekdotal' | 'skrining'
  >('kurikulum');
  const [selectedArea, setSelectedArea] = useState<'Semua' | MontessoriArea>('Semua');
  const [selectedProgram, setSelectedProgram] = useState<'Semua' | ProgramLevel>('Semua');
  const [searchMaterial, setSearchMaterial] = useState('');

  // Add anecdotal note modal
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteForm, setNoteForm] = useState({
    childId: childrenList[0]?.id || '',
    context: 'Masa Kerja Montessori',
    observedBehavior: '',
    teacherInterpretation: '',
    paudAspect: 'Sosial-Emosional',
  });

  const filteredMaterials = useMemo(() => {
    return materials.filter((m) => {
      const areaOk = selectedArea === 'Semua' || m.area === selectedArea;
      const progOk = selectedProgram === 'Semua' || m.program === selectedProgram;
      const q = searchMaterial.trim().toLowerCase();
      const qOk =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.apparatus.toLowerCase().includes(q) ||
        m.objective.toLowerCase().includes(q);
      return areaOk && progOk && qOk;
    });
  }, [materials, selectedArea, selectedProgram, searchMaterial]);

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteForm.observedBehavior.trim()) return;
    onAddAnecdotal({
      id: `anek-${Date.now()}`,
      branchId: 'cabang-malang',
      childId: noteForm.childId,
      date: '2026-11-27',
      context: noteForm.context,
      observedBehavior: noteForm.observedBehavior.trim(),
      teacherInterpretation:
        noteForm.teacherInterpretation.trim() || 'Tercatat sebagai bahan evaluasi rapor.',
      paudAspect: noteForm.paudAspect,
      authorName: 'Ibu Sari Wulandari',
    });
    setNoteModalOpen(false);
    setNoteForm((prev) => ({
      ...prev,
      observedBehavior: '',
      teacherInterpretation: '',
    }));
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation Tabs */}
      <div
        role="tablist"
        aria-label="Navigasi modul akademik"
        className="flex flex-wrap gap-2 rounded-[20px] border border-[#E6EAF2] bg-white p-2"
      >
        {(
          [
            { id: 'kurikulum', label: 'Kurikulum & Bahan Ajar' },
            { id: 'anekdotal', label: `Catatan Anekdotal (${anecdotalNotes.length})` },
            { id: 'skrining', label: 'Skrining 6 Aspek PAUD' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'btn-press min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
              activeTab === tab.id
                ? 'bg-[#173FAD] text-white'
                : 'text-[#5A6B8A] hover:bg-[#FFF9F0] hover:text-[#16233F]'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: KURIKULUM & BAHAN AJAR */}
      {activeTab === 'kurikulum' && (
        <div className="space-y-8">
          {/* 5 Montessori Areas — Varied Card Sizes Following Importance */}
          <section aria-label="Lima Area Kurikulum Montessori">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold text-[#16233F]">
                  Lima Area Kurikulum Montessori
                </h2>
                <p className="mt-0.5 text-sm text-[#5A6B8A]">
                  Pilih salah satu area untuk menyaring katalog bahan ajar dan apparatus di bawah.
                </p>
              </div>
              {selectedArea !== 'Semua' && (
                <button
                  type="button"
                  onClick={() => setSelectedArea('Semua')}
                  className="text-xs font-semibold text-[#173FAD] hover:underline"
                >
                  Tampilkan semua area
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {AREA_METADATA.map((item) => {
                const count = materials.filter((m) => m.area === item.area).length;
                const isSelected = selectedArea === item.area;
                return (
                  <button
                    key={item.area}
                    type="button"
                    onClick={() =>
                      setSelectedArea(isSelected ? 'Semua' : item.area)
                    }
                    className={cn(
                      'btn-press flex flex-col justify-between rounded-[20px] border p-5 text-left transition-colors sm:p-6',
                      item.spanClass,
                      item.surfaceClass,
                      isSelected && 'ring-2 ring-[#173FAD]'
                    )}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-display text-lg font-bold text-[#16233F]">
                          {item.area}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#16233F]/85">
                          {item.goal}
                        </p>
                      </div>
                      <MontessoriAreaVisual area={item.area} />
                    </div>

                    <div className="mt-4 border-t border-[#E6EAF2] pt-3.5">
                      <p className="text-xs leading-relaxed text-[#5A6B8A]">
                        {item.samplePerLevel}
                      </p>
                      <div className="mt-3 flex items-center justify-between">
                        <StatusChip label={`${count} bahan ajar`} tone="teal" />
                        <span className="text-xs font-semibold text-[#173FAD]">
                          {isSelected ? 'Area aktif' : 'Filter bahan ajar'}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Active Learning Cycles */}
          <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#16233F]">
              Siklus Belajar &amp; Tema Aktif
            </h2>
            <p className="mt-0.5 text-sm text-[#5A6B8A]">
              Aktivitas laporan harian mengambil bahan ajar dari katalog yang terpetakan ke siklus belajar cabang.
            </p>

            {!demoMode ? (
              <div className="mt-4 rounded-2xl border border-dashed border-[#CBD5E1] bg-[#FFF9F0]/55 p-5 text-center text-xs text-[#5A6B8A]">
                Belum ada siklus belajar aktif pada Mode Operasional. Tambahkan katalog di menu Bahan Ajar atau aktifkan Mode Demo di Pengaturan untuk melihat contoh siklus belajar.
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                {INITIAL_CYCLES.map((cycle) => (
                  <div
                    key={cycle.id}
                    className={cn(
                      'rounded-2xl border p-4',
                      cycle.status === 'Aktif'
                        ? 'border-[#BCE9D7] bg-[#F2FBF7]'
                        : 'border-[#E6EAF2] bg-[#FFF9F0]/45'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#5A6B8A]">
                        {cycle.period}
                      </span>
                      <StatusChip
                        label={cycle.status}
                        tone={
                          cycle.status === 'Aktif'
                            ? 'teal'
                            : cycle.status === 'Berikutnya'
                            ? 'blue'
                            : 'neutral'
                        }
                      />
                    </div>
                    <h3 className="mt-2 font-display text-base font-bold text-[#16233F]">
                      Tema: {cycle.theme}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#5A6B8A]">
                      {cycle.focusSummary}
                    </p>
                    <p className="mt-3 text-xs font-semibold text-[#173FAD] tabular-nums">
                      {cycle.materialCount} bahan ajar terhubung
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Katalog Bahan Ajar + Alur Hari Anak */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Bahan Ajar Searchable Catalog */}
            <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-6 xl:col-span-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#16233F]">
                    Katalog Bahan Ajar ({filteredMaterials.length})
                  </h2>
                  <p className="text-xs text-[#5A6B8A]">
                    Nama apparatus di katalog ini terhubung langsung ke pilihan aktivitas di Daily Reports.
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6B8A]" />
                  <input
                    type="search"
                    value={searchMaterial}
                    onChange={(e) => setSearchMaterial(e.target.value)}
                    aria-label="Cari bahan ajar atau apparatus"
                    placeholder="Cari nama bahan ajar atau apparatus..."
                    className="min-h-[44px] w-full rounded-xl border border-[#E6EAF2] bg-[#FFF9F0]/50 pl-10 pr-4 text-sm focus:border-[#173FAD] focus:bg-white focus:outline-none"
                  />
                </div>
                <select
                  aria-label="Filter jenjang bahan ajar"
                  value={selectedProgram}
                  onChange={(e) =>
                    setSelectedProgram(e.target.value as 'Semua' | ProgramLevel)
                  }
                  className="min-h-[44px] rounded-xl border border-[#E6EAF2] bg-white px-3.5 text-sm font-medium text-[#16233F]"
                >
                  <option value="Semua">Semua Jenjang</option>
                  <option value="Toddler">Toddler</option>
                  <option value="Playgroup">Playgroup</option>
                  <option value="TK A">TK A</option>
                  <option value="TK B">TK B</option>
                </select>
              </div>

              <div className="mt-5 space-y-3">
                {filteredMaterials.length === 0 ? (
                  <EmptyState
                    title="Bahan ajar tidak ditemukan"
                    description="Ubah kata kunci pencarian atau pilih area Montessori lain."
                    actionLabel="Reset Filter"
                    onAction={() => {
                      setSearchMaterial('');
                      setSelectedArea('Semua');
                      setSelectedProgram('Semua');
                    }}
                  />
                ) : (
                  filteredMaterials.map((mat) => (
                    <article
                      key={mat.id}
                      className="rounded-2xl border border-[#E6EAF2] p-4 transition-colors hover:bg-[#FFF9F0]/45"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-sm font-bold text-[#16233F]">
                            {mat.name}
                          </h3>
                          <p className="mt-0.5 text-xs font-semibold text-[#173FAD]">
                            Apparatus: {mat.apparatus}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <StatusChip label={mat.area} tone="sage" />
                          <StatusChip label={mat.program} tone="neutral" />
                        </div>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[#5A6B8A]">
                        <strong className="text-[#16233F]">Tujuan ({mat.paudAspect}):</strong>{' '}
                        {mat.objective}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#5A6B8A]">
                        <strong className="text-[#16233F]">Langkah presentasi:</strong>{' '}
                        {mat.presentationSteps}
                      </p>
                    </article>
                  ))
                )}
              </div>
            </section>

            {/* Vertical Timeline: Alur Hari Anak */}
            <section className="rounded-[20px] border border-[#E6EAF2] bg-white p-6 xl:col-span-4">
              <h2 className="font-display text-lg font-bold text-[#16233F]">
                Alur Hari Anak
              </h2>
              <p className="mt-0.5 text-xs text-[#5A6B8A]">
                Acuan ritme harian kelas Montessori dari kedatangan sampai penjemputan.
              </p>

              <ol className="relative mt-6 space-y-5 border-l-2 border-[#BCE9D7] pl-5">
                {DAILY_FLOW_SCHEDULE.map((slot) => (
                  <li key={slot.time} className="relative">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-[#008F83] bg-white"
                    />
                    <p className="text-xs font-bold tabular-nums text-[#173FAD]">
                      {slot.time}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-[#16233F]">
                      {slot.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#5A6B8A]">
                      {slot.note}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: CATATAN ANEKDOTAL */}
      {activeTab === 'anekdotal' && (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 rounded-[20px] border border-[#E6EAF2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#16233F]">
                Catatan Anekdotal Observasi Guru
              </h2>
              <p className="text-sm text-[#5A6B8A]">
                Rekaman perilaku faktual anak di kelas sebagai bahan baku penyusunan rapor berkala.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNoteModalOpen(true)}
              className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#173FAD] px-4 py-2 text-sm font-semibold text-white hover:bg-[#102C7A]"
            >
              <Plus className="h-4 w-4" />
              Catat Anekdotal
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {anecdotalNotes.map((note) => {
              const child = childrenList.find((c) => c.id === note.childId);
              return (
                <article
                  key={note.id}
                  className="rounded-[20px] border border-[#E6EAF2] bg-white p-5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#16233F]">
                        {child?.fullName || 'Anak'}
                      </h3>
                      <p className="text-xs text-[#5A6B8A]">
                        {formatShortDate(note.date)} · {note.context}
                      </p>
                    </div>
                    <StatusChip label={note.paudAspect} tone="teal" />
                  </div>

                  <div className="mt-4 space-y-2.5 text-sm">
                    <div className="rounded-xl bg-[#FFF9F0] p-3">
                      <p className="text-[11px] font-semibold text-[#5A6B8A]">
                        Perilaku Teramati
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#16233F]">
                        {note.observedBehavior}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F2FBF7] p-3">
                      <p className="text-[11px] font-semibold text-[#0E4D45]">
                        Interpretasi Guru
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#16233F]">
                        {note.teacherInterpretation}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-[#5A6B8A]">
                    Dicatat oleh {note.authorName}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: SKRINING PERKEMBANGAN 6 ASPEK PAUD */}
      {activeTab === 'skrining' && (
        <div className="space-y-5">
          <div className="rounded-[20px] border border-[#BCE9D7] bg-[#F2FBF7] p-5 text-sm text-[#0E4D45]">
            <p className="font-display font-bold">
              Catatan Prinsip Skrining PAUD
            </p>
            <p className="mt-1 text-xs leading-relaxed">
              Instrumen skrining enam aspek perkembangan bersifat observasi internal sekolah sebagai dasar komunikasi dengan orang tua. Sistem tidak memberikan diagnosis medis.
            </p>
          </div>

          <div className="space-y-6">
            {screenings.map((scr) => {
              const child = childrenList.find((c) => c.id === scr.childId);
              return (
                <section
                  key={scr.id}
                  className="rounded-[20px] border border-[#E6EAF2] bg-white p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6EAF2] pb-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#16233F]">
                        {child?.fullName || 'Anak'} ({child?.program})
                      </h3>
                      <p className="text-xs text-[#5A6B8A]">
                        {scr.period} · Pengamat: {scr.assessor}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {scr.aspects.map((asp) => (
                      <div
                        key={asp.name}
                        className="rounded-2xl border border-[#E6EAF2] bg-[#FFF9F0]/50 p-4"
                      >
                        <p className="font-display text-sm font-bold text-[#16233F]">
                          {asp.name}
                        </p>
                        <div className="mt-2">
                          <StatusChip
                            label={asp.status}
                            tone={
                              asp.status === 'Berkembang Sangat Baik'
                                ? 'teal'
                                : asp.status === 'Perlu Pendampingan'
                                ? 'amber'
                                : 'sage'
                            }
                          />
                        </div>
                        <p className="mt-2.5 text-xs leading-relaxed text-[#5A6B8A]">
                          {asp.note}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal Tambah Anekdotal */}
      <Modal
        open={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        title="Catat Observasi Anekdotal"
        subtitle="Dokumentasikan momen perkembangan konkret anak di kelas."
      >
        <form onSubmit={handleSaveNote} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="an-child" className="block text-sm font-semibold text-[#16233F]">
                Anak
              </label>
              <select
                id="an-child"
                value={noteForm.childId}
                onChange={(e) =>
                  setNoteForm({ ...noteForm, childId: e.target.value })
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3 text-sm"
              >
                {childrenList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} ({c.program})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="an-aspect" className="block text-sm font-semibold text-[#16233F]">
                Aspek PAUD
              </label>
              <select
                id="an-aspect"
                value={noteForm.paudAspect}
                onChange={(e) =>
                  setNoteForm({ ...noteForm, paudAspect: e.target.value })
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] bg-white px-3 text-sm"
              >
                <option value="Nilai Agama & Moral">Nilai Agama &amp; Moral</option>
                <option value="Fisik-Motorik">Fisik-Motorik</option>
                <option value="Kognitif">Kognitif</option>
                <option value="Bahasa">Bahasa</option>
                <option value="Sosial-Emosional">Sosial-Emosional</option>
                <option value="Seni">Seni</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="an-ctx" className="block text-sm font-semibold text-[#16233F]">
              Konteks Kegiatan
            </label>
            <input
              id="an-ctx"
              type="text"
              value={noteForm.context}
              onChange={(e) =>
                setNoteForm({ ...noteForm, context: e.target.value })
              }
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D4DCEB] px-3.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="an-obs" className="block text-sm font-semibold text-[#16233F]">
              Perilaku yang Teramati
            </label>
            <textarea
              id="an-obs"
              rows={3}
              required
              value={noteForm.observedBehavior}
              onChange={(e) =>
                setNoteForm({ ...noteForm, observedBehavior: e.target.value })
              }
              placeholder="Deskripsikan fakta perilaku anak secara objektif..."
              className="mt-1.5 w-full rounded-xl border border-[#D4DCEB] p-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="an-int" className="block text-sm font-semibold text-[#16233F]">
              Interpretasi Guru
            </label>
            <textarea
              id="an-int"
              rows={2}
              value={noteForm.teacherInterpretation}
              onChange={(e) =>
                setNoteForm({
                  ...noteForm,
                  teacherInterpretation: e.target.value,
                })
              }
              placeholder="Makna perkembangan dan rencana dukungan berikutnya..."
              className="mt-1.5 w-full rounded-xl border border-[#D4DCEB] p-3 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E6EAF2] pt-4">
            <button
              type="button"
              onClick={() => setNoteModalOpen(false)}
              className="btn-press min-h-[44px] rounded-xl border border-[#E6EAF2] px-4 py-2 text-sm font-semibold text-[#16233F]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn-press min-h-[44px] rounded-xl bg-[#173FAD] px-5 py-2 text-sm font-semibold text-white hover:bg-[#102C7A]"
            >
              Simpan Catatan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
