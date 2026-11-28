import { GoogleGenAI, Type } from '@google/genai';
import type { LlmProviderName } from '@/lib/firestore-store';
import {
  getSchoolLlmConfigServer,
  sanitizeWorkspaceId,
} from '@/lib/llm-config-store';
import {
  isSafeOutboundHttpsUrl,
  isValidLlmProvider,
  LLM_PROVIDER_PRESETS,
} from '@/lib/llm-presets';
import type { AilsaProcessInfo, KnowledgeEntry } from '@/lib/types';

export interface AilsaServerResult {
  reply: string;
  process: AilsaProcessInfo;
}

export class AilsaConfigError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'AilsaConfigError';
    this.statusCode = statusCode;
  }
}

const PRIVATE_DATA_REGEX =
  /\b(nik|ktp|kartu keluarga|kk|alamat rumah|nomor hp wali|telepon wali|alergi anak|laporan harian|rapor|tagihan anak|spp anak|absensi anak|nilai anak)\b/i;

const FEE_EXCEPTION_REGEX =
  /\b(diskon khusus|potongan khusus|potongan harga|cicilan khusus|keringanan biaya|negosiasi spp|beasiswa khusus|minta diskon|minta keringanan|pengecualian aturan|pengecualian biaya)\b/i;

const TOPIC_ANCHORS = [
  'spp',
  'biaya',
  'uang pangkal',
  'pangkal',
  'toddler',
  'playgroup',
  'tk a',
  'tk b',
  'daycare',
  'trial',
  'kunjungan',
  'operasional',
  'jam',
  'seragam',
  'pendaftaran',
  'syarat',
  'usia',
  'jadwal',
  'antar jemput',
  'camilan',
  'makan',
];

const POLARITY_PAIRS: [RegExp, RegExp, string][] = [
  [/\b(tidak tersedia|belum tersedia|tidak membuka|tidak ada)\b/i, /\b(tersedia|membuka|dilengkapi|menyediakan)\b/i, 'ketersediaan layanan'],
  [/\b(tutup|libur)\b/i, /\b(buka|beroperasi)\b/i, 'status operasional'],
  [/\b(tidak wajib|opsional|bebas)\b/i, /\b(wajib|harus)\b/i, 'ketentuan wajib/opsional'],
  [/\b(gratis|tanpa biaya|bebas biaya)\b/i, /\b(berbayar|biaya tambahan|dikenakan biaya)\b/i, 'status biaya gratis/berbayar'],
  [/\b(dilarang|tidak diperbolehkan|tidak boleh)\b/i, /\b(diperbolehkan|diizinkan|boleh)\b/i, 'aturan izin/larangan'],
];

function extractRupiahNumbers(text: string): string[] {
  const matches = text.match(/rp\s*[\d.,]+/gi) || [];
  const normalized = new Set<string>();
  for (const m of matches) {
    const digits = m.replace(/[^\d]/g, '');
    if (digits.length >= 4) {
      normalized.add(digits);
    }
  }
  return Array.from(normalized);
}

function extractClockTimes(text: string): string[] {
  const matches = text.match(/\b([01]?\d|2[0-3])[.:]([0-5]\d)\b/g) || [];
  return Array.from(new Set(matches.map((t) => t.replace(':', '.'))));
}

function extractSubjectPricePairs(text: string): Map<string, string> {
  const lower = text.toLowerCase();
  const subjects = ['toddler', 'playgroup', 'tk a', 'tk b', 'uang pangkal', 'daycare', 'trial', 'seragam'];
  const map = new Map<string, string>();
  for (const subj of subjects) {
    const rx = new RegExp(`${subj}[^.\\n]{0,45}?rp\\s*([\\d.,]+)`, 'i');
    const hit = rx.exec(lower);
    if (hit?.[1]) {
      const digits = hit[1].replace(/[^\d]/g, '');
      if (digits.length >= 4) {
        map.set(subj, digits);
      }
    }
  }
  return map;
}

function scoreEntryRelevance(queryLower: string, queryTokens: string[], entry: KnowledgeEntry): number {
  let score = 0;
  const titleLower = entry.title.toLowerCase();
  const contentLower = entry.content.toLowerCase();
  for (const kw of entry.keywords || []) {
    const kwLower = kw.toLowerCase().trim();
    if (kwLower && queryLower.includes(kwLower)) {
      score += kwLower.includes(' ') ? 4 : 3;
    }
  }
  for (const tok of queryTokens) {
    if (titleLower.includes(tok)) score += 1.5;
    if (tok.length >= 4 && contentLower.includes(tok)) score += 0.6;
  }
  return score;
}

