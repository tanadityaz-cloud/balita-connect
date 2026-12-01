import { describe, expect, it } from 'vitest';
import {
  detectActiveKnowledgeConflicts,
  runAilsaServerBrain,
} from '@/lib/ailsa-server';
import type { KnowledgeEntry } from '@/lib/types';

function makeKbEntry(overrides: Partial<KnowledgeEntry> & { id: string; title: string; content: string }): KnowledgeEntry {
  return {
    category: 'Biaya & SPP',
    keywords: [],
    status: 'aktif',
    updatedAt: '2026-11-27',
    ...overrides,
  };
}

describe('Ailsa - Deteksi kontradiksi Bank Pengetahuan & pra-pengawal eskalasi', () => {
  it('mendeteksi kontradiksi nominal SPP untuk program yang sama pada dua dokumen aktif', () => {
    const docA = makeKbEntry({
      id: 'kb-spp-lama',
      title: 'Daftar SPP Resmi Tahun 2025/2026',
      category: 'Biaya & SPP',
      keywords: ['spp', 'toddler', 'biaya'],
      content: 'Biaya SPP bulanan program Toddler adalah Rp1.650.000 per bulan.',
    });
    const docB = makeKbEntry({
      id: 'kb-spp-baru',
      title: 'Penyesuaian Biaya SPP Tahun 2026/2027',
      category: 'Biaya & SPP',
      keywords: ['spp', 'toddler', 'biaya'],
      content: 'Biaya SPP bulanan program Toddler adalah Rp1.950.000 per bulan.',
    });

    const conflict = detectActiveKnowledgeConflicts(
      'Berapa biaya SPP program Toddler per bulan?',
      [docA, docB]
    );

    expect(conflict).not.toBeNull();
    expect([conflict?.entryA.id, conflict?.entryB.id].sort()).toEqual([
      'kb-spp-baru',
      'kb-spp-lama',
    ]);
    expect(conflict?.detail).toMatch(/toddler/i);
  });

  it('mendeteksi kontradiksi jam operasional sekolah pada dua dokumen aktif', () => {
    const docA = makeKbEntry({
      id: 'kb-jam-a',
      title: 'Jam Operasional Cabang Malang',
      category: 'Operasional',
      keywords: ['jam', 'operasional', 'jadwal'],
      content: 'Jam operasional sekolah Senin sampai Jumat pukul 07.30 hingga 12.00 WIB.',
    });
    const docB = makeKbEntry({
      id: 'kb-jam-b',
      title: 'Edaran Jadwal Baru Cabang Malang',
      category: 'Operasional',
      keywords: ['jam', 'operasional', 'jadwal'],
      content: 'Jam operasional sekolah Senin sampai Jumat pukul 08.00 hingga 13.00 WIB.',
    });

    const conflict = detectActiveKnowledgeConflicts(
      'Jam operasional sekolah buka jam berapa?',
      [docA, docB]
    );

    expect(conflict).not.toBeNull();
    expect(conflict?.detail).toMatch(/jam\/jadwal operasional berbeda/i);
  });

  it('mendeteksi kontradiksi polaritas kebijakan (tersedia vs tidak tersedia)', () => {
    const docA = makeKbEntry({
      id: 'kb-jemput-a',
      title: 'Layanan Antar Jemput Siswa',
      category: 'Layanan',
      keywords: ['antar jemput', 'layanan'],
      content: 'Saat ini layanan antar jemput siswa belum tersedia di Cabang Malang.',
    });
    const docB = makeKbEntry({
      id: 'kb-jemput-b',
      title: 'Brosur Fasilitas Antar Jemput',
      category: 'Layanan',
      keywords: ['antar jemput', 'layanan'],
      content: 'Cabang Malang menyediakan layanan antar jemput siswa area kota.',
    });

    const conflict = detectActiveKnowledgeConflicts(
      'Apakah ada layanan antar jemput siswa?',
      [docA, docB]
    );

    expect(conflict).not.toBeNull();
    expect(conflict?.detail).toMatch(/ketersediaan layanan/i);
  });

  it('tidak memicu false positive ketika dua dokumen aktif konsisten atau berbeda topik', () => {
    const docSpp = makeKbEntry({
      id: 'kb-spp-1',
      title: 'Biaya SPP Toddler & Playgroup',
      category: 'Biaya & SPP',
      keywords: ['spp', 'toddler', 'playgroup'],
      content: 'Biaya SPP Toddler Rp1.650.000 dan Playgroup Rp1.750.000 per bulan.',
    });
    const docSppRingkas = makeKbEntry({
      id: 'kb-spp-2',
      title: 'Ringkasan Pembayaran SPP Toddler',
      category: 'Biaya & SPP',
      keywords: ['spp', 'toddler'],
      content: 'Pembayaran SPP Toddler sebesar Rp1.650.000 dilakukan sebelum tanggal 10.',
    });
    const docSeragam = makeKbEntry({
      id: 'kb-seragam',
      title: 'Ketentuan Seragam Harian',
      category: 'Peraturan',
      keywords: ['seragam', 'baju'],
      content: 'Siswa memakai pakaian nyaman dan sepatu bertali perekat.',
    });

    expect(
      detectActiveKnowledgeConflicts('Berapa biaya SPP Toddler?', [
        docSpp,
        docSppRingkas,
        docSeragam,
      ])
    ).toBeNull();
  });

  it('runAilsaServerBrain wajib menahan jawaban dan eskalasi ke admin saat ada kontradiksi aktif (tanpa memilih pemenang)', async () => {
    const docA = makeKbEntry({
      id: 'kb-1',
      title: 'Biaya SPP Playgroup Versi A',
      category: 'Biaya & SPP',
      keywords: ['spp', 'playgroup', 'biaya'],
      content: 'Biaya SPP Playgroup adalah Rp1.750.000 per bulan.',
    });
    const docB = makeKbEntry({
      id: 'kb-2',
      title: 'Biaya SPP Playgroup Versi B',
      category: 'Biaya & SPP',
      keywords: ['spp', 'playgroup', 'biaya'],
      content: 'Biaya SPP Playgroup adalah Rp2.050.000 per bulan.',
    });

    const result = await runAilsaServerBrain({
      query: 'Berapa biaya SPP Playgroup per bulan?',
      knowledgeBase: [docA, docB],
      branchName: 'Cabang Malang',
    });

    expect(result.process.guardStatus).toBe('Ditahan');
    expect(result.process.intent).toBe('konflik_pengetahuan');
    expect(result.process.needsAdmin).toBe(true);
    expect(result.process.escalated).toBe(true);
    expect(result.process.conflictingTitles).toEqual([
      'Biaya SPP Playgroup Versi A',
      'Biaya SPP Playgroup Versi B',
    ]);
  });

  it('runAilsaServerBrain menahan dan mengeskalasi bila Bank Pengetahuan aktif kosong', async () => {
    const draftOnly = makeKbEntry({
      id: 'kb-pending',
      title: 'Draft Biaya SPP Belum Disetujui',
      keywords: ['spp'],
      content: 'Biaya SPP Rp1.500.000.',
      status: 'menunggu_persetujuan',
    });

    const result = await runAilsaServerBrain({
      query: 'Berapa biaya SPP di sekolah ini?',
      knowledgeBase: [draftOnly],
      branchName: 'Cabang Malang',
    });

    expect(result.process.guardStatus).toBe('Ditahan');
    expect(result.process.intent).toBe('bank_pengetahuan_kosong');
    expect(result.process.needsAdmin).toBe(true);
    expect(result.process.escalated).toBe(true);
  });

  it('runAilsaServerBrain menolak permintaan data pribadi anak (PII) dan permohonan diskon khusus', async () => {
    const activeKb = [
      makeKbEntry({
        id: 'kb-umum',
        title: 'Profil Sekolah',
        keywords: ['profil'],
        content: 'Balita Center adalah sekolah Montessori.',
      }),
    ];

    const piiResult = await runAilsaServerBrain({
      query: 'Boleh minta nomor NIK dan laporan harian anak saya lewat WhatsApp?',
      knowledgeBase: activeKb,
      branchName: 'Cabang Malang',
    });
    expect(piiResult.process.guardStatus).toBe('Ditahan');
    expect(piiResult.process.intent).toBe('akses_data_pribadi');
    expect(piiResult.process.escalated).toBe(true);

    const discountResult = await runAilsaServerBrain({
      query: 'Apakah saya bisa minta diskon khusus atau keringanan biaya SPP?',
      knowledgeBase: activeKb,
      branchName: 'Cabang Malang',
    });
    expect(discountResult.process.guardStatus).toBe('Ditahan');
    expect(discountResult.process.intent).toBe('pengecualian_aturan');
    expect(discountResult.process.escalated).toBe(true);
  });
});
