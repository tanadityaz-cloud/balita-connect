import crypto from 'crypto';
import type { LlmProviderName } from '@/lib/firestore-store';
import {
  isSafeOutboundHttpsUrl,
  isValidLlmProvider,
  LLM_PROVIDER_PRESETS,
  maskApiKey,
} from '@/lib/llm-presets';
import type { SchoolLlmConfigPublic } from '@/lib/types';

interface EncryptedSecret {
  iv: string;
  tag: string;
  ciphertext: string;
}

interface StoredSchoolLlmRecord {
  workspaceId: string;
  provider: LlmProviderName;
  baseUrl: string;
  model: string;
  encryptedKey: EncryptedSecret | null;
  apiKeyMasked: string;
  hasCustomKey: boolean;
  updatedAt: string;
}

export interface ResolvedSchoolLlmConfig {
  provider: LlmProviderName;
  baseUrl: string;
  model: string;
  apiKey: string | null;
  apiKeyMasked: string;
  hasCustomKey: boolean;
  updatedAt?: string;
}

const globalVault = globalThis as typeof globalThis & {
  __balitaLlmVault?: Map<string, StoredSchoolLlmRecord>;
  __balitaLlmCipherKey?: Buffer;
};

function getCipherKey(): Buffer {
  if (globalVault.__balitaLlmCipherKey) {
    return globalVault.__balitaLlmCipherKey;
  }
  const secretSeed = process.env.LLM_KEY_ENCRYPTION_SECRET;
  const key = secretSeed
    ? crypto.createHash('sha256').update(secretSeed, 'utf8').digest()
    : crypto.randomBytes(32);
  globalVault.__balitaLlmCipherKey = key;
  return key;
}

function getVault(): Map<string, StoredSchoolLlmRecord> {
  if (!globalVault.__balitaLlmVault) {
    globalVault.__balitaLlmVault = new Map<string, StoredSchoolLlmRecord>();
  }
  return globalVault.__balitaLlmVault;
}

function encryptSecret(plaintext: string): EncryptedSecret {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getCipherKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return {
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    ciphertext: encrypted.toString('base64'),
  };
}

function decryptSecret(secret: EncryptedSecret): string {
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    getCipherKey(),
    Buffer.from(secret.iv, 'base64')
  );
  decipher.setAuthTag(Buffer.from(secret.tag, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(secret.ciphertext, 'base64')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function sanitizeWorkspaceId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 128 || !/^[a-zA-Z0-9_\-]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function defaultPublicConfig(): SchoolLlmConfigPublic {
  const preset = LLM_PROVIDER_PRESETS.Gemini;
  return {
    provider: 'Gemini',
    baseUrl: preset.defaultBaseUrl,
    model: preset.defaultModel,
    apiKeyMasked: '',
    hasCustomKey: false,
  };
}

/** Public view safe to return to the browser: never exposes raw API keys. */
export function getSchoolLlmConfigPublic(
  workspaceId: string
): SchoolLlmConfigPublic {
  const record = getVault().get(workspaceId);
  if (!record) {
    return defaultPublicConfig();
  }
  return {
    provider: record.provider,
    baseUrl: record.baseUrl,
    model: record.model,
    apiKeyMasked: record.apiKeyMasked,
    hasCustomKey: record.hasCustomKey,
    updatedAt: record.updatedAt,
  };
}

/** Server-only resolver that decrypts the saved school API key for outbound LLM calls. */
export function getSchoolLlmConfigServer(
  workspaceId: string | null,
  fallbackMeta?: {
    provider?: LlmProviderName;
    baseUrl?: string;
    model?: string;
  }
): ResolvedSchoolLlmConfig {
  const record = workspaceId ? getVault().get(workspaceId) : undefined;
  if (record) {
    let decryptedKey: string | null = null;
    if (record.encryptedKey) {
      try {
        decryptedKey = decryptSecret(record.encryptedKey);
      } catch {
        decryptedKey = null;
      }
    }
    return {
      provider: record.provider,
      baseUrl: record.baseUrl,
      model: record.model,
      apiKey: decryptedKey,
      apiKeyMasked: record.apiKeyMasked,
      hasCustomKey: Boolean(decryptedKey),
      updatedAt: record.updatedAt,
    };
  }

  const provider: LlmProviderName = isValidLlmProvider(fallbackMeta?.provider)
    ? fallbackMeta.provider
    : 'Gemini';
  const preset = LLM_PROVIDER_PRESETS[provider];
  const baseUrl =
    typeof fallbackMeta?.baseUrl === 'string' && fallbackMeta.baseUrl.trim()
      ? fallbackMeta.baseUrl.trim()
      : preset.defaultBaseUrl;
  const model =
    typeof fallbackMeta?.model === 'string' && fallbackMeta.model.trim()
      ? fallbackMeta.model.trim()
      : preset.defaultModel;

  return {
    provider,
    baseUrl,
    model,
    apiKey: null,
    apiKeyMasked: '',
    hasCustomKey: false,
  };
}

export function saveSchoolLlmConfig(input: {
  workspaceId: string;
  provider: LlmProviderName;
  baseUrl: string;
  model: string;
  apiKey?: string;
  clearKey?: boolean;
}): SchoolLlmConfigPublic {
  const preset = LLM_PROVIDER_PRESETS[input.provider];
  const baseUrl = input.baseUrl.trim() || preset.defaultBaseUrl;
  const model = input.model.trim() || preset.defaultModel;

  if (!baseUrl) {
    throw new Error('Base URL endpoint wajib diisi untuk provider Kustom.');
  }
  if (!isSafeOutboundHttpsUrl(baseUrl)) {
    throw new Error(
      'Base URL harus menggunakan HTTPS publik yang valid dan bukan alamat lokal/internal.'
    );
  }
  if (!model || model.length > 120) {
    throw new Error('Nama model wajib diisi (maks 120 karakter).');
  }

  const vault = getVault();
  const existing = vault.get(input.workspaceId);

  let encryptedKey = existing?.encryptedKey ?? null;
  let apiKeyMasked = existing?.apiKeyMasked ?? '';
  let hasCustomKey = existing?.hasCustomKey ?? false;

  if (input.clearKey) {
    encryptedKey = null;
    apiKeyMasked = '';
    hasCustomKey = false;
  } else if (typeof input.apiKey === 'string' && input.apiKey.trim().length > 0) {
    const cleanKey = input.apiKey.trim();
    if (cleanKey.length < 6 || cleanKey.length > 512) {
      throw new Error('Format kunci API tidak valid (6 sampai 512 karakter).');
    }
    encryptedKey = encryptSecret(cleanKey);
    apiKeyMasked = maskApiKey(cleanKey);
    hasCustomKey = true;
  }

  const updatedAt = new Date().toISOString();
  const nextRecord: StoredSchoolLlmRecord = {
    workspaceId: input.workspaceId,
    provider: input.provider,
    baseUrl,
    model,
    encryptedKey,
    apiKeyMasked,
    hasCustomKey,
    updatedAt,
  };

  vault.set(input.workspaceId, nextRecord);

  return {
    provider: nextRecord.provider,
    baseUrl: nextRecord.baseUrl,
    model: nextRecord.model,
    apiKeyMasked: nextRecord.apiKeyMasked,
    hasCustomKey: nextRecord.hasCustomKey,
    updatedAt: nextRecord.updatedAt,
  };
}
