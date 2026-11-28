import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  AilsaConfigError,
  isSafeOutboundWebhookUrl,
  runAilsaServerBrain,
} from '@/lib/ailsa-server';
import type { KnowledgeEntry } from '@/lib/types';

function verifyBearerSecret(
  authHeader: string | null,
  expectedSecret: string
): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const provided = authHeader.slice('Bearer '.length).trim();
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expectedSecret, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function GET() {
  const openwaUrl = process.env.OPENWA_API_URL || '';
  const openwaConfigured =
    Boolean(openwaUrl) &&
    !openwaUrl.includes('openwa.sekolah-anda.id') &&
    isSafeOutboundWebhookUrl(openwaUrl);

  const secret = process.env.OPENWA_WEBHOOK_SECRET || '';
  const webhookSecretConfigured =
    Boolean(secret) && secret !== 'CHANGE_ME_OPENWA_WEBHOOK_SECRET';

  return NextResponse.json({
    endpoint: '/api/ailsa/webhook',
    protocol: 'OpenWA / WhatsApp JSON Webhook',
    openwaConfigured,
    webhookSecretConfigured,
  });
}

export async function POST(req: NextRequest) {
  try {
    const expectedSecret = process.env.OPENWA_WEBHOOK_SECRET || '';
    const isSecretActive =
      Boolean(expectedSecret) &&
      expectedSecret !== 'CHANGE_ME_OPENWA_WEBHOOK_SECRET';

    if (isSecretActive) {
      const authHeader = req.headers.get('authorization');
      if (!verifyBearerSecret(authHeader, expectedSecret)) {
        return NextResponse.json(
          { error: 'Token webhook OpenWA tidak valid.' },
          { status: 401 }
        );
      }
    }

    const payload = await req.json();
    const from =
      typeof payload?.from === 'string'
        ? payload.from.trim().slice(0, 64)
        : '6281200000000@c.us';
    const messageBody =
      typeof payload?.body === 'string' ? payload.body.trim() : '';
    const pushName =
      typeof payload?.pushName === 'string'
        ? payload.pushName.trim().slice(0, 80)
        : 'Calon Wali Murid';
    const branchName =
      typeof payload?.branchName === 'string'
        ? payload.branchName.trim().slice(0, 120)
        : '';
    const workspaceId =
      typeof payload?.workspaceId === 'string'
        ? payload.workspaceId.trim()
        : undefined;
    const activeProvider =
      typeof payload?.activeProvider === 'string'
        ? payload.activeProvider
        : 'Gemini';

    if (!messageBody || messageBody.length > 1000) {
      return NextResponse.json(
        { error: 'Field body pesan WhatsApp wajib diisi (maks 1000 karakter).' },
        { status: 400 }
      );
    }

    const knowledgeBase: KnowledgeEntry[] = Array.isArray(payload?.knowledgeBase)
      ? payload.knowledgeBase.slice(0, 80)
      : [];

    const result = await runAilsaServerBrain({
      query: messageBody,
      knowledgeBase,
      branchName,
      workspaceId,
      activeProvider,
    });

    let forwardedToOpenwa = false;
    const openwaUrl = process.env.OPENWA_API_URL || '';
    if (
      openwaUrl &&
      !openwaUrl.includes('openwa.sekolah-anda.id') &&
      isSafeOutboundWebhookUrl(openwaUrl)
    ) {
      try {
        const outbound = await fetch(`${openwaUrl.replace(/\/+$/, '')}/sendText`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: from,
            content: result.reply,
          }),
          signal: AbortSignal.timeout(8000),
        });
        forwardedToOpenwa = outbound.ok;
      } catch {
        forwardedToOpenwa = false;
      }
    }

    return NextResponse.json({
      ok: true,
      from,
      pushName,
      branchName: branchName || 'Balita Center',
      reply: result.reply,
      process: result.process,
      forwardedToOpenwa,
      receivedAt: new Date().toISOString(),
    });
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
        : 'Gagal memproses webhook OpenWA Ailsa.';
    const status = msg.includes('Kunci API') || msg.includes('GEMINI_API_KEY') ? 503 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
