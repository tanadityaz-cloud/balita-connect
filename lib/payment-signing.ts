import crypto from 'crypto';

export type PaymentChannel = 'QRIS' | 'VA_BCA' | 'VA_MANDIRI' | 'VA_BRI';

export const PAYMENT_CHANNELS: Record<
  PaymentChannel,
  { label: string; prefix: string; note: string }
> = {
  QRIS: {
    label: 'QRIS Nasional',
    prefix: 'ID1026BALITACENTER',
    note: 'Pindai dari aplikasi mobile banking atau e-wallet.',
  },
  VA_BCA: {
    label: 'Virtual Account BCA',
    prefix: '39010812',
    note: 'Verifikasi otomatis via transfer Virtual Account BCA.',
  },
  VA_MANDIRI: {
    label: 'Virtual Account Mandiri',
    prefix: '89022045',
    note: 'Verifikasi otomatis melalui Livin by Mandiri.',
  },
  VA_BRI: {
    label: 'Virtual Account BRI',
    prefix: '12880911',
    note: 'Verifikasi otomatis melalui BRImo atau ATM BRI.',
  },
};

const globalStore = globalThis as typeof globalThis & {
  __balitaPaymentFallbackSecret?: string;
};

function getPaymentSigningSecret(): string {
  const configured = process.env.PAYMENT_WEBHOOK_SECRET || '';
  if (configured && configured !== 'CHANGE_ME_PAYMENT_WEBHOOK_SECRET') {
    return configured;
  }
  if (!globalStore.__balitaPaymentFallbackSecret) {
    globalStore.__balitaPaymentFallbackSecret = crypto
      .randomBytes(32)
      .toString('hex');
  }
  return globalStore.__balitaPaymentFallbackSecret;
}

export function buildPaymentPayloadString(params: {
  transactionId: string;
  invoiceId: string;
  invoiceNumber: string;
  amount: number;
  channel: PaymentChannel;
}): string {
  return [
    params.transactionId,
    params.invoiceId,
    params.invoiceNumber,
    String(params.amount),
    params.channel,
  ].join('|');
}

export function signPaymentPayload(payloadString: string): string {
  return crypto
    .createHmac('sha256', getPaymentSigningSecret())
    .update(payloadString)
    .digest('hex');
}

export function verifyPaymentSignature(
  payloadString: string,
  signatureHex: string
): boolean {
  const expected = signPaymentPayload(payloadString);
  const a = Buffer.from(signatureHex, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
