import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import {
  CreatePaymentOrderInput,
  CreatePaymentOrderResult,
  PaymentGatewayPort,
  VerifyPaymentInput,
} from './payment-gateway.interface';

@Injectable()
export class MockRazorpayAdapter implements PaymentGatewayPort {
  private readonly keyId: string;
  private readonly keySecret: string;
  private readonly webhookSecret: string;

  constructor(private readonly configService: ConfigService) {
    this.keyId = this.configService.get<string>('RAZORPAY_KEY_ID', 'rzp_test_mock_key');
    this.keySecret = this.configService.get<string>(
      'RAZORPAY_KEY_SECRET',
      'mock_razorpay_secret_for_local_hmac',
    );
    this.webhookSecret = this.configService.get<string>(
      'RAZORPAY_WEBHOOK_SECRET',
      'mock_razorpay_webhook_secret',
    );
  }

  async createOrder(input: CreatePaymentOrderInput): Promise<CreatePaymentOrderResult> {
    const amountInPaise = Math.round(input.amountInRupees * 100);
    const suffix = crypto.randomBytes(6).toString('hex');
    const providerOrderId = `order_mock_${input.orderNumber}_${suffix}`;
    const suggestedPaymentId = `pay_mock_${suffix}`;
    const suggestedSignature = this.computeHmac(`${providerOrderId}|${suggestedPaymentId}`, this.keySecret);

    return {
      provider: 'mock-razorpay',
      mode: 'mock',
      providerOrderId,
      amountInPaise,
      currency: input.currency || 'INR',
      keyId: this.keyId,
      mockPaymentHint: {
        suggestedPaymentId,
        suggestedSignature,
      },
    };
  }

  verifySignature(input: VerifyPaymentInput): boolean {
    if (!input.providerOrderId || !input.providerPaymentId || !input.providerSignature) {
      return false;
    }
    const expected = this.computeHmac(
      `${input.providerOrderId}|${input.providerPaymentId}`,
      this.keySecret,
    );
    return this.safeEqual(expected, input.providerSignature);
  }

  verifyWebhookSignature(rawBody: string, signatureHeader: string): boolean {
    if (!rawBody || !signatureHeader) return false;
    const expected = this.computeHmac(rawBody, this.webhookSecret);
    return this.safeEqual(expected, signatureHeader);
  }

  private computeHmac(payload: string, secret: string): string {
    return crypto.createHmac('sha256', secret).update(payload).digest('hex');
  }

  private safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  }
}
