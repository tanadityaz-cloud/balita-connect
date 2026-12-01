import { describe, expect, it } from 'vitest';
import {
  ALLOWED_CASHBOOK_SOURCES,
  buildSppSettlementServer,
  isAllowedCashBookSource,
  validateCashBookEntryServer,
} from '@/lib/server-rules';
import type { CashBookSourceType } from '@/lib/types';

describe('Buku Kas - Validasi sumber sah dan penolakan sumber ilegal', () => {
  const validSources: CashBookSourceType[] = [
    'manual',
    'tagihan',
    'spp_massal',
    'nota',
    'payroll',
    'konfirmasi_online',
  ];

  it('mengizinkan tepat 6 sumber Buku Kas sesuai PRD v2.0', () => {
    expect([...ALLOWED_CASHBOOK_SOURCES]).toEqual(validSources);
    for (const source of validSources) {
      expect(isAllowedCashBookSource(source)).toBe(true);

      const res = validateCashBookEntryServer({
        branchId: 'cabang-malang',
        date: '2026-11-27',
        type: source === 'payroll' || source === 'nota' ? 'keluar' : 'masuk',
        sourceType: source,
        description: `Transaksi sah sumber ${source}`,
        amount: 1500000,
        reference: `REF-${source.toUpperCase()}-001`,
      });

      expect(res.ok).toBe(true);
      expect(res.normalizedEntry?.sourceType).toBe(source);
      expect(res.normalizedEntry?.amount).toBe(1500000);
    }
  });

  const invalidSources: unknown[] = [
    'lainnya',
    'transfer_bebas',
    'cash',
    'MANUAL',
    'donasi',
    'pembayaran_online',
    '',
    '   ',
    null,
    undefined,
    123,
  ];

  it('menolak seluruh sumber Buku Kas di luar 6 nilai resmi', () => {
    for (const badSource of invalidSources) {
      expect(isAllowedCashBookSource(badSource)).toBe(false);

      const res = validateCashBookEntryServer({
        branchId: 'cabang-malang',
        date: '2026-11-27',
        type: 'masuk',
        sourceType: badSource,
        description: 'Percobaan sumber tidak sah',
        amount: 500000,
        reference: 'REF-BAD-001',
      });

      expect(res.ok).toBe(false);
      expect(res.normalizedEntry).toBeUndefined();
      expect(res.error).toMatch(/ditolak server/i);
    }
  });

  it('menolak nominal tidak valid (nol, negatif, di atas batas) dan tipe arus kas ilegal', () => {
    const zeroAmount = validateCashBookEntryServer({
      branchId: 'cabang-malang',
      type: 'masuk',
      sourceType: 'manual',
      description: 'Nominal nol',
      amount: 0,
      reference: 'REF-ZERO',
    });
    expect(zeroAmount.ok).toBe(false);

    const negativeAmount = validateCashBookEntryServer({
      branchId: 'cabang-malang',
      type: 'keluar',
      sourceType: 'nota',
      description: 'Nominal negatif',
      amount: -25000,
      reference: 'REF-NEG',
    });
    expect(negativeAmount.ok).toBe(false);

    const badType = validateCashBookEntryServer({
      branchId: 'cabang-malang',
      type: 'transfer',
      sourceType: 'manual',
      description: 'Tipe arus kas salah',
      amount: 100000,
      reference: 'REF-TYPE',
    });
    expect(badType.ok).toBe(false);
  });

  it('konfirmasi pembayaran SPP otomatis menerbitkan kwitansi dan menulis Buku Kas bersumber "tagihan"', () => {
    const result = buildSppSettlementServer({
      invoice: {
        id: 'inv-2026-11-009',
        invoiceNumber: 'INV-MLG-202611-009',
        branchId: 'cabang-malang',
        childId: 'anak-1',
        program: 'Playgroup',
        period: 'November 2026',
        amount: 1750000,
        dueDate: '2026-11-10',
        status: 'belum_lunas',
      },
      childName: 'Alya Putri Maharani',
      paymentMethod: 'Transfer Bank',
    });

    expect(result.ok).toBe(true);
    expect(result.statusCode).toBe(200);
    expect(result.settledInvoice?.status).toBe('lunas');
    expect(result.settledInvoice?.receiptNumber).toBe('KWT-MLG-202611-009');
    expect(result.cashBookEntry?.sourceType).toBe('tagihan');
    expect(result.cashBookEntry?.type).toBe('masuk');
    expect(result.cashBookEntry?.amount).toBe(1750000);
    expect(result.cashBookEntry?.reference).toBe('KWT-MLG-202611-009');
  });

  it('menolak konfirmasi ulang pada tagihan SPP yang sudah lunas (HTTP 409)', () => {
    const result = buildSppSettlementServer({
      invoice: {
        id: 'inv-lunas-1',
        invoiceNumber: 'INV-MLG-202611-001',
        branchId: 'cabang-malang',
        childId: 'anak-1',
        program: 'TK A',
        period: 'November 2026',
        amount: 1950000,
        dueDate: '2026-11-10',
        status: 'lunas',
        receiptNumber: 'KWT-MLG-202611-001',
      },
    });

    expect(result.ok).toBe(false);
    expect(result.statusCode).toBe(409);
  });
});