/**
 * Deterministic conflict detector on ACTIVE KB entries relevant to the user's query.
 * When two active documents contradict on prices, schedules, or policy polarity,
 * Ailsa MUST escalate to admin instead of picking a winner (PRD Bab 08).
 */
export function detectActiveKnowledgeConflicts(
  query: string,
  activeEntries: KnowledgeEntry[]
): { entryA: KnowledgeEntry; entryB: KnowledgeEntry; detail: string } | null {
  if (activeEntries.length < 2) return null;

  const queryLower = query.toLowerCase().trim();
  const queryTokens = queryLower
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  const relevant = activeEntries
    .map((entry) => ({
      entry,
      score: scoreEntryRelevance(queryLower, queryTokens, entry),
    }))
    .filter((item) => item.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  if (relevant.length < 2) return null;

  for (let i = 0; i < relevant.length; i += 1) {
    for (let j = i + 1; j < relevant.length; j += 1) {
      const a = relevant[i].entry;
      const b = relevant[j].entry;

      const textA = `${a.title} ${a.content}`.toLowerCase();
      const textB = `${b.title} ${b.content}`.toLowerCase();

      const sharedAnchors = TOPIC_ANCHORS.filter(
        (anchor) => textA.includes(anchor) && textB.includes(anchor)
      );
      const sameTopic = a.category === b.category || sharedAnchors.length >= 1;
      if (!sameTopic) continue;

      const pricesA = extractSubjectPricePairs(textA);
      const pricesB = extractSubjectPricePairs(textB);
      for (const [subj, valA] of pricesA.entries()) {
        const valB = pricesB.get(subj);
        if (valB && valA !== valB) {
          return {
            entryA: a,
            entryB: b,
            detail: `nominal biaya "${subj}" berbeda (Rp${Number(valA).toLocaleString('id-ID')} vs Rp${Number(valB).toLocaleString('id-ID')})`,
          };
        }
      }

      const rawPricesA = extractRupiahNumbers(textA);
      const rawPricesB = extractRupiahNumbers(textB);
      if (
        a.category === b.category &&
        sharedAnchors.length >= 1 &&
        rawPricesA.length > 0 &&
        rawPricesB.length > 0
      ) {
        const setB = new Set(rawPricesB);
        const hasAnyOverlap = rawPricesA.some((p) => setB.has(p));
        if (!hasAnyOverlap) {
          return {
            entryA: a,
            entryB: b,
            detail: `nominal biaya pada kategori ${a.category} saling berbeda`,
          };
        }
      }

      if (
        sharedAnchors.some((anc) => ['jam', 'operasional', 'jadwal', 'trial', 'daycare'].includes(anc))
      ) {
        const timesA = extractClockTimes(textA);
        const timesB = extractClockTimes(textB);
        if (timesA.length > 0 && timesB.length > 0) {
          const sigA = timesA.sort().join(',');
          const sigB = timesB.sort().join(',');
          if (sigA !== sigB) {
            return {
              entryA: a,
              entryB: b,
              detail: `jam/jadwal operasional berbeda (${timesA.join(', ')} vs ${timesB.join(', ')})`,
            };
          }
        }
      }

      if (sharedAnchors.length >= 1) {
        for (const [negRx, posRx, label] of POLARITY_PAIRS) {
          const aNeg = negRx.test(textA);
          const bNeg = negRx.test(textB);
          const aPos = !aNeg && posRx.test(textA);
          const bPos = !bNeg && posRx.test(textB);
          if ((aNeg && bPos) || (bNeg && aPos)) {
            return {
              entryA: a,
              entryB: b,
              detail: `pertentangan ketentuan ${label} pada topik "${sharedAnchors[0]}"`,
            };
          }
        }
      }
    }
  }

  return null;
}

/**
 * Combines system prompt + active Knowledge Base into ONE SINGLE system message.
 * Critical compatibility requirement per PRD Bab 08 (commit 3a7feae):
 * Gemini endpoints only honor ONE system message.
 */
export function buildCombinedSystemMessage(
  branchLabel: string,
  activeEntries: KnowledgeEntry[]
): string {
  const kbContext =
    activeEntries.length > 0
      ? activeEntries
          .map(
            (e, idx) =>
              `[KB-${idx + 1}] Judul: ${e.title}\nKategori: ${e.category}\nIsi Resmi: ${e.content}`
          )
          .join('\n\n')
      : '(Belum ada entri Bank Pengetahuan berstatus aktif.)';

  return [
    `Anda adalah Ailsa, agen WhatsApp resmi ${branchLabel} (sekolah Montessori dan childcare).`,
    '',
    'ATURAN MUTLAK (WAJIB DIPATUHI):',
    '1. Jawab HANYA berdasarkan fakta tertulis di BANK PENGETAHUAN AKTIF di bawah ini. Dilarang mengarang harga, jadwal, kelas, layanan, atau janji di luar teks Bank Pengetahuan Aktif.',
    `2. Jika pertanyaan tidak tercakup atau tidak ada faktanya di Bank Pengetahuan Aktif, WAJIB set guardStatus="Ditahan", needsAdmin=true, escalated=true, citations=[], dan jawab sopan bahwa informasi belum tersedia di Bank Pengetahuan resmi ${branchLabel} sehingga diteruskan ke Admin ${branchLabel}.`,
    `3. ATURAN KONFLIK DOKUMEN: Jika ditemukan DUA atau lebih dokumen aktif yang saling bertentangan (misal harga, jam, atau aturan berbeda untuk topik yang sama), DILARANG MEMILIH PEMENANG. WAJIB set guardStatus="Ditahan", intent="konflik_pengetahuan", needsAdmin=true, escalated=true, conflictingTitles=[judul dokumen A, judul dokumen B], dan informasikan dengan sopan bahwa percakapan dieskalasi ke Admin ${branchLabel} untuk kepastian resmi.`,
    '4. Jangan pernah meminta, mengonfirmasi, atau membocorkan data pribadi anak/keluarga (NIK, KK, laporan harian individu, rekam kesehatan).',
    '5. Setiap jawaban dengan guardStatus="Lolos" WAJIB mencantumkan minimal satu Judul persis dari Bank Pengetahuan Aktif di array citations. Jangan pernah menuliskan ID/UUID internal di teks reply.',
    '6. Gunakan Bahasa Indonesia yang ramah, profesional, singkat, jelas, tanpa emoji dekoratif dan tanpa em dash.',
    '',
    'KELUARAN WAJIB BERUPA SATU OBJEK JSON VALID (tanpa teks tambahan di luar JSON) dengan skema persis:',
    '{',
    '  "reply": "string (jawaban Bahasa Indonesia sopan untuk orang tua)",',
    '  "intent": "string (kode snake_case, misal: info_biaya_spp, jadwal_trial, konflik_pengetahuan, di_luar_pengetahuan)",',
    '  "confidence": 0.0,',
    '  "citations": ["Judul persis dari Bank Pengetahuan Aktif"],',
    '  "needsAdmin": false,',
    '  "escalated": false,',
    '  "escalationReason": "string opsional alasan eskalasi ke admin",',
    '  "guardStatus": "Lolos atau Ditahan",',
    '  "rejectionReason": "string alasan bila Ditahan, kosongkan bila Lolos",',
    '  "conflictingTitles": ["opsional: daftar judul dokumen aktif yang bertentangan"]',
    '}',
    '',
    '=== BANK PENGETAHUAN AKTIF ===',
    kbContext,
  ].join('\n');
}

interface ParsedModelOutput {
  reply: string;
  intent: string;
  confidence: number;
  citations: string[];
  needsAdmin: boolean;
  escalated?: boolean;
  escalationReason?: string;
  guardStatus: string;
  rejectionReason?: string;
  conflictingTitles?: string[];
}

function parseJsonModelResponse(rawText: string, providerLabel: string): ParsedModelOutput {
  let cleaned = rawText.trim();
  const fenceMatch = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(cleaned);
  if (fenceMatch?.[1]) {
    cleaned = fenceMatch[1].trim();
  }
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }
  try {
    const obj = JSON.parse(cleaned) as ParsedModelOutput;
    if (!obj || typeof obj !== 'object' || typeof obj.reply !== 'string') {
      throw new Error('Struktur JSON tidak memiliki field reply.');
    }
    return obj;
  } catch {
    throw new Error(
      `Format respons JSON dari provider ${providerLabel} tidak valid.`
    );
  }
}

