import { NextRequest, NextResponse } from 'next/server';
import { runAilsaServerBrain } from '@/lib/ailsa-server';
import { INITIAL_KNOWLEDGE_BASE } from '@/lib/seed-data';
import type { KnowledgeEntry } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const query = typeof body?.query === 'string' ? body.query.trim() : '';
    const activeProvider =
      typeof body?.activeProvider === 'string' ? body.activeProvider : 'Gemini';

    if (!query || query.length > 1000) {
      return NextResponse.json(
        { error: 'Pertanyaan harus berupa teks 1 sampai 1000 karakter.' },
        { status: 400 }
      );
    }

    const knowledgeBase: KnowledgeEntry[] = Array.isArray(body?.knowledgeBase)
      ? body.knowledgeBase.slice(0, 50)
      : INITIAL_KNOWLEDGE_BASE;

    const result = await runAilsaServerBrain({
      query,
      knowledgeBase,
      activeProvider,
    });

    return NextResponse.json(result);
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'Gagal menghubungi layanan Gemini untuk Ailsa.';
    const status = msg.includes('GEMINI_API_KEY') ? 503 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
