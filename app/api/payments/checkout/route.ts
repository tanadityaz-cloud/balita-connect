import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  buildPaymentPayloadString,
  PAYMENT_CHANNELS,
  signPaymentPayload,
  type PaymentChannel,
} from '@/lib/payment-signing';

const VALID_CHANNELS = new Set<PaymentChannel>([
  'QRIS',
  'VA_BCA',
  'VA_MANDIRI',
  'VA_BRI',
]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const invoiceId =
      typeof body?.invoiceId === 'string' ? body.invoiceId.trim() : '';
    const invoiceNumber =
      typeof body?.invoiceNumber === 'string' ? body.invoiceNumber.trim() : '';
    const amount = Number(body?.amount);
    const channel = body?.channel as PaymentChannel;

    if (!invoiceId || !invoiceNumber || !Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: 'Data tagihan SPP tidak valid untuk membuat sesi pembayaran.' },
        { status: 400 }
      );
    }

    if (!VALID_CHANNELS.has(channel)) {
      return NextResponse.json(
        { error: 'Kanal pembayaran online tidak dikenal.' },
        { status: 400 }
      );
    }

    const channelMeta = PAYMENT_CHANNELS[channel];
    const randomDigits = String(crypto.randomInt(10000000, 99999999));
    const transactionId = `PAY-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const paymentCode =
      channel === 'QRIS'
        ? `${channelMeta.prefix}${randomDigits}`
        : `${channelMeta.prefix}${randomDigits}`;

    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

    const payloadString = buildPaymentPayloadString({
      transactionId,
      invoiceId,
      invoiceNumber,
      amount,
      channel,
    });
    const signature = signPaymentPayload(payloadString);

    return NextResponse.json({
      transactionId,
      invoiceId,
      invoiceNumber,
      amount,
      channel,
      channelLabel: channelMeta.label,
      channelNote: channelMeta.note,
      paymentCode,
      expiresAt,
      signature,
    });
  } catch {
    return NextResponse.json(
      { error: 'Gagal membuat sesi pembayaran online SPP.' },
      { status: 500 }
    );
  }
}