async function callGoogleGeminiNative(params: {
  apiKey: string;
  model: string;
  combinedSystemMessage: string;
  userPrompt: string;
}): Promise<string> {
  const ai = new GoogleGenAI({
    apiKey: params.apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const response = await ai.models.generateContent({
    model: params.model,
    contents: params.userPrompt,
    config: {
      systemInstruction: params.combinedSystemMessage,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          intent: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
          citations: { type: Type.ARRAY, items: { type: Type.STRING } },
          needsAdmin: { type: Type.BOOLEAN },
          escalated: { type: Type.BOOLEAN },
          escalationReason: { type: Type.STRING },
          guardStatus: { type: Type.STRING },
          rejectionReason: { type: Type.STRING },
          conflictingTitles: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'reply',
          'intent',
          'confidence',
          'citations',
          'needsAdmin',
          'escalated',
          'guardStatus',
        ],
      },
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error('Model Google Gemini tidak mengembalikan teks respons.');
  }
  return rawText;
}

async function callOpenAiCompatibleProvider(params: {
  baseUrl: string;
  apiKey: string;
  model: string;
  providerLabel: string;
  combinedSystemMessage: string;
  userPrompt: string;
}): Promise<string> {
  if (!isSafeOutboundHttpsUrl(params.baseUrl)) {
    throw new AilsaConfigError(
      'Base URL provider LLM tidak valid atau mengarah ke jaringan lokal/privat.',
      400
    );
  }

  const normalizedBase = params.baseUrl.replace(/\/+$/, '');
  const endpoint = normalizedBase.endsWith('/chat/completions')
    ? normalizedBase
    : `${normalizedBase}/chat/completions`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.apiKey}`,
    },
    body: JSON.stringify({
      model: params.model,
      temperature: 0.2,
      messages: [
        { role: 'system', content: params.combinedSystemMessage },
        { role: 'user', content: params.userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(25000),
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    const upstreamMsg =
      payload?.error?.message ||
      payload?.message ||
      `HTTP ${res.status}`;
    throw new Error(
      `Provider ${params.providerLabel} menolak permintaan (${upstreamMsg}). Periksa kunci API, Base URL, atau nama model di Pengaturan.`
    );
  }

  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error(
      `Provider ${params.providerLabel} tidak mengembalikan isi pesan.`
    );
  }
  return content;
}

async function callAnthropicClaude(params: {
  baseUrl: string;
  apiKey: string;
  model: string;
  combinedSystemMessage: string;
  userPrompt: string;
}): Promise<string> {
  if (!isSafeOutboundHttpsUrl(params.baseUrl)) {
    throw new AilsaConfigError(
      'Base URL Anthropic Claude tidak valid atau mengarah ke jaringan lokal/privat.',
      400
    );
  }

  const normalizedBase = params.baseUrl.replace(/\/+$/, '');
  const endpoint = normalizedBase.endsWith('/messages')
    ? normalizedBase
    : `${normalizedBase}/messages`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': params.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: params.model,
      max_tokens: 1024,
      temperature: 0.2,
      system: params.combinedSystemMessage,
      messages: [{ role: 'user', content: params.userPrompt }],
    }),
    signal: AbortSignal.timeout(25000),
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    const upstreamMsg =
      payload?.error?.message ||
      payload?.message ||
      `HTTP ${res.status}`;
    throw new Error(
      `Anthropic Claude menolak permintaan (${upstreamMsg}). Periksa kunci API atau nama model di Pengaturan.`
    );
  }

  const textBlocks = Array.isArray(payload?.content)
    ? payload.content
        .filter((b: { type?: string; text?: string }) => b?.type === 'text' && typeof b.text === 'string')
        .map((b: { text: string }) => b.text)
        .join('\n')
    : '';

  if (!textBlocks.trim()) {
    throw new Error('Anthropic Claude tidak mengembalikan teks respons.');
  }
  return textBlocks;
}

export async function runAilsaServerBrain(params: {
  query: string;
  knowledgeBase: KnowledgeEntry[];
  branchName?: string;
  workspaceId?: string;
  activeProvider?: string;
  fallbackBaseUrl?: string;
  fallbackModel?: string;
}): Promise<AilsaServerResult> {
  const query = params.query.trim();
  const branchLabel = (params.branchName || '').trim() || 'Balita Center';
  const cleanWorkspaceId = sanitizeWorkspaceId(params.workspaceId);

  if (!query) {
    throw new AilsaConfigError('Pertanyaan tidak boleh kosong.', 400);
  }

  const fallbackProvider: LlmProviderName = isValidLlmProvider(
    params.activeProvider
  )
    ? params.activeProvider
    : 'Gemini';

  const resolvedConfig = getSchoolLlmConfigServer(cleanWorkspaceId, {
    provider: fallbackProvider,
    baseUrl: params.fallbackBaseUrl,
    model: params.fallbackModel,
  });

  const preset = LLM_PROVIDER_PRESETS[resolvedConfig.provider];
  const configuredModel =
    resolvedConfig.model || preset.defaultModel || 'tidak-disetel';

  if (PRIVATE_DATA_REGEX.test(query)) {
    return {
      reply: `Mohon maaf, demi perlindungan data pribadi anak dan keluarga (NIK, Kartu Keluarga, rekam kesehatan, dan laporan harian), Ailsa tidak dapat membagikan informasi anak tertentu melalui WhatsApp. Silakan gunakan akun terverifikasi di portal Balita Connect atau hubungi Admin ${branchLabel} secara langsung.`,
      process: {
        modelUsed: `${configuredModel} (Pra-Pengawal Privasi)`,
        intent: 'akses_data_pribadi',
        confidence: 0.99,
        guardStatus: 'Ditahan',
        citations: [],
        needsAdmin: true,
        escalated: true,
        escalationReason: `Dieskalasi ke Admin ${branchLabel} karena permintaan menyangkut data pribadi anak/keluarga.`,
        rejectionReason:
          'Permintaan menyangkut data pribadi anak atau dokumen identitas keluarga (PII). Pengawal privasi menolak otomatis tanpa mengirim data ke LLM dan mengarahkan ke Balita Connect atau admin cabang.',
        providerUsed: preset.label,
        keySource: 'pra_pengawal',
      },
    };
  }

  if (FEE_EXCEPTION_REGEX.test(query)) {
    return {
      reply: `Terima kasih atas pertanyaannya. Untuk permohonan keringanan biaya, diskon khusus, atau pengecualian ketentuan sekolah, keputusan sepenuhnya berada di pihak pengelola ${branchLabel}. Percakapan ini telah saya eskalasikan agar Admin ${branchLabel} segera menghubungi Ayah/Bunda.`,
      process: {
        modelUsed: `${configuredModel} (Pra-Pengawal Kebijakan)`,
        intent: 'pengecualian_aturan',
        confidence: 0.97,
        guardStatus: 'Ditahan',
        citations: [],
        needsAdmin: true,
        escalated: true,
        escalationReason: `Dieskalasi ke Admin Keuangan/Pengelola ${branchLabel} untuk permohonan pengecualian aturan atau biaya.`,
        rejectionReason:
          'Permintaan keringanan biaya, diskon khusus, atau pengecualian aturan berada di luar wewenang Ailsa dan wajib dieskalasi ke admin cabang.',
        providerUsed: preset.label,
        keySource: 'pra_pengawal',
      },
    };
  }

  const activeEntries = params.knowledgeBase.filter((k) => k.status === 'aktif');
  const activeTitles = new Set(activeEntries.map((k) => k.title));

  if (activeEntries.length === 0) {
    return {
      reply: `Mohon maaf, saat ini belum ada dokumen Bank Pengetahuan berstatus aktif di ${branchLabel}. Agar Ayah/Bunda mendapatkan informasi yang akurat, pertanyaan ini saya teruskan langsung ke Admin ${branchLabel}.`,
      process: {
        modelUsed: `${configuredModel} (Pengawal KB Kosong)`,
        intent: 'bank_pengetahuan_kosong',
        confidence: 0.95,
        guardStatus: 'Ditahan',
        citations: [],
        needsAdmin: true,
        escalated: true,
        escalationReason: `Belum ada dokumen Bank Pengetahuan aktif di ${branchLabel}; eskalasi otomatis ke admin.`,
        rejectionReason:
          'Bank Pengetahuan tidak memiliki entri berstatus Aktif. Ailsa dilarang menjawab tanpa rujukan dokumen resmi yang telah disetujui admin.',
        providerUsed: preset.label,
        keySource: 'pra_pengawal',
      },
    };
  }

  const conflict = detectActiveKnowledgeConflicts(query, activeEntries);
  if (conflict) {
    const conflictingTitles = [conflict.entryA.title, conflict.entryB.title];
    return {
      reply: `Mohon maaf, saya menemukan dua dokumen resmi yang saling bertentangan di Bank Pengetahuan aktif ${branchLabel} terkait pertanyaan Ayah/Bunda ("${conflict.entryA.title}" dan "${conflict.entryB.title}"). Sesuai ketentuan, saya tidak memilih salah satu sebagai pemenang dan langsung mengeskalasikan percakapan ini ke Admin ${branchLabel} untuk memberikan kepastian resmi.`,
      process: {
        modelUsed: `${configuredModel} (Pengawal Konflik KB)`,
        intent: 'konflik_pengetahuan',
        confidence: 0.98,
        guardStatus: 'Ditahan',
        citations: conflictingTitles,
        needsAdmin: true,
        escalated: true,
        conflictingTitles,
        escalationReason: `Dua dokumen aktif bertentangan (${conflict.detail}). Eskalasi wajib ke Admin ${branchLabel}.`,
        rejectionReason: `Ditemukan konflik antara dua dokumen aktif ("${conflict.entryA.title}" dan "${conflict.entryB.title}"): ${conflict.detail}. Ailsa wajib mengeskalasi ke Admin ${branchLabel} dan tidak boleh memilih pemenang.`,
        providerUsed: preset.label,
        keySource: 'pra_pengawal',
      },
    };
  }

  let apiKey = resolvedConfig.apiKey;
  let keySource: 'kunci_sekolah' | 'env_server' = 'kunci_sekolah';

  if (!apiKey) {
    const envGemini = process.env.GEMINI_API_KEY;
    if (
      resolvedConfig.provider === 'Gemini' &&
      envGemini &&
      envGemini !== 'MY_GEMINI_API_KEY'
    ) {
      apiKey = envGemini;
      keySource = 'env_server';
    } else {
      throw new AilsaConfigError(
        `Kunci API untuk provider ${preset.label} belum disimpan sekolah. Buka Pengaturan > Kartu Kunci LLM untuk memasukkan kunci API ${preset.label}.`,
        400
      );
    }
  }

  const combinedSystemMessage = buildCombinedSystemMessage(
    branchLabel,
    activeEntries
  );
  const userPrompt = `Pertanyaan calon orang tua di WhatsApp untuk ${branchLabel}:\n"${query}"`;

  let rawModelText: string;

  if (
    resolvedConfig.provider === 'Gemini' &&
    (!resolvedConfig.baseUrl ||
      resolvedConfig.baseUrl.startsWith(
        'https://generativelanguage.googleapis.com'
      ))
  ) {
    rawModelText = await callGoogleGeminiNative({
      apiKey,
      model: configuredModel,
      combinedSystemMessage,
      userPrompt,
    });
  } else if (resolvedConfig.provider === 'Claude') {
    rawModelText = await callAnthropicClaude({
      baseUrl: resolvedConfig.baseUrl,
      apiKey,
      model: configuredModel,
      combinedSystemMessage,
      userPrompt,
    });
  } else {
    rawModelText = await callOpenAiCompatibleProvider({
      baseUrl: resolvedConfig.baseUrl,
      apiKey,
      model: configuredModel,
      providerLabel: preset.label,
      combinedSystemMessage,
      userPrompt,
    });
  }

  const parsed = parseJsonModelResponse(rawModelText, preset.label);

  const cleanReply = parsed.reply
    .replace(
      /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
      ''
    )
    .replace(/\s{2,}/g, ' ')
    .trim();

  const verifiedCitations = (
    Array.isArray(parsed.citations) ? parsed.citations : []
  ).filter((title) => activeTitles.has(title));

  const verifiedConflicts = (
    Array.isArray(parsed.conflictingTitles) ? parsed.conflictingTitles : []
  ).filter((title) => activeTitles.has(title));

  const clampedConfidence = Math.max(
    0,
    Math.min(1, typeof parsed.confidence === 'number' ? parsed.confidence : 0.5)
  );

  if (
    parsed.intent === 'konflik_pengetahuan' ||
    verifiedConflicts.length >= 2
  ) {
    const conflictList =
      verifiedConflicts.length >= 2 ? verifiedConflicts : verifiedCitations;
    return {
      reply: `Mohon maaf, saya menemukan perbedaan informasi pada dokumen resmi di Bank Pengetahuan aktif ${branchLabel}. Sesuai aturan, saya tidak memilih salah satu sebagai pemenang dan langsung mengeskalasikan pertanyaan ini ke Admin ${branchLabel} agar Ayah/Bunda mendapat kepastian resmi.`,
      process: {
        modelUsed: configuredModel,
        intent: 'konflik_pengetahuan',
        confidence: clampedConfidence,
        guardStatus: 'Ditahan',
        citations: conflictList,
        needsAdmin: true,
        escalated: true,
        conflictingTitles: conflictList,
        escalationReason:
          parsed.escalationReason ||
          `Terdeteksi pertentangan antar dokumen aktif; dieskalasi ke Admin ${branchLabel}.`,
        rejectionReason:
          parsed.rejectionReason ||
          `Dua dokumen Bank Pengetahuan aktif saling bertentangan. Ailsa wajib eskalasi ke Admin ${branchLabel} dan tidak memilih pemenang.`,
        providerUsed: preset.label,
        keySource,
      },
    };
  }

  if (
    parsed.guardStatus === 'Lolos' &&
    (verifiedCitations.length === 0 || clampedConfidence < 0.55)
  ) {
    return {
      reply: `Mohon maaf, informasi spesifik mengenai pertanyaan tersebut belum tersedia di Bank Pengetahuan resmi ${branchLabel} yang aktif. Pertanyaan Ayah/Bunda saya teruskan ke Admin ${branchLabel} agar mendapat jawaban yang akurat.`,
      process: {
        modelUsed: configuredModel,
        intent: parsed.intent || 'di_luar_pengetahuan',
        confidence: Math.min(clampedConfidence, 0.35),
        guardStatus: 'Ditahan',
        citations: [],
        needsAdmin: true,
        escalated: true,
        escalationReason: `Dieskalasi otomatis ke Admin ${branchLabel} oleh Pasca-Pengawal.`,
        rejectionReason:
          verifiedCitations.length === 0
            ? 'Pasca-pengawal menahan jawaban karena tidak ditemukan sitasi yang cocok persis dengan entri Bank Pengetahuan berstatus Aktif.'
            : `Pasca-pengawal menahan jawaban karena tingkat keyakinan (${Math.round(clampedConfidence * 100)}%) berada di bawah ambang aman 55%.`,
        providerUsed: preset.label,
        keySource,
      },
    };
  }

  const finalGuardStatus: 'Lolos' | 'Ditahan' =
    parsed.guardStatus === 'Lolos' &&
    verifiedCitations.length > 0 &&
    !parsed.escalated
      ? 'Lolos'
      : 'Ditahan';

  const isEscalated =
    finalGuardStatus === 'Ditahan' || Boolean(parsed.escalated);
  const needsAdmin =
    finalGuardStatus === 'Ditahan' || Boolean(parsed.needsAdmin) || isEscalated;

  return {
    reply:
      cleanReply ||
      `Mohon maaf, pertanyaan Ayah/Bunda saya teruskan ke Admin ${branchLabel} untuk jawaban yang akurat.`,
    process: {
      modelUsed: configuredModel,
      intent: parsed.intent || 'informasi_umum',
      confidence: clampedConfidence,
      guardStatus: finalGuardStatus,
      citations: finalGuardStatus === 'Lolos' ? verifiedCitations : [],
      needsAdmin,
      escalated: isEscalated,
      escalationReason: isEscalated
        ? parsed.escalationReason ||
          `Dieskalasi ke Admin ${branchLabel} untuk tindak lanjut manusia.`
        : undefined,
      rejectionReason:
        finalGuardStatus === 'Ditahan'
          ? parsed.rejectionReason ||
            `Pertanyaan tidak tercakup dalam Bank Pengetahuan aktif ${branchLabel} sehingga ditahan dan dieskalasi ke admin.`
          : undefined,
      providerUsed: preset.label,
      keySource,
    },
  };
}

export function isSafeOutboundWebhookUrl(rawUrl: string): boolean {
  return isSafeOutboundHttpsUrl(rawUrl);
}
