import { NextRequest, NextResponse } from 'next/server';
import {
  getSchoolLlmConfigPublic,
  sanitizeWorkspaceId,
  saveSchoolLlmConfig,
} from '@/lib/llm-config-store';
import { isValidLlmProvider } from '@/lib/llm-presets';

export async function GET(req: NextRequest) {
  const workspaceId = sanitizeWorkspaceId(
    req.nextUrl.searchParams.get('workspaceId')
  );
  if (!workspaceId) {
    return NextResponse.json(
      { error: 'Parameter workspaceId tidak valid.' },
      { status: 400 }
    );
  }

  const config = getSchoolLlmConfigPublic(workspaceId);
  return NextResponse.json({
    config,
    serverGeminiEnvAvailable:
      Boolean(process.env.GEMINI_API_KEY) &&
      process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const workspaceId = sanitizeWorkspaceId(body?.workspaceId);
    if (!workspaceId) {
      return NextResponse.json(
        { error: 'workspaceId sekolah wajib diisi dengan format valid.' },
        { status: 400 }
      );
    }

    if (!isValidLlmProvider(body?.provider)) {
      return NextResponse.json(
        {
          error:
            'Provider LLM tidak dikenali. Pilih DeepSeek, Google Gemini, Anthropic Claude, OpenAI, atau Kustom.',
        },
        { status: 400 }
      );
    }

    const baseUrl = typeof body?.baseUrl === 'string' ? body.baseUrl : '';
    const model = typeof body?.model === 'string' ? body.model : '';
    const apiKey = typeof body?.apiKey === 'string' ? body.apiKey : undefined;
    const clearKey = Boolean(body?.clearKey);

    const saved = saveSchoolLlmConfig({
      workspaceId,
      provider: body.provider,
      baseUrl,
      model,
      apiKey,
      clearKey,
    });

    return NextResponse.json({
      ok: true,
      config: saved,
      serverGeminiEnvAvailable:
        Boolean(process.env.GEMINI_API_KEY) &&
        process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
    });
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'Gagal menyimpan konfigurasi kunci LLM sekolah.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
