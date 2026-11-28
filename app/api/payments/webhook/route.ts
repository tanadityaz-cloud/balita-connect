import { NextRequest, NextResponse } from 'next/server';
import {
  buildPaymentPayloadString,
  PAYMENT_CHANNELS,
  verifyPaymentSignature,
  type PaymentChannel,
} from '@/lib/payment-signing';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const transactionId =
      typeof body?.transactionId === 'string' ? body.transactionId.trim() : '';
    const invoiceId =
      typeof body?.invoiceId === 'string' ? body.invoiceId.trim() : '';
    const invoiceNumber =
      typeof body?.invoiceNumber === 'string' ? body.invoiceNumber.trim() : '';
    const amount = Number(body?.amount);
    const channel = body?.channel as PaymentChannel;
    const status = typeof body?.status === 'string' ? body.status : '';
    const signature =
      typeof body?.signature === 'string' ? body.signature.trim() : '';

    if (
      !transactionId ||
      !invoiceId ||
      !invoiceNumber ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !(channel in PAYMENT_CHANNELS) ||
      !signature
    ) {
      return NextResponse.json(
        { error: 'Payload webhook pembayaran tidak lengkap.' },
        { status: 400 }
      );
    }

    const payloadString = buildPaymentPayloadString({
      transactionId,
      invoiceId,
      invoiceNumber,
      amount,
      channel,
    });

    if (!verifyPaymentSignature(payloadString, signature)) {
      return NextResponse.json(
        { error: 'Tanda tangan HMAC webhook pembayaran tidak sah.' },
        { status: 401 }
      );
    }

    if (status !== 'SETTLED') {
      return NextResponse.json(
        { error: 'Status transaksi belum SETTLED.' },
        { status: 400 }
      );
    }

    const now = new Date();
    const paidAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(now.getDate()).padStart(2, '0')}`;
    const receiptNumber = `KWT-ONL-${invoiceNumber.replace(/^INV-/, '')}`;

    return NextResponse.json({
      verified: true,
      transactionId,
      invoiceId,
      invoiceNumber,
      amount,
      paidAt,
      paymentMethod: `${PAYMENT_CHANNELS[channel].label} (${transactionId})`,
      receiptNumber,
      sourceType: 'konfirmasi_online' as const,
      verifiedAt: now.toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: 'Gagal memverifikasi webhook pelunasan SPP.' },
      { status: 500 }
    );
  }
}
