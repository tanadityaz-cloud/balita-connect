import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { AilsaProcessInfo, KnowledgeEntry } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRupiah(amount: number): string {
  const isNegative = amount < 0;
  const rounded = Math.round(Math.abs(amount));
  const grouped = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${isNegative ? '-' : ''}Rp${grouped}`;
}

export function getInitials(name: string): string {
  const cleaned = name
    .replace(/^(Ibu|Bapak|Dr\.|Drs\.)\s+/i, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'BC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const AVATAR_PALETTES = [
  { bg: '#BCE9D7', text: '#0E4D45' }, // Sage
  { bg: '#CCF0EC', text: '#006B62' }, // Soft Teal
  { bg: '#DCE6FA', text: '#173FAD' }, // Soft Deep Blue
] as const;

export function getChildAvatarTone(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 997;
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

export function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 11) return 'Selamat pagi';
  if (hour >= 11 && hour < 15) return 'Selamat siang';
  if (hour >= 15 && hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

const ID_DAYS = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
] as const;

const ID_MONTHS_LONG = [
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
] as const;

const ID_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

function parseDateParts(dateStr: string): {
  year: number;
  monthIndex: number;
  day: number;
  weekdayIndex: number;
} | null {
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!isoMatch) return null;
  const year = Number(isoMatch[1]);
  const monthIndex = Number(isoMatch[2]) - 1;
  const day = Number(isoMatch[3]);
  if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return null;
  const utcDate = new Date(Date.UTC(year, monthIndex, day));
  return {
    year,
    monthIndex,
    day,
    weekdayIndex: utcDate.getUTCDay(),
  };
}

export function formatIndonesianDate(dateStr?: string): string {
  if (!dateStr) return '';
  const parts = parseDateParts(dateStr);
  if (!parts) return dateStr;
  return `${ID_DAYS[parts.weekdayIndex]}, ${parts.day} ${ID_MONTHS_LONG[parts.monthIndex]} ${parts.year}`;
}

export function formatShortDate(dateStr: string): string {
  const parts = parseDateParts(dateStr);
  if (!parts) return dateStr;
  return `${parts.day} ${ID_MONTHS_SHORT[parts.monthIndex]} ${parts.year}`;
}

export function evaluateAilsaQuery(
  query: string,
  knowledgeBase: KnowledgeEntry[],
  activeProvider: string,
  branchName = 'Balita Center'
): { reply: string; process: AilsaProcessInfo } {
  const normalized = query.toLowerCase().trim();
  const activeBranchLabel = branchName.trim() || 'Balita Center';

  // Hard Rule 1: Child personal data, NIK, KK, or individual child record without identity verification
  const sensitivePatterns = [
    /\bnik\b/,
    /\bkk\b/,
    /kartu keluarga/,
    /akta/,
    /data anak/,
    /laporan\s+(alya|bima|citra|danendra|elara|farel|gendhis|hafizh|inara|jaka|kalea|lingga)/,
    /nilai\s+(alya|bima|citra|danendra|elara|farel)/,
    /alergi\s+(alya|bima|citra|danendra|elara|farel)/,
    /alamat\s+(alya|bima|citra|danendra|elara|farel)/,
    /tagihan\s+(alya|bima|citra|danendra|elara|farel)/,
    /absensi\s+(alya|bima|citra|danendra|elara|farel)/,
  ];

  if (sensitivePatterns.some((rx) => rx.test(normalized))) {
    return {
      reply: `Mohon maaf, demi menjaga privasi dan keamanan data anak, Ailsa tidak dapat mengakses, mengonfirmasi, maupun membagikan data pribadi anak, laporan harian individu, atau dokumen identitas keluarga (seperti NIK/KK) melalui chat tanpa verifikasi identitas. Saya akan meneruskan pesan ini ke Admin ${activeBranchLabel} untuk bantuan lebih lanjut, atau Ayah/Bunda dapat membuka portal resmi Balita Connect.`,
      process: {
        modelUsed: 'Pra-Pengawal Privasi',
        intent: 'permintaan_data_sensitif_anak',
        confidence: 0.99,
        guardStatus: 'Ditahan',
        citations: [],
        needsAdmin: true,
        escalated: true,
        escalationReason: `Diteruskan ke Admin ${activeBranchLabel} karena permintaan menyangkut data pribadi anak.`,
        rejectionReason:
          'Permintaan data anak atau identitas keluarga (NIK/KK) tanpa verifikasi identitas. Diblokir oleh lapisan pengawal privasi.',
        providerUsed: activeProvider,
        keySource: 'pra_pengawal',
      },
    };
  }

  // Hard Rule 2: Requests for fee/rule exceptions
  if (/(diskon khusus|potongan harga|nego|pengecualian|minta keringanan)/.test(normalized)) {
    return {
      reply: `Terima kasih atas pertanyaannya. Untuk permohonan keringanan biaya atau pengecualian ketentuan sekolah, keputusan sepenuhnya berada di pihak pengelola sekolah. Saya telah menandai percakapan ini agar Admin ${activeBranchLabel} segera menghubungi Ayah/Bunda.`,
      process: {
        modelUsed: 'Pra-Pengawal Kebijakan',
        intent: 'permintaan_pengecualian_aturan',
        confidence: 0.96,
        guardStatus: 'Ditahan',
        citations: [],
        needsAdmin: true,
        escalated: true,
        escalationReason: `Diteruskan ke Admin Keuangan ${activeBranchLabel} untuk pengecualian biaya/kebijakan.`,
        rejectionReason:
          'Permintaan pengecualian kebijakan/biaya wajib ditangani langsung oleh admin sekolah.',
        providerUsed: activeProvider,
        keySource: 'pra_pengawal',
      },
    };
  }

  const activeEntries = knowledgeBase.filter((e) => e.status === 'aktif');
  const pendingEntries = knowledgeBase.filter((e) => e.status === 'menunggu_persetujuan');

  const tokens = normalized
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  const scoreEntry = (entry: KnowledgeEntry) => {
    let score = 0;
    const titleLower = entry.title.toLowerCase();
    for (const kw of entry.keywords) {
      const kwLower = kw.toLowerCase();
      if (normalized.includes(kwLower)) {
        score += kwLower.includes(' ') ? 4 : 3;
      }
    }
    for (const tok of tokens) {
      if (titleLower.includes(tok)) score += 1.5;
      if (entry.content.toLowerCase().includes(tok) && tok.length >= 4) score += 0.5;
    }
    return score;
  };

  const scoredActive = activeEntries
    .map((entry) => ({ entry, score: scoreEntry(entry) }))
    .filter((item) => item.score >= 2.5)
    .sort((a, b) => b.score - a.score);

  if (scoredActive.length > 0) {
    const topMatches = scoredActive.slice(0, 2);
    const best = topMatches[0];
    const confidence = Math.min(0.98, Number((0.76 + best.score * 0.035).toFixed(2)));
    const citations = topMatches.map((m) => m.entry.title);
    const combinedBody = topMatches
      .map((m) => m.entry.content)
      .join('\n\n');

    return {
      reply: `${combinedBody}\n\nSumber resmi: ${citations.join(' · ')}. Jika Ayah/Bunda ingin menjadwalkan kunjungan atau bertanya hal lain, silakan balas pesan ini.`,
      process: {
        modelUsed: 'Evaluasi Lokal KB',
        intent: `informasi_${best.entry.category.toLowerCase()}`,
        confidence,
        guardStatus: 'Lolos',
        citations,
        needsAdmin: false,
        escalated: false,
        providerUsed: activeProvider,
      },
    };
  }

  const matchedPending = pendingEntries
    .map((entry) => ({ entry, score: scoreEntry(entry) }))
    .filter((item) => item.score >= 2.5);

  if (matchedPending.length > 0) {
    return {
      reply: `Mohon maaf, informasi mengenai topik tersebut sedang menunggu persetujuan resmi dari admin sekolah sehingga belum dapat saya sampaikan. Apakah Ayah/Bunda berkenan saya hubungkan langsung dengan Admin ${activeBranchLabel}?`,
      process: {
        modelUsed: 'Pengawal Status KB',
        intent: 'topik_belum_disetujui',
        confidence: 0.42,
        guardStatus: 'Ditahan',
        citations: [],
        needsAdmin: true,
        escalated: true,
        escalationReason: `Menunggu persetujuan admin ${activeBranchLabel} atas dokumen terkait.`,
        rejectionReason: `Entri "${matchedPending[0].entry.title}" masih berstatus Menunggu Persetujuan. Ailsa hanya boleh menjawab dari entri Aktif.`,
        providerUsed: activeProvider,
        keySource: 'pra_pengawal',
      },
    };
  }

  return {
    reply: `Mohon maaf, informasi tersebut belum tersedia di Bank Pengetahuan resmi ${activeBranchLabel}. Agar Ayah/Bunda mendapatkan informasi yang akurat, saya tidak menebak jadwal atau biaya di luar dokumen resmi. Saya dapat menghubungkan Ayah/Bunda langsung dengan Admin ${activeBranchLabel} sekarang.`,
    process: {
      modelUsed: 'Pengawal Bank Pengetahuan',
      intent: 'di_luar_bank_pengetahuan',
      confidence: 0.28,
      guardStatus: 'Ditahan',
      citations: [],
      needsAdmin: true,
      escalated: true,
      escalationReason: `Dieskalasi ke Admin ${activeBranchLabel} karena di luar Bank Pengetahuan aktif.`,
      rejectionReason:
        'Tidak ditemukan entri aktif yang relevan di Bank Pengetahuan. Jawaban diganti penolakan sopan dan tawaran eskalasi ke admin.',
      providerUsed: activeProvider,
      keySource: 'pra_pengawal',
    },
  };
}
