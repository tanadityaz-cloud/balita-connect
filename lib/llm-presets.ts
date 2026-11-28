import type { LlmProviderName } from '@/lib/firestore-store';

export type LlmProtocol = 'gemini' | 'openai-compatible' | 'anthropic';

export interface LlmProviderPreset {
  id: LlmProviderName;
  label: string;
  shortLabel: string;
  protocol: LlmProtocol;
  defaultBaseUrl: string;
  defaultModel: string;
  apiKeyPlaceholder: string;
  compatibilityNote: string;
  usageNote: string;
}

export const LLM_PROVIDER_ORDER: LlmProviderName[] = [
  'DeepSeek',
  'Gemini',
  'Claude',
  'OpenAI',
  'Kustom',
];

export const LLM_PROVIDER_PRESETS: Record<LlmProviderName, LlmProviderPreset> = {
  DeepSeek: {
    id: 'DeepSeek',
    label: 'DeepSeek',
    shortLabel: 'DeepSeek',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    apiKeyPlaceholder: 'sk-...',
    compatibilityNote: 'Endpoint OpenAI-compatible (/chat/completions) dengan satu pesan system gabungan.',
    usageNote: 'Efisien untuk operasional harian WhatsApp sekolah dengan biaya token rendah.',
  },
  Gemini: {
    id: 'Gemini',
    label: 'Google Gemini',
    shortLabel: 'Google Gemini',
    protocol: 'gemini',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    defaultModel: 'gemini-4-hydrogen',
    apiKeyPlaceholder: 'AIza...',
    compatibilityNote:
      'Kompatibilitas Gemini: prompt sistem dan Bank Pengetahuan aktif digabung menjadi SATU pesan system tunggal.',
    usageNote:
      'Direkomendasikan untuk Bahasa Indonesia natural, keluaran JSON terstruktur, dan latensi rendah.',
  },
  Claude: {
    id: 'Claude',
    label: 'Anthropic Claude',
    shortLabel: 'Anthropic Claude',
    protocol: 'anthropic',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-sonnet-4-20250514',
    apiKeyPlaceholder: 'sk-ant-...',
    compatibilityNote: 'Menggunakan Anthropic Messages API (/messages) dengan parameter system tunggal.',
    usageNote: 'Kuat untuk penalaran aturan sekolah, kehati-hatian sitasi, dan narasi Bahasa Indonesia.',
  },
  OpenAI: {
    id: 'OpenAI',
    label: 'OpenAI',
    shortLabel: 'OpenAI',
    protocol: 'openai-compatible',
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    apiKeyPlaceholder: 'sk-proj-...',
    compatibilityNote: 'Endpoint OpenAI (/chat/completions) dengan satu pesan system gabungan.',
    usageNote: 'Opsi standar bila yayasan sudah memiliki akun organisasi OpenAI.',
  },
  Kustom: {
    id: 'Kustom',
    label: 'Kustom',
    shortLabel: 'Kustom',
    protocol: 'openai-compatible',
    defaultBaseUrl: '',
    defaultModel: '',
    apiKeyPlaceholder: 'Masukkan kunci API endpoint kustom...',
    compatibilityNote:
      'Endpoint OpenAI-compatible (HTTPS publik) dengan satu pesan system gabungan. Isi Base URL dan nama model sendiri.',
    usageNote: 'Cocok untuk gateway LLM mandiri, OpenRouter, Groq, Together, atau proxy yayasan.',
  },
};

export function isValidLlmProvider(val: unknown): val is LlmProviderName {
  return (
    typeof val === 'string' &&
    LLM_PROVIDER_ORDER.includes(val as LlmProviderName)
  );
}

/** Masks an API key so only prefix/suffix hints remain visible and the secret is never exposed. */
export function maskApiKey(rawKey: string): string {
  const clean = rawKey.trim();
  if (!clean) return '';
  if (clean.length <= 8) {
    return `••••${clean.slice(-2)}`;
  }
  const prefix = clean.slice(0, 4);
  const suffix = clean.slice(-4);
  return `${prefix}••••••••${suffix}`;
}

/** Validates an outbound HTTPS URL to block SSRF against localhost, private, or link-local ranges. */
export function isSafeOutboundHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === 'localhost' ||
      host === '::1' ||
      host === '[::1]' ||
      host === '0.0.0.0' ||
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
