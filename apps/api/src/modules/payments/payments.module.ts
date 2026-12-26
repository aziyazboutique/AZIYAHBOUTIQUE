import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  Inject,
  Injectable,
  Module,
  NotFoundException,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { NotificationType, OrderStatus, PaymentMethod, PaymentStatus } from '@prisma/client';
import { IsString, IsUUID } from 'class-validator';
import {
  PAYMENT_GATEWAY_PORT,
  PaymentGatewayPort,
} from '../../adapters/payment/payment-gateway.interface';
import { CurrentUser, Public } from '../../common/decorators/auth.decorators';
import { PrismaService } from '../../prisma/prisma.service';

export class CreatePaymentOrderDto {
  @ApiProperty()
  @IsUUID()
  orderId!: string;
}

export class VerifyPaymentDto {
  @ApiProperty()
  @IsUUID()
  orderId!: string;

  @ApiProperty()
  @IsString()
  providerOrderId!: string;

  @ApiProperty()
  @IsString()
  providerPaymentId!: string;

  @ApiProperty()
  @IsString()
  providerSignature!: string;
}

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(PAYMENT_GATEWAY_PORT) private readonly gateway: PaymentGatewayPort,
  ) {}

  async createGatewayOrder(userId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      include: { payment: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.paymentMethod !== PaymentMethod.ONLINE) {
      throw new BadRequestException('Order is configured for Cash on Delivery');
    }
    if (order.paymentStatus === PaymentStatus.PAID) {
      throw new BadRequestException('Order is already paid');
    }

    const gatewayOrder = await this.gateway.createOrder({
      orderId: order.id,
      orderNumber: order.orderNumber,
      amountInRupees: Number(order.totalAmount),
      currency: 'INR',
    });

    await this.prisma.payment.update({
      where: { orderId: order.id },
      data: {
        provider: gatewayOrder.provider,
        providerOrderId: gatewayOrder.providerOrderId,
      },
    });

    return gatewayOrder;
  }

  async verifyPayment(userId: string, dto: VerifyPaymentDto) {
    const order = await this.prisma.order.findFirst({
      where: { id: dto.orderId, userId },
      include: { payment: true },
    });
    if (!order || !order.payment) throw new NotFoundException('Order payment record not found');

    if (
      order.payment.providerOrderId &&
      order.payment.providerOrderId !== dto.providerOrderId
    ) {
      throw new BadRequestException('Provider order ID mismatch');
    }

    const isValid = this.gateway.verifySignature({
      providerOrderId: dto.providerOrderId,
      providerPaymentId: dto.providerPaymentId,
      providerSignature: dto.providerSignature,
    });

    if (!isValid) {
      await this.prisma.payment.update({
        where: { id: order.payment.id },
        data: { status: PaymentStatus.FAILED },
      });
      throw new BadRequestException('Invalid payment signature verification');
    }

    const [updatedOrder] = await this.prisma.$transaction([
      this.prisma.order.update({
        where: { id: order.id },
        data: {
          status: order.status === OrderStatus.PENDING ? OrderStatus.CONFIRMED : order.status,
          paymentStatus: PaymentStatus.PAID,
        },
        include: { items: true, payment: true, shipment: true },
      }),
      this.prisma.payment.update({
        where: { id: order.payment.id },
        data: {
          status: PaymentStatus.PAID,
          providerPaymentId: dto.providerPaymentId,
          providerSignature: dto.providerSignature,
          paidAt: new Date(),
        },
      }),
      this.prisma.notification.create({
        data: {
          userId,
          type: NotificationType.ORDER,
          title: `Payment Received for ${order.orderNumber}`,
          message: 'Your payment has been verified and your Boutique Moments order is confirmed.',
          linkUrl: `/orders/${order.id}`,
        },
      }),
    ]);

    return {
      verified: true,
      orderId: updatedOrder.id,
      orderNumber: updatedOrder.orderNumber,
      paymentStatus: updatedOrder.paymentStatus,
      status: updatedOrder.status,
    };
  }

  async handleWebhook(rawPayload: Record<string, unknown>, signature?: string) {
    if (!signature) {
      throw new UnauthorizedException('Missing webhook signature');
    }
    const valid = this.gateway.verifyWebhookSignature(JSON.stringify(rawPayload), signature);
    if (!valid) {
      throw new UnauthorizedException('Invalid webhook signature');
    }
    return { received: true };
  }
}

@ApiTags('Payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @ApiBearerAuth()
  @Post('create-order')
  createOrder(@CurrentUser('id') userId: string, @Body() dto: CreatePaymentOrderDto) {
    return this.paymentsService.createGatewayOrder(userId, dto.orderId);
  }

  @ApiBearerAuth()
  @Post('verify')
  verify(@CurrentUser('id') userId: string, @Body() dto: VerifyPaymentDto) {
    return this.paymentsService.verifyPayment(userId, dto);
  }

  @Public()
  @Post('webhook')
  webhook(
    @Body() payload: Record<string, unknown>,
    @Headers('x-razorpay-signature') signature?: string,
  ) {
    return this.paymentsService.handleWebhook(payload, signature);
  }
}

@Module({
  controllers: [PaymentsController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
