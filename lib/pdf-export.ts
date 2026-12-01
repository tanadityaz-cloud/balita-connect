import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFPage,
  type RGB,
} from 'pdf-lib';
import type {
  Branch,
  BranchDocumentStampConfig,
  Child,
  Invoice,
  StudentReportCard,
} from '@/lib/types';

export interface ReceiptPdfInput {
  organizationName: string;
  branch: Branch | null;
  invoice: Invoice;
  child: Child | null;
  stampConfig?: BranchDocumentStampConfig | null;
  demoMode?: boolean;
}

export interface ReportCardPdfInput {
  organizationName: string;
  branch: Branch | null;
  reportCard: StudentReportCard;
  child: Child;
  stampConfig?: BranchDocumentStampConfig | null;
  demoMode?: boolean;
}

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN_X = 44;

const COLOR_NAVY = rgb(23 / 255, 63 / 255, 173 / 255); // #173FAD
const COLOR_TEAL = rgb(0 / 255, 143 / 255, 131 / 255); // #008F83
const COLOR_INK = rgb(22 / 255, 35 / 255, 63 / 255); // #16233F
const COLOR_MUTED = rgb(90 / 255, 107 / 255, 138 / 255); // #5A6B8A
const COLOR_LINE = rgb(216 / 255, 223 / 255, 236 / 255);
const COLOR_SURFACE = rgb(248 / 255, 250 / 255, 253 / 255);
const COLOR_TEAL_BG = rgb(238 / 255, 250 / 255, 246 / 255);
const COLOR_IVORY = rgb(255 / 255, 249 / 255, 240 / 255);

/**
 * StandardFonts (Helvetica) use WinAnsi encoding.
 * Normalize punctuation and strip unsupported glyphs so pdf-lib never throws.
 */
function sanitizePdfText(raw: string | undefined | null): string {
  if (!raw) return '';
  return String(raw)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022|\u00B7/g, '-')
    .replace(/\u00A0/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '');
}

