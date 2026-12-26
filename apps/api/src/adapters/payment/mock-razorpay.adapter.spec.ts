import { ConfigService } from '@nestjs/config';
import { MockRazorpayAdapter } from './mock-razorpay.adapter';

describe('MockRazorpayAdapter', () => {
  const config = new ConfigService({
    RAZORPAY_KEY_ID: 'rzp_test_mock_key',
    RAZORPAY_KEY_SECRET: 'unit_test_secret',
    RAZORPAY_WEBHOOK_SECRET: 'unit_test_webhook_secret',
  });

  const adapter = new MockRazorpayAdapter(config);

  it('creates an order and verifies its matching HMAC-SHA256 signature', async () => {
    const order = await adapter.createOrder({
      orderId: '11111111-1111-1111-1111-111111111111',
      orderNumber: 'AZB-2026-99999',
      amountInRupees: 15900,
      currency: 'INR',
    });

    expect(order.amountInPaise).toBe(1590000);
    expect(order.providerOrderId).toContain('order_mock_AZB-2026-99999');
    expect(order.mockPaymentHint).toBeDefined();

    const verified = adapter.verifySignature({
      providerOrderId: order.providerOrderId,
      providerPaymentId: order.mockPaymentHint!.suggestedPaymentId,
      providerSignature: order.mockPaymentHint!.suggestedSignature,
    });
    expect(verified).toBe(true);
  });

  it('rejects tampered payment signatures', async () => {
    const order = await adapter.createOrder({
      orderId: '11111111-1111-1111-1111-111111111111',
      orderNumber: 'AZB-2026-88888',
      amountInRupees: 5000,
    });

    const verified = adapter.verifySignature({
      providerOrderId: order.providerOrderId,
      providerPaymentId: order.mockPaymentHint!.suggestedPaymentId,
      providerSignature: 'tampered_signature_000000',
    });
    expect(verified).toBe(false);
  });
});
