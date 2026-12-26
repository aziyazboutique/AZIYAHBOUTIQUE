export interface CreatePaymentOrderInput {
  orderId: string;
  orderNumber: string;
  amountInRupees: number;
  currency?: string;
}

export interface CreatePaymentOrderResult {
  provider: string;
  mode: 'mock' | 'razorpay';
  providerOrderId: string;
  amountInPaise: number;
  currency: string;
  keyId: string;
  mockPaymentHint?: {
    suggestedPaymentId: string;
    suggestedSignature: string;
  };
}

export interface VerifyPaymentInput {
  providerOrderId: string;
  providerPaymentId: string;
  providerSignature: string;
}

export interface PaymentGatewayPort {
  createOrder(input: CreatePaymentOrderInput): Promise<CreatePaymentOrderResult>;
  verifySignature(input: VerifyPaymentInput): boolean;
  verifyWebhookSignature(rawBody: string, signatureHeader: string): boolean;
}

export const PAYMENT_GATEWAY_PORT = Symbol('PAYMENT_GATEWAY_PORT');