function formatRupiahPlain(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const formatted = String(Math.abs(safe)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${safe < 0 ? '-' : ''}Rp ${formatted}`;
}

function formatIndonesianDate(iso: string | undefined): string {
  if (!iso) return '-';
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return sanitizePdfText(iso);
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function terbilangCore(n: number): string {
  const satuan = [
    '',
    'Satu',
    'Dua',
    'Tiga',
    'Empat',
    'Lima',
    'Enam',
    'Tujuh',
    'Delapan',
    'Sembilan',
    'Sepuluh',
    'Sebelas',
  ];
  const num = Math.floor(Math.abs(n));
  if (num < 12) return satuan[num];
  if (num < 20) return `${terbilangCore(num - 10)} Belas`;
  if (num < 100) {
    const tens = Math.floor(num / 10);
    const rem = num % 10;
    return `${satuan[tens]} Puluh${rem ? ` ${terbilangCore(rem)}` : ''}`;
  }
  if (num < 200) {
    const rem = num - 100;
    return `Seratus${rem ? ` ${terbilangCore(rem)}` : ''}`;
  }
  if (num < 1000) {
    const hundreds = Math.floor(num / 100);
    const rem = num % 100;
    return `${satuan[hundreds]} Ratus${rem ? ` ${terbilangCore(rem)}` : ''}`;
  }
  if (num < 2000) {
    const rem = num - 1000;
    return `Seribu${rem ? ` ${terbilangCore(rem)}` : ''}`;
  }
  if (num < 1_000_000) {
    const thousands = Math.floor(num / 1000);
    const rem = num % 1000;
    return `${terbilangCore(thousands)} Ribu${rem ? ` ${terbilangCore(rem)}` : ''}`;
  }
  if (num < 1_000_000_000) {
    const millions = Math.floor(num / 1_000_000);
    const rem = num % 1_000_000;
    return `${terbilangCore(millions)} Juta${rem ? ` ${terbilangCore(rem)}` : ''}`;
  }
  const billions = Math.floor(num / 1_000_000_000);
  const rem = num % 1_000_000_000;
  return `${terbilangCore(billions)} Miliar${rem ? ` ${terbilangCore(rem)}` : ''}`;
}

export function terbilangRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(Math.abs(amount)) : 0;
  if (safe === 0) return 'Nol Rupiah';
  return `${terbilangCore(safe).replace(/\s+/g, ' ').trim()} Rupiah`;
}

function wrapText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number,
  maxLines?: number
): string[] {
  const clean = sanitizePdfText(text).replace(/\s+/g, ' ').trim();
  if (!clean) return [''];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // Break overly long single tokens
      if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
        let slice = '';
        for (const ch of word) {
          if (font.widthOfTextAtSize(slice + ch, fontSize) <= maxWidth) {
            slice += ch;
          } else {
            if (slice) lines.push(slice);
            slice = ch;
          }
        }
        current = slice;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);

  if (maxLines && lines.length > maxLines) {
    const trimmed = lines.slice(0, maxLines);
    const last = trimmed[maxLines - 1];
    trimmed[maxLines - 1] =
      last.length > 3 ? `${last.slice(0, last.length - 3)}...` : last;
    return trimmed;
  }
  return lines;
}

function drawRightText(
  page: PDFPage,
  text: string,
  rightX: number,
  y: number,
  font: PDFFont,
  size: number,
  color: RGB
) {
  const safe = sanitizePdfText(text);
  const w = font.widthOfTextAtSize(safe, size);
  page.drawText(safe, { x: rightX - w, y, size, font, color });
}

function drawCenteredText(
  page: PDFPage,
  text: string,
  centerX: number,
  y: number,
  font: PDFFont,
  size: number,
  color: RGB
) {
  const safe = sanitizePdfText(text);
  const w = font.widthOfTextAtSize(safe, size);
  page.drawText(safe, { x: centerX - w / 2, y, size, font, color });
}

function drawLetterhead(
  page: PDFPage,
  fonts: { regular: PDFFont; bold: PDFFont; italic: PDFFont },
  organizationName: string,
  branch: Branch | null,
  documentCategory: string
): number {
  const contentWidth = A4_WIDTH - MARGIN_X * 2;
  // Top institutional accent bar
  page.drawRectangle({
    x: 0,
    y: A4_HEIGHT - 12,
    width: A4_WIDTH,
    height: 12,
    color: COLOR_NAVY,
  });

  const org = sanitizePdfText(organizationName || 'Balita Center');
  const branchName = sanitizePdfText(branch?.name || 'Cabang Utama');
  const addressParts = [branch?.address, branch?.city].filter(Boolean).join(', ');
  const contactLine = [
    addressParts || 'Alamat cabang belum dilengkapi',
    branch?.phone ? `Telp/WA: ${branch.phone}` : '',
  ]
    .filter(Boolean)
    .join('  |  ');

  let y = A4_HEIGHT - 42;
  page.drawText(org.toUpperCase(), {
    x: MARGIN_X,
    y,
    size: 9,
    font: fonts.bold,
    color: COLOR_TEAL,
  });
  drawRightText(
    page,
    documentCategory.toUpperCase(),
    A4_WIDTH - MARGIN_X,
    y,
    fonts.bold,
    8.5,
    COLOR_MUTED
  );

  y -= 18;
  page.drawText(branchName, {
    x: MARGIN_X,
    y,
    size: 15,
    font: fonts.bold,
    color: COLOR_NAVY,
  });

  y -= 14;
  const contactLines = wrapText(contactLine, fonts.regular, 8.5, contentWidth, 2);
  for (const line of contactLines) {
    page.drawText(line, {
      x: MARGIN_X,
      y,
      size: 8.5,
      font: fonts.regular,
      color: COLOR_MUTED,
    });
    y -= 11;
  }

  // Double letterhead rule
  y -= 4;
  page.drawLine({
    start: { x: MARGIN_X, y },
    end: { x: A4_WIDTH - MARGIN_X, y },
    thickness: 1.8,
    color: COLOR_NAVY,
  });
  page.drawLine({
    start: { x: MARGIN_X, y: y - 3 },
    end: { x: A4_WIDTH - MARGIN_X, y: y - 3 },
    thickness: 0.6,
    color: COLOR_TEAL,
  });

  return y - 16;
}

function drawDigitalStamp(
  page: PDFPage,
  fonts: { regular: PDFFont; bold: PDFFont; italic: PDFFont },
  centerX: number,
  centerY: number,
  stampLabel: string,
  docNumber: string
) {
  const outerR = 26;
  const innerR = 22;
  page.drawCircle({
    x: centerX,
    y: centerY,
    size: outerR,
    borderColor: COLOR_NAVY,
    borderWidth: 1.4,
    opacity: 0.85,
  });
  page.drawCircle({
    x: centerX,
    y: centerY,
    size: innerR,
    borderColor: COLOR_TEAL,
    borderWidth: 0.7,
    opacity: 0.85,
  });

  const shortLabel = sanitizePdfText(stampLabel || 'STEMPEL RESMI')
    .toUpperCase()
    .slice(0, 18);
  drawCenteredText(
    page,
    'TERVERIFIKASI',
    centerX,
    centerY + 8,
    fonts.bold,
    5.5,
    COLOR_TEAL
  );
  drawCenteredText(
    page,
    shortLabel,
    centerX,
    centerY - 2,
    fonts.bold,
    6,
    COLOR_NAVY
  );
  const codeTail = sanitizePdfText(docNumber).slice(-10);
  drawCenteredText(
    page,
    codeTail,
    centerX,
    centerY - 11,
    fonts.regular,
    5,
    COLOR_MUTED
  );
}

/**
 * Generates a crisp, single-page A4 official SPP Receipt PDF.
 */
export async function generateReceiptPdfBytes(
  input: ReceiptPdfInput
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const docNumber = sanitizePdfText(
    input.invoice.receiptNumber || input.invoice.invoiceNumber
  );
  pdfDoc.setTitle(`Kwitansi SPP ${docNumber}`);
  pdfDoc.setAuthor(sanitizePdfText(input.organizationName || 'Balita Center'));
  pdfDoc.setSubject(`Kwitansi Pembayaran SPP ${sanitizePdfText(input.invoice.period)}`);

  const page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  const fonts = {
    regular: await pdfDoc.embedFont(StandardFonts.Helvetica),
    bold: await pdfDoc.embedFont(StandardFonts.HelveticaBold),
    italic: await pdfDoc.embedFont(StandardFonts.HelveticaOblique),
  };

  const contentWidth = A4_WIDTH - MARGIN_X * 2;
  let y = drawLetterhead(
    page,
    fonts,
    input.organizationName,
    input.branch,
    'Dokumen Keuangan Resmi'
  );

  // Document Title & LUNAS Status Box
  y -= 8;
  page.drawText('KWITANSI PEMBAYARAN SPP', {
    x: MARGIN_X,
    y,
    size: 16,
    font: fonts.bold,
    color: COLOR_INK,
  });

  const badgeW = 92;
  const badgeH = 24;
  page.drawRectangle({
    x: A4_WIDTH - MARGIN_X - badgeW,
    y: y - 5,
    width: badgeW,
    height: badgeH,
    color: COLOR_TEAL_BG,
    borderColor: COLOR_TEAL,
    borderWidth: 1.2,
  });
  drawCenteredText(
    page,
    'LUNAS',
    A4_WIDTH - MARGIN_X - badgeW / 2,
    y + 3,
    fonts.bold,
    11,
    COLOR_TEAL
  );

  y -= 18;
  const paidDateStr = formatIndonesianDate(
    input.invoice.paidAt || new Date().toISOString().slice(0, 10)
  );
  page.drawText(`Nomor Dokumen: ${docNumber}`, {
    x: MARGIN_X,
    y,
    size: 9.5,
    font: fonts.bold,
    color: COLOR_NAVY,
  });
  drawRightText(
    page,
    `Tanggal Pelunasan: ${paidDateStr}`,
    A4_WIDTH - MARGIN_X,
    y,
    fonts.regular,
    9.5,
    COLOR_MUTED
  );

  if (input.demoMode) {
    y -= 14;
    page.drawText(
      'Catatan: Dokumen ini dihasilkan dari Mode Demo (data contoh).',
      {
        x: MARGIN_X,
        y,
        size: 8.5,
        font: fonts.italic,
        color: COLOR_MUTED,
      }
    );
  }

  // Metadata Detail Card
  y -= 18;
  const detailRows: [string, string][] = [
    [
      'Telah Diterima Dari',
      sanitizePdfText(input.child?.guardian?.name || 'Wali Murid'),
    ],
    [
      'Nama Siswa',
      sanitizePdfText(
        `${input.child?.fullName || 'Siswa'} (${input.invoice.program})`
      ),
    ],
    ['Cabang Sekolah', sanitizePdfText(input.branch?.name || 'Cabang Utama')],
    ['Nomor Tagihan', sanitizePdfText(input.invoice.invoiceNumber)],
    ['Periode Pembayaran', `SPP Bulanan - ${sanitizePdfText(input.invoice.period)}`],
    ['Jatuh Tempo Tagihan', formatIndonesianDate(input.invoice.dueDate)],
    [
      'Metode Pembayaran',
      sanitizePdfText(input.invoice.paymentMethod || 'Konfirmasi Staf Keuangan'),
    ],
    ['Status Pencatatan', 'Lunas dan tercatat otomatis pada Buku Kas'],
  ];

  const rowHeight = 26;
  const tableHeight = detailRows.length * rowHeight + 8;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - tableHeight,
    width: contentWidth,
    height: tableHeight,
    color: COLOR_SURFACE,
    borderColor: COLOR_LINE,
    borderWidth: 0.9,
  });

  let rowY = y - 20;
  detailRows.forEach(([label, value], idx) => {
    if (idx > 0) {
      page.drawLine({
        start: { x: MARGIN_X + 12, y: rowY + 14 },
        end: { x: A4_WIDTH - MARGIN_X - 12, y: rowY + 14 },
        thickness: 0.5,
        color: COLOR_LINE,
      });
    }
    page.drawText(label, {
      x: MARGIN_X + 14,
      y: rowY,
      size: 9.5,
      font: fonts.regular,
      color: COLOR_MUTED,
    });
    page.drawText(value, {
      x: MARGIN_X + 180,
      y: rowY,
      size: 10,
      font: fonts.bold,
      color: COLOR_INK,
    });
    rowY -= rowHeight;
  });

  y -= tableHeight + 20;

  // Payment Summary Box
  const summaryH = 74;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - summaryH,
    width: contentWidth,
    height: summaryH,
    color: COLOR_IVORY,
    borderColor: COLOR_NAVY,
    borderWidth: 1.2,
  });

  page.drawText('TOTAL PEMBAYARAN DITERIMA', {
    x: MARGIN_X + 16,
    y: y - 24,
    size: 9,
    font: fonts.bold,
    color: COLOR_MUTED,
  });
  drawRightText(
    page,
    formatRupiahPlain(input.invoice.amount),
    A4_WIDTH - MARGIN_X - 16,
    y - 28,
    fonts.bold,
    18,
    COLOR_NAVY
  );

  page.drawLine({
    start: { x: MARGIN_X + 16, y: y - 42 },
    end: { x: A4_WIDTH - MARGIN_X - 16, y: y - 42 },
    thickness: 0.5,
    color: COLOR_LINE,
  });

  const terbilangLines = wrapText(
    `Terbilang: ${terbilangRupiah(input.invoice.amount)}`,
    fonts.italic,
    9.5,
    contentWidth - 32,
    2
  );
  terbilangLines.forEach((line, idx) => {
    page.drawText(line, {
      x: MARGIN_X + 16,
      y: y - 57 - idx * 12,
      size: 9.5,
      font: fonts.italic,
      color: COLOR_INK,
    });
  });

  y -= summaryH + 34;

  // Signature & Digital Stamp Block
  const cityLabel = sanitizePdfText(input.branch?.city || input.branch?.shortName || '');
  const placeDate = cityLabel ? `${cityLabel}, ${paidDateStr}` : paidDateStr;
  const sigRightX = A4_WIDTH - MARGIN_X - 190;

  page.drawText('Keterangan:', {
    x: MARGIN_X,
    y,
    size: 9,
    font: fonts.bold,
    color: COLOR_INK,
  });
  const noteLines = wrapText(
    'Simpan kwitansi ini sebagai bukti sah pelunasan biaya pendidikan. Seluruh pelunasan tercatat pada sistem keuangan sekolah dan dapat diverifikasi dengan nomor dokumen di atas.',
    fonts.regular,
    8.5,
    255,
    4
  );
  noteLines.forEach((line, idx) => {
    page.drawText(line, {
      x: MARGIN_X,
      y: y - 14 - idx * 12,
      size: 8.5,
      font: fonts.regular,
      color: COLOR_MUTED,
    });
  });

  const stampEnabled = Boolean(input.stampConfig?.enabled);
  const signerName = sanitizePdfText(
    input.stampConfig?.signerName || input.branch?.principalName || 'Staf Keuangan Sekolah'
  );
  const signerTitle = sanitizePdfText(
    input.stampConfig?.signerTitle || 'Administrasi & Keuangan'
  );

  page.drawText(placeDate, {
    x: sigRightX,
    y,
    size: 9.5,
    font: fonts.regular,
    color: COLOR_INK,
  });
  page.drawText(signerTitle, {
    x: sigRightX,
    y: y - 14,
    size: 9,
    font: fonts.bold,
    color: COLOR_MUTED,
  });

  if (stampEnabled) {
    drawDigitalStamp(
      page,
      fonts,
      sigRightX + 34,
      y - 50,
      input.stampConfig?.stampLabel || input.branch?.shortName || 'STEMPEL RESMI',
      docNumber
    );
    page.drawText('Ditandatangani secara digital', {
      x: sigRightX + 70,
      y: y - 48,
      size: 8,
      font: fonts.italic,
      color: COLOR_TEAL,
    });
    page.drawText(`Kode: ${docNumber}`, {
      x: sigRightX + 70,
      y: y - 60,
      size: 7.5,
      font: fonts.regular,
      color: COLOR_MUTED,
    });
  }

  page.drawLine({
    start: { x: sigRightX, y: y - 86 },
    end: { x: A4_WIDTH - MARGIN_X, y: y - 86 },
    thickness: 0.8,
    color: COLOR_INK,
  });
  page.drawText(signerName, {
    x: sigRightX,
    y: y - 100,
    size: 10,
    font: fonts.bold,
    color: COLOR_INK,
  });

  // Footer
  page.drawLine({
    start: { x: MARGIN_X, y: 52 },
    end: { x: A4_WIDTH - MARGIN_X, y: 52 },
    thickness: 0.6,
    color: COLOR_LINE,
  });
  page.drawText(
    sanitizePdfText(
      `${input.organizationName || 'Balita Center'} - ${input.branch?.name || 'Cabang'} | Dokumen ${docNumber}`
    ),
    {
      x: MARGIN_X,
      y: 38,
      size: 8,
      font: fonts.regular,
      color: COLOR_MUTED,
    }
  );
  drawRightText(
    page,
    'Halaman 1 dari 1',
    A4_WIDTH - MARGIN_X,
    38,
    fonts.regular,
    8,
    COLOR_MUTED
  );

  return pdfDoc.save();
}

export function buildReportCardDocumentNumber(card: StudentReportCard): string {
  const periodCode = card.period
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 10);
  const idTail = card.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-6);
  return `RPR-${periodCode || 'SEM'}-${idTail || '001'}`;
}

/**
 * Generates a crisp, single-page A4 official Approved Report Card (Rapor) PDF.
 * Only approved/published report cards (status === 'terbit') are allowed.
 */
export async function generateReportCardPdfBytes(
  input: ReportCardPdfInput
): Promise<Uint8Array> {
  if (input.reportCard.status !== 'terbit') {
    throw new Error(
      'Ekspor PDF resmi hanya tersedia untuk rapor yang sudah disetujui dan diterbitkan Kepala Sekolah.'
    );
  }

  const pdfDoc = await PDFDocument.create();
  const docNumber = buildReportCardDocumentNumber(input.reportCard);
  pdfDoc.setTitle(`Rapor Perkembangan ${sanitizePdfText(input.child.fullName)}`);
  pdfDoc.setAuthor(sanitizePdfText(input.organizationName || 'Balita Center'));
  pdfDoc.setSubject(`Rapor Berkala ${sanitizePdfText(input.reportCard.period)}`);

  const page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  const fonts = {
    regular: await pdfDoc.embedFont(StandardFonts.Helvetica),
    bold: await pdfDoc.embedFont(StandardFonts.HelveticaBold),
    italic: await pdfDoc.embedFont(StandardFonts.HelveticaOblique),
  };

  const contentWidth = A4_WIDTH - MARGIN_X * 2;
  let y = drawLetterhead(
    page,
    fonts,
    input.organizationName,
    input.branch,
    'Laporan Perkembangan Anak'
  );

  // Title & Document Metadata
  y -= 4;
  page.drawText('RAPOR PERKEMBANGAN ANAK', {
    x: MARGIN_X,
    y,
    size: 14.5,
    font: fonts.bold,
    color: COLOR_INK,
  });
  drawRightText(
    page,
    `No. Dokumen: ${docNumber}`,
    A4_WIDTH - MARGIN_X,
    y + 2,
    fonts.bold,
    9,
    COLOR_NAVY
  );

  y -= 14;
  const approvedDateStr = formatIndonesianDate(
    input.reportCard.publishedAt || new Date().toISOString().slice(0, 10)
  );
  page.drawText(
    `Periode: ${sanitizePdfText(input.reportCard.period)}${
      input.demoMode ? '  (Mode Demo)' : ''
    }`,
    {
      x: MARGIN_X,
      y,
      size: 9,
      font: fonts.regular,
      color: COLOR_MUTED,
    }
  );
  drawRightText(
    page,
    `Tanggal Pengesahan: ${approvedDateStr}`,
    A4_WIDTH - MARGIN_X,
    y,
    fonts.regular,
    9,
    COLOR_MUTED
  );

  // Student Info Box (2 columns, compact)
  y -= 12;
  const infoH = 54;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - infoH,
    width: contentWidth,
    height: infoH,
    color: COLOR_SURFACE,
    borderColor: COLOR_LINE,
    borderWidth: 0.8,
  });

  const col2X = MARGIN_X + contentWidth / 2 + 8;
  const drawInfoField = (x: number, fieldY: number, label: string, val: string) => {
    page.drawText(`${label}:`, {
      x,
      y: fieldY,
      size: 8.5,
      font: fonts.regular,
      color: COLOR_MUTED,
    });
    page.drawText(sanitizePdfText(val), {
      x: x + 78,
      y: fieldY,
      size: 9,
      font: fonts.bold,
      color: COLOR_INK,
    });
  };

  drawInfoField(
    MARGIN_X + 12,
    y - 18,
    'Nama Anak',
    `${input.child.fullName} (${input.child.nickname})`
  );
  drawInfoField(
    MARGIN_X + 12,
    y - 34,
    'Program / Kelas',
    `${input.child.program} - ${input.child.ageLabel}`
  );
  drawInfoField(
    MARGIN_X + 12,
    y - 48,
    'Wali Murid',
    input.child?.guardian?.name || 'Wali Murid'
  );

  drawInfoField(col2X, y - 18, 'Cabang', input.branch?.name || 'Cabang Utama');
  drawInfoField(col2X, y - 34, 'Fasilitator', input.reportCard.teacherName);
  drawInfoField(
    col2X,
    y - 48,
    'Status Rapor',
    'Disetujui & Terbit Resmi'
  );

  y -= infoH + 12;

  // Summary Highlight & Milestones Box
  const summaryLines = wrapText(
    input.reportCard.summaryHighlight,
    fonts.regular,
    8.5,
    contentWidth - 24,
    3
  );
  const milestones = input.reportCard.milestonesAchieved.slice(0, 3);
  const milestoneBoxH = 26 + summaryLines.length * 11 + milestones.length * 11 + 10;

  page.drawRectangle({
    x: MARGIN_X,
    y: y - milestoneBoxH,
    width: contentWidth,
    height: milestoneBoxH,
    color: COLOR_TEAL_BG,
    borderColor: COLOR_TEAL,
    borderWidth: 0.7,
  });

  let boxY = y - 14;
  page.drawText('SOROTAN PERKEMBANGAN & MILESTONE TERCAPAI', {
    x: MARGIN_X + 12,
    y: boxY,
    size: 8.5,
    font: fonts.bold,
    color: COLOR_TEAL,
  });
  boxY -= 13;
  summaryLines.forEach((line) => {
    page.drawText(line, {
      x: MARGIN_X + 12,
      y: boxY,
      size: 8.5,
      font: fonts.regular,
      color: COLOR_INK,
    });
    boxY -= 11;
  });
  boxY -= 3;
  milestones.forEach((m) => {
    const ml = wrapText(`- ${m}`, fonts.bold, 8, contentWidth - 24, 1)[0];
    page.drawText(ml, {
      x: MARGIN_X + 12,
      y: boxY,
      size: 8,
      font: fonts.bold,
      color: COLOR_NAVY,
    });
    boxY -= 11;
  });

  y -= milestoneBoxH + 12;

  // 6 PAUD Aspects Table Header
  page.drawText('PENILAIAN 6 ASPEK PERKEMBANGAN PAUD', {
    x: MARGIN_X,
    y,
    size: 9,
    font: fonts.bold,
    color: COLOR_INK,
  });
  y -= 10;

  const colAspectW = 115;
  const colLevelW = 112;
  const colNarW = contentWidth - colAspectW - colLevelW;

  const headerH = 20;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - headerH,
    width: contentWidth,
    height: headerH,
    color: COLOR_NAVY,
  });
  page.drawText('Aspek Perkembangan', {
    x: MARGIN_X + 8,
    y: y - 13,
    size: 8.5,
    font: fonts.bold,
    color: rgb(1, 1, 1),
  });
  page.drawText('Capaian', {
    x: MARGIN_X + colAspectW + 8,
    y: y - 13,
    size: 8.5,
    font: fonts.bold,
    color: rgb(1, 1, 1),
  });
  page.drawText('Narasi Observasi Guru', {
    x: MARGIN_X + colAspectW + colLevelW + 8,
    y: y - 13,
    size: 8.5,
    font: fonts.bold,
    color: rgb(1, 1, 1),
  });
  y -= headerH;

  // Reserve vertical budget for principal note + signatures + footer (~185pt)
  const aspects = input.reportCard.aspectNarratives.slice(0, 6);
  const availableTableHeight = Math.max(210, y - 205);
  const maxRowHeight = Math.floor(availableTableHeight / Math.max(1, aspects.length));

  aspects.forEach((asp, idx) => {
    const maxNarLines = maxRowHeight >= 46 ? 3 : 2;
    const narLines = wrapText(
      asp.narrative,
      fonts.regular,
      8,
      colNarW - 14,
      maxNarLines
    );
    const aspLines = wrapText(asp.aspect, fonts.bold, 8, colAspectW - 12, 2);
    const lvlLines = wrapText(asp.level, fonts.bold, 7.5, colLevelW - 12, 2);
    const linesCount = Math.max(narLines.length, aspLines.length, lvlLines.length);
    const rowH = Math.min(maxRowHeight, Math.max(28, linesCount * 10.5 + 10));

    if (idx % 2 === 1) {
      page.drawRectangle({
        x: MARGIN_X,
        y: y - rowH,
        width: contentWidth,
        height: rowH,
        color: COLOR_SURFACE,
      });
    }
    page.drawRectangle({
      x: MARGIN_X,
      y: y - rowH,
      width: contentWidth,
      height: rowH,
      borderColor: COLOR_LINE,
      borderWidth: 0.6,
    });

    aspLines.forEach((line, lIdx) => {
      page.drawText(line, {
        x: MARGIN_X + 8,
        y: y - 12 - lIdx * 10,
        size: 8,
        font: fonts.bold,
        color: COLOR_INK,
      });
    });

    const levelColor =
      asp.level === 'Berkembang Sangat Baik'
        ? COLOR_TEAL
        : asp.level === 'Perlu Pendampingan'
        ? rgb(180 / 255, 83 / 255, 9 / 255)
        : COLOR_NAVY;
    lvlLines.forEach((line, lIdx) => {
      page.drawText(line, {
        x: MARGIN_X + colAspectW + 8,
        y: y - 12 - lIdx * 9.5,
        size: 7.5,
        font: fonts.bold,
        color: levelColor,
      });
    });

    narLines.forEach((line, lIdx) => {
      page.drawText(line, {
        x: MARGIN_X + colAspectW + colLevelW + 8,
        y: y - 12 - lIdx * 10,
        size: 8,
        font: fonts.regular,
        color: COLOR_INK,
      });
    });

    y -= rowH;
  });

  // Principal Approval Note
  if (input.reportCard.principalNote) {
    y -= 10;
    const noteLines = wrapText(
      `Catatan Kepala Sekolah: ${input.reportCard.principalNote}`,
      fonts.italic,
      8.5,
      contentWidth - 20,
      2
    );
    const noteH = noteLines.length * 11 + 12;
    page.drawRectangle({
      x: MARGIN_X,
      y: y - noteH,
      width: contentWidth,
      height: noteH,
      color: COLOR_IVORY,
      borderColor: COLOR_LINE,
      borderWidth: 0.7,
    });
    noteLines.forEach((line, idx) => {
      page.drawText(line, {
        x: MARGIN_X + 10,
        y: y - 14 - idx * 11,
        size: 8.5,
        font: fonts.italic,
        color: COLOR_INK,
      });
    });
    y -= noteH;
  }

  // Two-column Signature & Digital Stamp Block anchored cleanly above footer
  const sigTopY = Math.min(y - 18, 165);
  const cityLabel = sanitizePdfText(
    input.branch?.city || input.branch?.shortName || ''
  );
  const placeDate = cityLabel ? `${cityLabel}, ${approvedDateStr}` : approvedDateStr;

  const leftSigX = MARGIN_X + 10;
  const rightSigX = A4_WIDTH - MARGIN_X - 200;

  page.drawText('Disusun oleh,', {
    x: leftSigX,
    y: sigTopY,
    size: 8.5,
    font: fonts.regular,
    color: COLOR_MUTED,
  });
  page.drawText('Fasilitator Kelas', {
    x: leftSigX,
    y: sigTopY - 12,
    size: 8.5,
    font: fonts.bold,
    color: COLOR_INK,
  });
  page.drawLine({
    start: { x: leftSigX, y: sigTopY - 68 },
    end: { x: leftSigX + 160, y: sigTopY - 68 },
    thickness: 0.7,
    color: COLOR_INK,
  });
  page.drawText(sanitizePdfText(input.reportCard.teacherName), {
    x: leftSigX,
    y: sigTopY - 81,
    size: 9,
    font: fonts.bold,
    color: COLOR_INK,
  });

  const stampEnabled = Boolean(input.stampConfig?.enabled);
  const principalSigner = sanitizePdfText(
    input.stampConfig?.signerName ||
      input.reportCard.approvedBy ||
      input.branch?.principalName ||
      'Kepala Sekolah'
  );
  const principalTitle = sanitizePdfText(
    input.stampConfig?.signerTitle || 'Kepala Sekolah'
  );

  page.drawText(placeDate, {
    x: rightSigX,
    y: sigTopY,
    size: 8.5,
    font: fonts.regular,
    color: COLOR_MUTED,
  });
  page.drawText(`Disetujui, ${principalTitle}`, {
    x: rightSigX,
    y: sigTopY - 12,
    size: 8.5,
    font: fonts.bold,
    color: COLOR_INK,
  });

  if (stampEnabled) {
    drawDigitalStamp(
      page,
      fonts,
      rightSigX + 30,
      sigTopY - 43,
      input.stampConfig?.stampLabel || input.branch?.shortName || 'STEMPEL RESMI',
      docNumber
    );
    page.drawText('Pengesahan digital aktif', {
      x: rightSigX + 64,
      y: sigTopY - 41,
      size: 7.5,
      font: fonts.italic,
      color: COLOR_TEAL,
    });
    page.drawText(`Ref: ${docNumber}`, {
      x: rightSigX + 64,
      y: sigTopY - 52,
      size: 7,
      font: fonts.regular,
      color: COLOR_MUTED,
    });
  }

  page.drawLine({
    start: { x: rightSigX, y: sigTopY - 68 },
    end: { x: A4_WIDTH - MARGIN_X - 10, y: sigTopY - 68 },
    thickness: 0.7,
    color: COLOR_INK,
  });
  page.drawText(principalSigner, {
    x: rightSigX,
    y: sigTopY - 81,
    size: 9,
    font: fonts.bold,
    color: COLOR_INK,
  });

  // Footer
  page.drawLine({
    start: { x: MARGIN_X, y: 48 },
    end: { x: A4_WIDTH - MARGIN_X, y: 48 },
    thickness: 0.6,
    color: COLOR_LINE,
  });
  page.drawText(
    sanitizePdfText(
      `${input.organizationName || 'Balita Center'} - ${
        input.branch?.name || 'Cabang'
      } | Rapor Resmi ${docNumber}`
    ),
    {
      x: MARGIN_X,
      y: 34,
      size: 7.8,
      font: fonts.regular,
      color: COLOR_MUTED,
    }
  );
  drawRightText(
    page,
    'Halaman 1 dari 1',
    A4_WIDTH - MARGIN_X,
    34,
    fonts.regular,
    7.8,
    COLOR_MUTED
  );

  return pdfDoc.save();
}

function triggerBrowserPdfDownload(bytes: Uint8Array, fileName: string) {
  const safeBytes = new Uint8Array(bytes);
  const blob = new Blob([safeBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function downloadReceiptPdf(input: ReceiptPdfInput): Promise<string> {
  const bytes = await generateReceiptPdfBytes(input);
  const rawNum = input.invoice.receiptNumber || input.invoice.invoiceNumber || 'SPP';
  const safeNum = rawNum.replace(/[^a-zA-Z0-9_-]/g, '-');
  const fileName = `Kwitansi-SPP-${safeNum}.pdf`;
  triggerBrowserPdfDownload(bytes, fileName);
  return fileName;
}

export async function downloadReportCardPdf(
  input: ReportCardPdfInput
): Promise<string> {
  const bytes = await generateReportCardPdfBytes(input);
  const safeChild = input.child.fullName
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const docNum = buildReportCardDocumentNumber(input.reportCard);
  const fileName = `Rapor-${safeChild || 'Siswa'}-${docNum}.pdf`;
  triggerBrowserPdfDownload(bytes, fileName);
  return fileName;
}
