import { GoogleGenAI, Type } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_TEMPLATES = [
  'Surat Keterangan Aktif',
  'Undangan Konsultasi Rapor',
  'Pemberitahuan Kegiatan Cabang',
  'Konfirmasi Protokol Alergi',
] as const;

const ALLOWED_TONES = [
  'formal_dinas',
  'formal_hangat',
  'ringkas_tegas',
] as const;

type LetterTone = (typeof ALLOWED_TONES)[number];

const TONE_GUIDANCE: Record<LetterTone, string> = {
  formal_dinas:
    'Formal standar tata naskah dinas pendidikan Indonesia (baku, lugas, berwibawa, terstruktur).',
  formal_hangat:
    'Formal namun hangat dan empatik khas sekolah Montessori untuk komunikasi dengan orang tua/wali murid.',
  ringkas_tegas:
    'Formal, ringkas, padat, dan langsung pada pokok informasi serta tindak lanjut yang dibutuhkan.',
};

function cleanStr(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || !apiKey.trim()) {
      return NextResponse.json(
        {
          error:
            'Kunci API Gemini di server (GEMINI_API_KEY) belum tersedia. Periksa pengaturan Secrets terlebih dahulu.',
        },
        { status: 503 }
      );
    }

    const body = await req.json();
    const templateType = cleanStr(body?.templateType, 80);
    if (
      !ALLOWED_TEMPLATES.includes(
        templateType as (typeof ALLOWED_TEMPLATES)[number]
      )
    ) {
      return NextResponse.json(
        { error: 'Jenis templat surat tidak dikenal.' },
        { status: 400 }
      );
    }

    const rawTone = cleanStr(body?.tone, 40) as LetterTone;
    const tone: LetterTone = ALLOWED_TONES.includes(rawTone)
      ? rawTone
      : 'formal_hangat';

    const customNotes = cleanStr(body?.customNotes, 800);
    const branch = {
      name: cleanStr(body?.branch?.name, 160) || 'Balita Center',
      shortName: cleanStr(body?.branch?.shortName, 80) || 'Balita Center',
      city: cleanStr(body?.branch?.city, 80) || 'Indonesia',
      address: cleanStr(body?.branch?.address, 240) || '-',
      phone: cleanStr(body?.branch?.phone, 60) || '-',
      principalName:
        cleanStr(body?.branch?.principalName, 120) || 'Kepala Sekolah',
      activeYear: cleanStr(body?.branch?.activeYear, 40) || '2026/2027',
    };

    const child =
      body?.child && typeof body.child === 'object'
        ? {
            fullName: cleanStr(body.child.fullName, 120),
            nickname: cleanStr(body.child.nickname, 60),
            program: cleanStr(body.child.program, 40),
            birthDate: cleanStr(body.child.birthDate, 32),
            enrolledDate: cleanStr(body.child.enrolledDate, 32),
            guardianName: cleanStr(body.child.guardianName, 120),
            guardianRelation: cleanStr(body.child.guardianRelation, 40),
            allergies: Array.isArray(body.child.allergies)
              ? body.child.allergies
                  .filter((a: unknown): a is string => typeof a === 'string')
                  .map((a: string) => a.trim().slice(0, 80))
                  .filter(Boolean)
                  .slice(0, 10)
              : [],
          }
        : null;

    const currentRecipient = cleanStr(body?.currentRecipient, 160);
    const currentSubject = cleanStr(body?.currentSubject, 180);

    const systemInstruction = [
      'Anda adalah sekretaris kepala sekolah senior di jaringan sekolah Montessori dan childcare Balita Center Indonesia.',
      'Tugas Anda adalah menyusun draf surat resmi sekolah dalam Bahasa Indonesia yang sangat profesional, rapi, baku sesuai EYD V dan kaidah Tata Naskah Dinas Pendidikan Indonesia.',
      `Gaya bahasa yang diminta: ${TONE_GUIDANCE[tone]}`,
      'ATURAN FORMAT KETAT:',
      '1. JANGAN menulis kop surat, nomor surat, kota/tanggal, "Kepada Yth.", atau blok tanda tangan di dalam field "body", karena bagian tersebut sudah otomatis dicetak oleh tata letak surat resmi.',
      '2. Field "body" HARUS dimulai langsung dengan salam pembuka ("Dengan hormat,") diikuti baris kosong, lalu paragraf pembuka, isi utama/rincian terstruktur, dan paragraf penutup yang sopan.',
      '3. Bila ada rincian data siswa, jadwal kegiatan, atau protokol alergi, susun dalam format blok sejajar menggunakan titik dua (contoh: "Nama Lengkap : ...", "Program/Kelas : ...") atau daftar bernomor (1., 2., 3.) agar rapi saat dicetak.',
      '4. DILARANG menggunakan format Markdown (tidak boleh ada **, *, #, atau backtick). Gunakan teks polos dengan pemisahan paragraf menggunakan baris kosong.',
      '5. DILARANG menggunakan tanda em-dash (—). Gunakan koma, titik, titik dua, atau tanda kurung.',
      '6. Gunakan HANYA data nyata yang diberikan. Jangan mengarang tanggal, jam, lokasi, atau nomor telepon yang tidak diberikan. Jika informasi penting seperti jadwal/lokasi belum dicantumkan pengguna, tulis placeholder yang jelas seperti [Hari, Tanggal] atau [Pukul ... WIB] agar staf mudah melengkapi.',
      '7. Panjang isi surat idealnya 3 sampai 5 paragraf/bagian yang proporsional untuk 1 halaman kertas A4.',
    ].join('\n');

    const promptLines = [
      `Jenis Surat: ${templateType}`,
      `Nama Lembaga / Cabang: ${branch.name} (${branch.shortName})`,
      `Kota & Alamat: ${branch.city} | ${branch.address}`,
      `Telepon Cabang: ${branch.phone}`,
      `Tahun Ajaran Aktif: ${branch.activeYear}`,
      `Penandatangan (Kepala Sekolah): ${branch.principalName}`,
    ];

    if (child && child.fullName) {
      promptLines.push(
        `Data Siswa Terkait:`,
        `- Nama Lengkap: ${child.fullName}${child.nickname ? ` (Panggilan: ${child.nickname})` : ''}`,
        `- Program / Kelas: ${child.program || '-'}`,
        `- Tanggal Lahir: ${child.birthDate || '-'}`,
        `- Tanggal Terdaftar: ${child.enrolledDate || '-'}`,
        `- Wali Murid: ${child.guardianName || '-'}${child.guardianRelation ? ` (${child.guardianRelation})` : ''}`,
        `- Catatan Alergi: ${child.allergies.length > 0 ? child.allergies.join(', ') : 'Tidak ada alergi tercatat'}`
      );
    } else {
      promptLines.push(
        'Data Siswa Terkait: Umum (ditujukan kepada seluruh orang tua/wali murid cabang terkait).'
      );
    }

    if (currentRecipient) {
      promptLines.push(`Referensi Penerima Saat Ini: ${currentRecipient}`);
    }
    if (currentSubject) {
      promptLines.push(`Referensi Perihal Saat Ini: ${currentSubject}`);
    }
    if (customNotes) {
      promptLines.push(`Poin / Instruksi Khusus dari Staf Sekolah:\n${customNotes}`);
    } else {
      promptLines.push(
        'Poin / Instruksi Khusus: Tidak ada instruksi tambahan; susun draf lengkap dan siap pakai sesuai jenis surat.'
      );
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const requestConfig = {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          subject: {
            type: Type.STRING,
            description:
              'Perihal surat yang formal, ringkas, dan jelas (tanpa awalan kata "Perihal:").',
          },
          recipientName: {
            type: Type.STRING,
            description:
              'Nama tujuan penerima surat (tanpa awalan "Kepada Yth.", contoh: "Bapak/Ibu Orang Tua/Wali Murid Ananda ...").',
          },
          attachment: {
            type: Type.STRING,
            description:
              'Keterangan lampiran singkat, contoh "-" atau "1 (satu) berkas".',
          },
          body: {
            type: Type.STRING,
            description:
              'Isi lengkap surat resmi dimulai dari "Dengan hormat," sampai paragraf penutup, menggunakan teks polos rapi tanpa Markdown dan tanpa kop/tanda tangan.',
          },
        },
        required: ['subject', 'recipientName', 'attachment', 'body'],
      },
    };

    const candidateModels = [
      'gemini-4-hydrogen',
      'gemini-4-hydrogen',
      'gemini-3.1-flash-lite',
    ];
    let modelName = candidateModels[0];
    let rawText = '';
    let lastError: unknown = null;

    for (let attempt = 0; attempt < candidateModels.length; attempt += 1) {
      modelName = candidateModels[attempt];
      try {
        if (attempt > 0) {
          await new Promise((resolve) => setTimeout(resolve, 650 * attempt));
        }
        const response = await ai.models.generateContent({
          model: modelName,
          contents: promptLines.join('\n'),
          config: requestConfig,
        });
        rawText = (response.text ?? '').trim();
        if (rawText) {
          lastError = null;
          break;
        }
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        const isTransient =
          msg.includes('503') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('429') ||
          msg.includes('high demand');
        if (!isTransient) {
          throw err;
        }
      }
    }

    if (lastError) {
      throw lastError;
    }

    if (!rawText) {
      return NextResponse.json(
        { error: 'AI tidak mengembalikan isi surat. Silakan coba kembali.' },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawText) as {
      subject?: string;
      recipientName?: string;
      attachment?: string;
      body?: string;
    };

    const generatedSubject = cleanStr(parsed.subject, 200);
    const generatedRecipient = cleanStr(parsed.recipientName, 180);
    const generatedAttachment = cleanStr(parsed.attachment, 80) || '-';
    const generatedBody = cleanStr(parsed.body, 5000).replace(/—/g, ', ');

    if (!generatedBody) {
      return NextResponse.json(
        { error: 'Format respons AI tidak lengkap. Silakan ulangi penyusunan surat.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      modelUsed: modelName,
      letter: {
        subject: generatedSubject || currentSubject || templateType,
        recipientName:
          generatedRecipient ||
          currentRecipient ||
          `Bapak/Ibu Orang Tua/Wali Murid ${branch.shortName}`,
        attachment: generatedAttachment,
        body: generatedBody,
      },
    });
  } catch (error) {
    const rawMsg =
      error instanceof Error
        ? error.message
        : 'Terjadi gangguan saat menyusun surat resmi dengan AI.';
    if (
      rawMsg.includes('503') ||
      rawMsg.includes('UNAVAILABLE') ||
      rawMsg.includes('high demand')
    ) {
      return NextResponse.json(
        {
          error:
            'Layanan AI sedang sibuk sementara. Silakan tunggu beberapa detik lalu klik Generate Isi Surat kembali.',
        },
        { status: 503 }
      );
    }
    if (rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')) {
      return NextResponse.json(
        {
          error:
            'Batas pemakaian API AI sedang penuh sementara. Silakan coba lagi sebentar lagi.',
        },
        { status: 429 }
      );
    }
    return NextResponse.json({ error: rawMsg }, { status: 500 });
  }
}
