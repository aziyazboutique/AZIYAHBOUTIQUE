import { BadGatewayException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import {
  CreatePaymentOrderInput,
  CreatePaymentOrderResult,
  PaymentGatewayPort,
  VerifyPaymentInput,
} from './payment-gateway.interface';

@Injectable()
export class LiveRazorpayAdapter implements PaymentGatewayPort {
  private readonly keyId: string;
  private readonly keySecret: string;
  private readonly webhookSecret: string;

  constructor(private readonly configService: ConfigService) {
    this.keyId = this.configService.get<string>('RAZORPAY_KEY_ID', '');
    this.keySecret = this.configService.get<string>('RAZORPAY_KEY_SECRET', '');
    this.webhookSecret = this.configService.get<string>('RAZORPAY_WEBHOOK_SECRET', '');
  }

  async createOrder(input: CreatePaymentOrderInput): Promise<CreatePaymentOrderResult> {
    if (!this.keyId || !this.keySecret) {
      throw new BadGatewayException('Razorpay credentials are missing in environment configuration');
    }

    const amountInPaise = Math.round(input.amountInRupees * 100);
    const authToken = Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64');

    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: input.currency || 'INR',
        receipt: input.orderNumber,
        notes: { orderId: input.orderId },
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new BadGatewayException(`Razorpay order creation failed: ${errorText}`);
    }

    const data = (await res.json()) as { id: string; amount: number; currency: string };
    return {
      provider: 'razorpay',
      mode: 'razorpay',
      providerOrderId: data.id,
      amountInPaise: data.amount,
      currency: data.currency,
      keyId: this.keyId,
    };
  }

  verifySignature(input: VerifyPaymentInput): boolean {
    if (!this.keySecret || !input.providerOrderId || !input.providerPaymentId || !input.providerSignature) {
      return false;
    }
    const expected = crypto
      .createHmac('sha256', this.keySecret)
      .update(`${input.providerOrderId}|${input.providerPaymentId}`)
      .digest('hex');
    const bufA = Buffer.from(expected);
    const bufB = Buffer.from(input.providerSignature);
    return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
  }

  verifyWebhookSignature(rawBody: string, signatureHeader: string): boolean {
    if (!this.webhookSecret || !rawBody || !signatureHeader) return false;
    const expected = crypto
      .createHmac('sha256', this.webhookSecret)
      .update(rawBody)
      .digest('hex');
    const bufA = Buffer.from(expected);
    const bufB = Buffer.from(signatureHeader);
    return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
  }
}
