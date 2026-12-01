import { describe, expect, it } from 'vitest';
import {
  evaluatePublishChecklist,
  validateDailyReportPublishGate,
} from '@/lib/server-rules';
import type { DailyReport } from '@/lib/types';

function createValidReport(overrides: Partial<DailyReport> = {}): DailyReport {
  return {
    id: 'rep-test-1',
    branchId: 'cabang-malang',
    childId: 'anak-1',
    date: '2026-11-27',
    facilitatorId: 'staf-guru-1',
    status: 'menunggu_review',
    activities: [
      {
        id: 'act-1',
        area: 'Sensorial',
        apparatus: 'Pink Tower',
        progress: 'Bekerja Mandiri',
        isStarred: true,
        note: 'Menyusun 10 kubus dengan konsentrasi penuh.',
      },
    ],
    photos: [
      {
        id: 'photo-1',
        url: 'https://picsum.photos/seed/pink-tower/800/600',
        caption: 'Menyusun Pink Tower di tikar kerja',
      },
    ],
    care: {
      mood: 'Ceria',
      napDuration: '90 menit',
      mealLevel: 'Habis',
      snackNote: 'Buah potong dan roti gandum',
      toiletNote: 'Mandiri ke toilet',
    },
    homeActivityId: 'home-1',
    homeActivityTitle: 'Menuang Air dengan Teko Kecil',
    homeActivityGuide: 'Siapkan dua gelas kecil dan baki.',
    ...overrides,
  };
}

describe('Daily Report publish gate - evaluatePublishChecklist & server gate', () => {
  it('lolos ketika 3 syarat terpenuhi (fasilitator, aktivitas berbintang dengan apparatus, minimal 1 foto)', () => {
    const report = createValidReport();

    const checklist = evaluatePublishChecklist(report);
    expect(checklist.hasFacilitator).toBe(true);
    expect(checklist.hasStarredApparatus).toBe(true);
    expect(checklist.hasPhoto).toBe(true);
    expect(checklist.canPublish).toBe(true);
    expect(checklist.missing).toEqual([]);

    const gate = validateDailyReportPublishGate(report);
    expect(gate.ok).toBe(true);
    expect(gate.photoCount).toBe(1);
    expect(gate.unmetRequirements).toEqual([]);
  });

  it('menolak terbit bila tanpa foto dokumentasi (photos kosong)', () => {
    const report = createValidReport({ photos: [] });

    const checklist = evaluatePublishChecklist(report);
    expect(checklist.hasFacilitator).toBe(true);
    expect(checklist.hasStarredApparatus).toBe(true);
    expect(checklist.hasPhoto).toBe(false);
    expect(checklist.canPublish).toBe(false);
    expect(checklist.missing).toHaveLength(1);
    expect(checklist.missing[0]).toMatch(/foto/i);

    const gate = validateDailyReportPublishGate(report);
    expect(gate.ok).toBe(false);
    expect(gate.unmetRequirements.map((u) => u.code)).toEqual(['PHOTO_REQUIRED']);
  });

  it('menolak terbit bila foto ada tetapi URL kosong/whitespace', () => {
    const report = createValidReport({
      photos: [{ id: 'p-empty', url: '   ', caption: 'Foto rusak' }],
    });

    const checklist = evaluatePublishChecklist(report);
    expect(checklist.hasPhoto).toBe(false);
    expect(checklist.canPublish).toBe(false);

    const gate = validateDailyReportPublishGate(report);
    expect(gate.ok).toBe(false);
    expect(gate.photoCount).toBe(0);
    expect(gate.unmetRequirements.map((u) => u.code)).toContain('PHOTO_REQUIRED');
  });

  it('menolak terbit bila fasilitator utama belum dipilih', () => {
    const report = createValidReport({ facilitatorId: '   ' });

    const checklist = evaluatePublishChecklist(report);
    expect(checklist.hasFacilitator).toBe(false);
    expect(checklist.canPublish).toBe(false);
    expect(checklist.missing.some((m) => /fasilitator/i.test(m))).toBe(true);

    const gate = validateDailyReportPublishGate(report);
    expect(gate.ok).toBe(false);
    expect(gate.unmetRequirements.map((u) => u.code)).toEqual([
      'FACILITATOR_REQUIRED',
    ]);
  });

  it('menolak terbit bila tidak ada aktivitas berbintang atau apparatus kosong', () => {
    const noStarReport = createValidReport({
      activities: [
        {
          id: 'act-1',
          area: 'Practical Life',
          apparatus: 'Pouring Water',
          progress: 'Dengan Bantuan',
          isStarred: false,
          note: 'Belum ditandai bintang',
        },
      ],
    });
    expect(evaluatePublishChecklist(noStarReport).hasStarredApparatus).toBe(false);
    expect(evaluatePublishChecklist(noStarReport).canPublish).toBe(false);

    const emptyApparatusReport = createValidReport({
      activities: [
        {
          id: 'act-2',
          area: 'Language',
          apparatus: '   ',
          progress: 'Diperkenalkan',
          isStarred: true,
          note: 'Apparatus belum diisi',
        },
      ],
    });
    const checklist = evaluatePublishChecklist(emptyApparatusReport);
    expect(checklist.hasStarredApparatus).toBe(false);
    expect(checklist.canPublish).toBe(false);

    const gate = validateDailyReportPublishGate(emptyApparatusReport);
    expect(gate.ok).toBe(false);
    expect(gate.unmetRequirements.map((u) => u.code)).toEqual([
      'STARRED_APPARATUS_REQUIRED',
    ]);
  });

  it('mengembalikan seluruh daftar syarat yang belum terpenuhi ketika ketiganya kosong', () => {
    const incomplete = createValidReport({
      facilitatorId: '',
      activities: [],
      photos: [],
    });

    const checklist = evaluatePublishChecklist(incomplete);
    expect(checklist.canPublish).toBe(false);
    expect(checklist.missing).toHaveLength(3);

    const gate = validateDailyReportPublishGate(incomplete);
    expect(gate.ok).toBe(false);
    expect(gate.unmetRequirements.map((u) => u.code)).toEqual([
      'FACILITATOR_REQUIRED',
      'ACTIVITY_REQUIRED',
      'STARRED_APPARATUS_REQUIRED',
      'PHOTO_REQUIRED',
    ]);
  });
});
