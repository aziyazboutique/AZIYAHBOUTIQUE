import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LiveRazorpayAdapter } from './live-razorpay.adapter';
import { MockRazorpayAdapter } from './mock-razorpay.adapter';
import { PAYMENT_GATEWAY_PORT } from './payment-gateway.interface';

@Global()
@Module({
  providers: [
    MockRazorpayAdapter,
    LiveRazorpayAdapter,
    {
      provide: PAYMENT_GATEWAY_PORT,
      inject: [ConfigService, MockRazorpayAdapter, LiveRazorpayAdapter],
      useFactory: (
        configService: ConfigService,
        mockAdapter: MockRazorpayAdapter,
        liveAdapter: LiveRazorpayAdapter,
      ) => {
        const provider = configService.get<string>('PAYMENT_PROVIDER', 'mock');
        const hasLiveKeys =
          Boolean(configService.get<string>('RAZORPAY_KEY_ID')) &&
          Boolean(configService.get<string>('RAZORPAY_KEY_SECRET'));
        if (provider === 'razorpay' && hasLiveKeys) {
          return liveAdapter;
        }
        return mockAdapter;
      },
    },
  ],
  exports: [PAYMENT_GATEWAY_PORT],
})
export class PaymentAdapterModule {}
