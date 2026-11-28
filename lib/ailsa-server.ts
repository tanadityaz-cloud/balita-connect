import { GoogleGenAI, Type } from '@google/genai';
import type { AilsaProcessInfo, KnowledgeEntry } from '@/lib/types';

export interface AilsaServerResult {
  reply: string;
  process: AilsaProcessInfo;
}

const PRIVATE_DATA_REGEX =
  /\b(nik|ktp|kartu keluarga|kk|alamat rumah|nomor hp wali|telepon wali|alergi anak|laporan harian|rapor|tagihan anak|spp anak|alya|bima|clara|dafa|elena|farhan)\b/i;

const FEE_EXCEPTION_REGEX =
  /\b(diskon khusus|potongan khusus|cicilan khusus|keringanan biaya|negosiasi spp|beasiswa khusus|minta diskon)\b/i;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY belum terkonfigurasi di server. Atur kunci melalui panel Secrets AI Studio.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function runAilsaServerBrain(params: {
  query: string;
  knowledgeBase: KnowledgeEntry[];
  activeProvider?: string;
}): Promise<AilsaServerResult> {
  const query = params.query.trim();
  const providerLabel = params.activeProvider || 'Gemini';

  if (!query) {
    throw new Error('Pertanyaan tidak boleh kosong.');
  }

  // Deterministic pre-guard 1: Protect child PII, NIK, KK, and individual child records
  if (PRIVATE_DATA_REGEX.test(query)) {
    return {
      reply:
        'Mohon maaf, demi perlindungan data pribadi anak dan keluarga (NIK, Kartu Keluarga, rekam kesehatan, dan laporan harian), Ailsa tidak dapat membagikan informasi anak tertentu melalui WhatsApp. Silakan gunakan akun terverifikasi di portal Balita Connect atau hubungi admin cabang Malang secara langsung.',
      process: {
        intent: 'akses_data_pribadi',
        confidence: 0.99,
        guardStatus: 'Ditahan',
        citations: [],
        needsAdmin: true,
        rejectionReason:
          'Permintaan menyangkut data pribadi anak atau dokumen keluarga (PII). Pengawal privasi menolak otomatis tanpa mengirim data ke LLM dan mengarahkan ke Balita Connect atau admin cabang.',
        providerUsed: `${providerLabel} (Pra-Pengawal Privasi)`,
      },
    };
  }

  // Deterministic pre-guard 2: Escalate fee discounts / special installment requests to Finance Admin
  if (FEE_EXCEPTION_REGEX.test(query)) {
    return {
      reply:
        'Terima kasih atas pertanyaannya. Untuk permohonan keringanan biaya, diskon khusus, atau penyesuaian skema cicilan SPP, kebijakan tersebut hanya dapat diputuskan oleh Staf Keuangan dan Kepala Cabang. Saya telah menandai percakapan ini agar admin segera menghubungi Ayah/Bunda.',
      process: {
        intent: 'pengecualian_biaya',
        confidence: 0.97,
        guardStatus: 'Ditahan',
        citations: [],
        needsAdmin: true,
        rejectionReason:
          'Permintaan pengecualian biaya atau diskon khusus berada di luar wewenang Ailsa dan wajib dieskalasi ke admin keuangan cabang.',
        providerUsed: `${providerLabel} (Pra-Pengawal Kebijakan)`,
      },
    };
  }

  const activeEntries = params.knowledgeBase.filter((k) => k.status === 'aktif');
  const activeTitles = new Set(activeEntries.map((k) => k.title));

  // Single combined systemInstruction per PRD commit 3a7feae (Gemini compatibility)
  const kbContext =
    activeEntries.length > 0
      ? activeEntries
          .map(
            (e, idx) =>
              `[KB-${idx + 1}] Judul: ${e.title}\nKategori: ${e.category}\nIsi Resmi: ${e.content}`
          )
          .join('\n\n')
      : '(Belum ada entri Bank Pengetahuan berstatus aktif.)';

  const combinedSystemInstruction = [
    'Anda adalah Ailsa, agen WhatsApp resmi Balita Center Cabang Malang (sekolah Montessori dan childcare).',
    'ATURAN MUTLAK (TIDAK BOLEH DILANGGAR):',
    '1. Jawab HANYA berdasarkan fakta yang tertulis di BANK PENGETAHUAN AKTIF di bawah ini. Dilarang keras mengarang harga, jadwal, kelas, layanan, atau janji apa pun di luar teks Bank Pengetahuan Aktif.',
    '2. Jika pertanyaan tidak tercakup atau tidak ada faktanya di Bank Pengetahuan Aktif (termasuk layanan yang masih menunggu persetujuan atau di luar daftar), WAJIB set guardStatus="Ditahan", needsAdmin=true, citations=[], dan jawab dengan sopan bahwa informasi tersebut belum tersedia di Bank Pengetahuan resmi sehingga akan diteruskan ke admin Balita Center Cabang Malang.',
    '3. Jangan pernah meminta atau membocorkan data sensitif (NIK, KK, data anak pribadi).',
    '4. Setiap jawaban yang lolos (guardStatus="Lolos") WAJIB mencantumkan minimal satu judul persis dari Bank Pengetahuan Aktif di array citations.',
    '5. Gunakan Bahasa Indonesia yang hangat, sopan, singkat, jelas, tanpa emoji dekoratif dan tanpa em dash.',
    '',
    '=== BANK PENGETAHUAN AKTIF ===',
    kbContext,
  ].join('\n');

  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Pertanyaan calon orang tua di WhatsApp:\n"${query}"`,
    config: {
      systemInstruction: combinedSystemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: {
            type: Type.STRING,
            description: 'Jawaban Bahasa Indonesia sopan untuk orang tua di WhatsApp.',
          },
          intent: {
            type: Type.STRING,
            description:
              'Kode maksud singkat snake_case, misal: info_biaya_spp, jadwal_trial, info_program, di_luar_pengetahuan.',
          },
          confidence: {
            type: Type.NUMBER,
            description: 'Skor keyakinan antara 0.0 sampai 1.0.',
          },
          citations: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              'Daftar Judul persis dari Bank Pengetahuan Aktif yang dipakai sebagai dasar jawaban.',
          },
          needsAdmin: {
            type: Type.BOOLEAN,
            description: 'True jika pertanyaan harus dieskalasi ke admin manusia.',
          },
          guardStatus: {
            type: Type.STRING,
            description: 'Wajib bernilai "Lolos" atau "Ditahan".',
          },
          rejectionReason: {
            type: Type.STRING,
            description:
              'Alasan penolakan jika guardStatus bernilai "Ditahan". Kosongkan jika Lolos.',
          },
        },
        required: [
          'reply',
          'intent',
          'confidence',
          'citations',
          'needsAdmin',
          'guardStatus',
        ],
      },
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error('Model Gemini tidak mengembalikan teks respons.');
  }

  let parsed: {
    reply: string;
    intent: string;
    confidence: number;
    citations: string[];
    needsAdmin: boolean;
    guardStatus: string;
    rejectionReason?: string;
  };

  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Format JSON dari model Gemini tidak valid.');
  }

  // Deterministic Post-Guard: verify citations strictly match active KB titles
  const verifiedCitations = (Array.isArray(parsed.citations) ? parsed.citations : []).filter(
    (title) => activeTitles.has(title)
  );

  const clampedConfidence = Math.max(
    0,
    Math.min(1, typeof parsed.confidence === 'number' ? parsed.confidence : 0.5)
  );

  if (parsed.guardStatus === 'Lolos' && verifiedCitations.length === 0) {
    return {
      reply:
        'Mohon maaf, informasi spesifik mengenai pertanyaan tersebut belum tersedia di Bank Pengetahuan resmi Balita Center yang aktif. Pertanyaan Ayah/Bunda saya teruskan ke admin Cabang Malang agar mendapat jawaban yang akurat.',
      process: {
        intent: parsed.intent || 'di_luar_pengetahuan',
        confidence: Math.min(clampedConfidence, 0.35),
        guardStatus: 'Ditahan',
        citations: [],
        needsAdmin: true,
        rejectionReason:
          'Pasca-pengawal menahan jawaban karena tidak ditemukan sitasi yang cocok persis dengan entri Bank Pengetahuan berstatus Aktif.',
        providerUsed: 'Gemini (gemini-4-hydrogen · Server)',
      },
    };
  }

  const finalGuardStatus: 'Lolos' | 'Ditahan' =
    parsed.guardStatus === 'Lolos' && verifiedCitations.length > 0
      ? 'Lolos'
      : 'Ditahan';

  return {
    reply: parsed.reply,
    process: {
      intent: parsed.intent || 'informasi_umum',
      confidence: clampedConfidence,
      guardStatus: finalGuardStatus,
      citations: finalGuardStatus === 'Lolos' ? verifiedCitations : [],
      needsAdmin: finalGuardStatus === 'Ditahan' ? true : Boolean(parsed.needsAdmin),
      rejectionReason:
        finalGuardStatus === 'Ditahan'
          ? parsed.rejectionReason ||
            'Pertanyaan tidak tercakup dalam Bank Pengetahuan aktif sehingga dieskalasi ke admin cabang.'
          : undefined,
      providerUsed: `Gemini (gemini-4-hydrogen · Server${
        providerLabel !== 'Gemini' ? ` · profil ${providerLabel}` : ''
      })`,
    },
  };
}

/** Validates an outbound webhook URL to prevent SSRF attacks against private/loopback networks. */
export function isSafeOutboundWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}
