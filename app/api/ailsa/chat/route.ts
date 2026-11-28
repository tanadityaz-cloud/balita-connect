import { NextRequest, NextResponse } from 'next/server';
import { AilsaConfigError, runAilsaServerBrain } from '@/lib/ailsa-server';
import type { KnowledgeEntry } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const query = typeof body?.query === 'string' ? body.query.trim() : '';
    const activeProvider =
      typeof body?.activeProvider === 'string' ? body.activeProvider : 'Gemini';
    const branchName =
      typeof body?.branchName === 'string' ? body.branchName.trim().slice(0, 120) : '';
    const workspaceId =
      typeof body?.workspaceId === 'string' ? body.workspaceId.trim() : undefined;
    const fallbackBaseUrl =
      typeof body?.baseUrl === 'string' ? body.baseUrl.trim() : undefined;
    const fallbackModel =
      typeof body?.model === 'string' ? body.model.trim() : undefined;

    if (!query || query.length > 1000) {
      return NextResponse.json(
        { error: 'Pertanyaan harus berupa teks 1 sampai 1000 karakter.' },
        { status: 400 }
      );
    }

    const knowledgeBase: KnowledgeEntry[] = Array.isArray(body?.knowledgeBase)
      ? body.knowledgeBase.slice(0, 80)
      : [];

    const result = await runAilsaServerBrain({
      query,
      knowledgeBase,
      branchName,
      workspaceId,
      activeProvider,
      fallbackBaseUrl,
      fallbackModel,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof AilsaConfigError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }
    const msg =
      error instanceof Error
        ? error.message
        : 'Gagal menghubungi provider LLM yang dikonfigurasi untuk Ailsa.';
    const status = msg.includes('Kunci API') || msg.includes('GEMINI_API_KEY') ? 503 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
