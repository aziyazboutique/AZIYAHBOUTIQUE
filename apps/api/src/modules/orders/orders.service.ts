import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { getEffectivePrice } from '@aziyah/shared';
import {
  CouponType,
  NotificationType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  ShipmentStatus,
  StockMovementType,
} from '@prisma/client';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateOrderDto } from './dto/orders.dto';

export function serializeOrder(order: {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  subtotal: Prisma.Decimal;
  discountAmount: Prisma.Decimal;
  shippingFee: Prisma.Decimal;
  taxAmount: Prisma.Decimal;
  totalAmount: Prisma.Decimal;
  couponCode: string | null;
  shippingAddress: Prisma.JsonValue;
  notes: string | null;
  cancelledReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  items: Array<{
    id: string;
    productId: string;
    variantId: string;
    productName: string;
    variantLabel: string;
    sku: string;
    imageUrl: string | null;
    quantity: number;
    unitPrice: Prisma.Decimal;
    totalPrice: Prisma.Decimal;
  }>;
  payment?: {
    id: string;
    method: PaymentMethod;
    status: PaymentStatus;
    provider: string;
    providerOrderId: string | null;
    providerPaymentId: string | null;
    amount: Prisma.Decimal;
    currency: string;
    paidAt: Date | null;
  } | null;
  shipment?: {
    id: string;
    status: ShipmentStatus;
    carrier: string | null;
    trackingNumber: string | null;
    estimatedDelivery: Date | null;
    shippedAt: Date | null;
    deliveredAt: Date | null;
  } | null;
}) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    subtotal: Number(order.subtotal),
    discountAmount: Number(order.discountAmount),
    shippingFee: Number(order.shippingFee),
    taxAmount: Number(order.taxAmount),
    totalAmount: Number(order.totalAmount),
    couponCode: order.couponCode,
    shippingAddress: order.shippingAddress,
    notes: order.notes,
    cancelledReason: order.cancelledReason,
    items: order.items.map((i) => ({
      id: i.id,
      productId: i.productId,
      variantId: i.variantId,
      productName: i.productName,
      variantLabel: i.variantLabel,
      sku: i.sku,
      imageUrl: i.imageUrl,
      quantity: i.quantity,
      unitPrice: Number(i.unitPrice),
      totalPrice: Number(i.totalPrice),
    })),
    payment: order.payment
      ? {
          id: order.payment.id,
          method: order.payment.method,
          status: order.payment.status,
          provider: order.payment.provider,
          providerOrderId: order.payment.providerOrderId,
          providerPaymentId: order.payment.providerPaymentId,
          amount: Number(order.payment.amount),
          currency: order.payment.currency,
          paidAt: order.payment.paidAt?.toISOString() ?? null,
        }
      : null,
    shipment: order.shipment
      ? {
          id: order.shipment.id,
          status: order.shipment.status,
          carrier: order.shipment.carrier,
          trackingNumber: order.shipment.trackingNumber,
          estimatedDelivery: order.shipment.estimatedDelivery?.toISOString() ?? null,
          shippedAt: order.shipment.shippedAt?.toISOString() ?? null,
          deliveredAt: order.shipment.deliveredAt?.toISOString() ?? null,
        }
      : null,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly orderInclude = {
    items: true,
    payment: true,
    shipment: true,
  };

  async previewCoupon(code: string, subtotal: number) {
    const coupon = await this.prisma.coupon.findUnique({
      where: { code: code.trim().toUpperCase() },
    });
    if (!coupon || !coupon.isActive) {
      throw new BadRequestException('Invalid or inactive coupon code');
    }

    const now = new Date();
    if (coupon.startsAt && coupon.startsAt > now) {
      throw new BadRequestException('Coupon is not active yet');
    }
    if (coupon.expiresAt && coupon.expiresAt < now) {
      throw new BadRequestException('Coupon has expired');
    }
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      throw new BadRequestException('Coupon usage limit reached');
    }
    if (coupon.minOrderAmount && subtotal < Number(coupon.minOrderAmount)) {
      throw new BadRequestException(
        `Minimum order of ₹${Number(coupon.minOrderAmount)} required for this coupon`,
      );
    }

    let discount = 0;
    if (coupon.type === CouponType.PERCENTAGE) {
      discount = Math.round((subtotal * Number(coupon.value)) / 100);
      if (coupon.maxDiscount) {
        discount = Math.min(discount, Number(coupon.maxDiscount));
      }
    } else {
      discount = Math.min(subtotal, Number(coupon.value));
    }

    return {
      code: coupon.code,
      description: coupon.description,
      discountAmount: discount,
    };
  }

  async createOrder(userId: string, dto: CreateOrderDto) {
    return this.prisma.$transaction(async (tx) => {
      let requestedItems = dto.items ?? [];
      let clearCartId: string | null = null;

      if (requestedItems.length === 0) {
        const cart = await tx.cart.findUnique({
          where: { userId },
          include: { items: true },
        });
        if (!cart || cart.items.length === 0) {
          throw new BadRequestException('Your shopping bag is empty');
        }
        requestedItems = cart.items.map((item) => ({
          variantId: item.variantId,
          quantity: item.quantity,
        }));
        clearCartId = cart.id;
      }

      // Deterministic lock order by variantId to avoid concurrent deadlocks
      const mergedItemsMap = new Map<string, number>();
      for (const item of requestedItems) {
        if (item.quantity <= 0) {
          throw new BadRequestException('Quantity must be at least 1');
        }
        mergedItemsMap.set(item.variantId, (mergedItemsMap.get(item.variantId) ?? 0) + item.quantity);
      }
      const normalizedItems = Array.from(mergedItemsMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([variantId, quantity]) => ({ variantId, quantity }));

      let subtotal = 0;
      const orderItemsData: Array<{
        productId: string;
        variantId: string;
        productName: string;
        variantLabel: string;
        sku: string;
        imageUrl: string | null;
        quantity: number;
        unitPrice: number;
        totalPrice: number;
      }> = [];

      const stockLogs: Array<{
        inventoryId: string;
        variantId: string;
        quantityDelta: number;
        previousStock: number;
        newStock: number;
      }> = [];

      for (const item of normalizedItems) {
        const variant = await tx.productVariant.findUnique({
          where: { id: item.variantId },
          include: {
            product: { include: { images: { orderBy: { sortOrder: 'asc' } } } },
            inventory: true,
          },
        });

        if (!variant || !variant.product.isPublished) {
          throw new NotFoundException(`Variant ${item.variantId} is no longer available`);
        }

        const previousStock = variant.inventory?.quantity ?? 0;

        // Atomic conditional decrement prevents overselling under concurrency
        const decrementResult = await tx.inventory.updateMany({
          where: {
            variantId: item.variantId,
            quantity: { gte: item.quantity },
          },
          data: {
            quantity: { decrement: item.quantity },
          },
        });

        if (decrementResult.count === 0 || !variant.inventory) {
          throw new ConflictException(
            `Insufficient stock for ${variant.product.name} (${variant.size} / ${variant.color})`,
          );
        }

        const unitPrice = getEffectivePrice(
          Number(variant.product.basePrice),
          variant.product.salePrice !== null ? Number(variant.product.salePrice) : null,
          variant.priceOverride !== null ? Number(variant.priceOverride) : null,
        );
        const totalPrice = unitPrice * item.quantity;
        subtotal += totalPrice;

        orderItemsData.push({
          productId: variant.productId,
          variantId: variant.id,
          productName: variant.product.name,
          variantLabel: `${variant.size} / ${variant.color}`,
          sku: variant.sku,
          imageUrl: variant.product.images[0]?.url ?? null,
          quantity: item.quantity,
          unitPrice,
          totalPrice,
        });

        stockLogs.push({
          inventoryId: variant.inventory.id,
          variantId: variant.id,
          quantityDelta: -item.quantity,
          previousStock,
          newStock: previousStock - item.quantity,
        });
      }

      // Coupon calculation
      let discountAmount = 0;
      let appliedCouponId: string | null = null;
      let appliedCouponCode: string | null = null;

      if (dto.couponCode?.trim()) {
        const preview = await this.previewCoupon(dto.couponCode, subtotal);
        const coupon = await tx.coupon.findUnique({ where: { code: preview.code } });
        if (coupon) {
          discountAmount = preview.discountAmount;
          appliedCouponId = coupon.id;
          appliedCouponCode = coupon.code;
          await tx.coupon.update({
            where: { id: coupon.id },
            data: { usedCount: { increment: 1 } },
          });
        }
      }

      const taxableAmount = Math.max(0, subtotal - discountAmount);
      const shippingSetting = await tx.storeSetting.findUnique({ where: { key: 'shipping_config' } });
      const shippingCfg = (shippingSetting?.value as {
        freeShippingThreshold?: number;
        standardShippingFee?: number;
      }) ?? { freeShippingThreshold: 5000, standardShippingFee: 250 };

      const shippingFee =
        taxableAmount >= (shippingCfg.freeShippingThreshold ?? 5000)
          ? 0
          : (shippingCfg.standardShippingFee ?? 250);
      const taxAmount = Math.round(taxableAmount * 0.12);
      const totalAmount = taxableAmount + shippingFee + taxAmount;

      const orderNumber = `AZB-${new Date().getFullYear()}-${crypto
        .randomInt(10000, 99999)
        .toString()}`;

      const initialOrderStatus =
        dto.paymentMethod === PaymentMethod.COD ? OrderStatus.CONFIRMED : OrderStatus.PENDING;

      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          status: initialOrderStatus,
          paymentMethod: dto.paymentMethod,
          paymentStatus: PaymentStatus.PENDING,
          subtotal,
          discountAmount,
          shippingFee,
          taxAmount,
          totalAmount,
          couponId: appliedCouponId,
          couponCode: appliedCouponCode,
          shippingAddress: dto.shippingAddress as unknown as Prisma.InputJsonValue,
          notes: dto.notes?.trim() || null,
          items: {
            create: orderItemsData,
          },
          payment: {
            create: {
              method: dto.paymentMethod,
              status: PaymentStatus.PENDING,
              provider: dto.paymentMethod === PaymentMethod.COD ? 'cod' : 'razorpay-adapter',
              amount: totalAmount,
              currency: 'INR',
            },
          },
          shipment: {
            create: {
              status: ShipmentStatus.PENDING,
              carrier: 'BlueDart Luxury Express',
              estimatedDelivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
            },
          },
        },
        include: this.orderInclude,
      });

      await tx.stockMovement.createMany({
        data: stockLogs.map((log) => ({
          ...log,
          type: StockMovementType.ORDER_RESERVE,
          reason: `Order ${orderNumber}`,
          referenceId: order.id,
          createdByUserId: userId,
        })),
      });

      if (clearCartId) {
        await tx.cartItem.deleteMany({ where: { cartId: clearCartId } });
      }

      await tx.notification.create({
        data: {
          userId,
          type: NotificationType.ORDER,
          title: `Order ${orderNumber} Placed`,
          message:
            dto.paymentMethod === PaymentMethod.COD
              ? `Your Cash on Delivery order (${orderNumber}) is confirmed.`
              : `Order ${orderNumber} created. Complete online payment to confirm dispatch.`,
          linkUrl: `/orders/${order.id}`,
        },
      });

      return serializeOrder(order);
    });
  }

  async listMyOrders(userId: string) {
    const orders = await this.prisma.order.findMany({
      where: { userId },
      include: this.orderInclude,
      orderBy: { createdAt: 'desc' },
    });
    return orders.map(serializeOrder);
  }

  async getMyOrder(userId: string, idOrNumber: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      idOrNumber,
    );
    const order = await this.prisma.order.findFirst({
      where: {
        userId,
        ...(isUuid ? { id: idOrNumber } : { orderNumber: idOrNumber }),
      },
      include: this.orderInclude,
    });
    if (!order) throw new NotFoundException('Order not found');
    return serializeOrder(order);
  }

  async trackOrder(orderNumber: string) {
    const order = await this.prisma.order.findUnique({
      where: { orderNumber: orderNumber.trim().toUpperCase() },
      include: this.orderInclude,
    });
    if (!order) throw new NotFoundException('No order found with this tracking reference');

    return {
      orderNumber: order.orderNumber,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      totalAmount: Number(order.totalAmount),
      createdAt: order.createdAt.toISOString(),
      shipment: order.shipment
        ? {
            status: order.shipment.status,
            carrier: order.shipment.carrier,
            trackingNumber: order.shipment.trackingNumber,
            estimatedDelivery: order.shipment.estimatedDelivery?.toISOString() ?? null,
            shippedAt: order.shipment.shippedAt?.toISOString() ?? null,
            deliveredAt: order.shipment.deliveredAt?.toISOString() ?? null,
          }
        : null,
      items: order.items.map((i) => ({
        productName: i.productName,
        variantLabel: i.variantLabel,
        quantity: i.quantity,
        imageUrl: i.imageUrl,
      })),
    };
  }

  async cancelMyOrder(userId: string, orderId: string, reason?: string) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, userId },
        include: { items: true, payment: true, shipment: true },
      });
      if (!order) throw new NotFoundException('Order not found');

      if (order.status !== OrderStatus.PENDING && order.status !== OrderStatus.CONFIRMED) {
        throw new BadRequestException('Orders already in processing or shipped cannot be cancelled directly');
      }

      await this.restoreStockForOrder(tx, order.id, order.orderNumber, order.items, userId);

      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.CANCELLED,
          cancelledReason: reason || 'Cancelled by customer',
          paymentStatus:
            order.paymentStatus === PaymentStatus.PAID
              ? PaymentStatus.REFUNDED
              : order.paymentStatus,
          shipment: order.shipment
            ? { update: { status: ShipmentStatus.CANCELLED } }
            : undefined,
          payment:
            order.payment && order.payment.status === PaymentStatus.PAID
              ? { update: { status: PaymentStatus.REFUNDED, refundedAt: new Date() } }
              : undefined,
        },
        include: this.orderInclude,
      });

      return serializeOrder(updated);
    });
  }

  async restoreStockForOrder(
    tx: Prisma.TransactionClient,
    orderId: string,
    orderNumber: string,
    items: Array<{ variantId: string; quantity: number }>,
    actorUserId?: string,
  ) {
    for (const item of items) {
      const inv = await tx.inventory.findUnique({ where: { variantId: item.variantId } });
      if (!inv) continue;
      const previousStock = inv.quantity;
      const newStock = previousStock + item.quantity;

      await tx.inventory.update({
        where: { id: inv.id },
        data: { quantity: { increment: item.quantity } },
      });

      await tx.stockMovement.create({
        data: {
          inventoryId: inv.id,
          variantId: item.variantId,
          type: StockMovementType.ORDER_RESTORE,
          quantityDelta: item.quantity,
          previousStock,
          newStock,
          reason: `Stock restored from cancelled/refunded order ${orderNumber}`,
          referenceId: orderId,
          createdByUserId: actorUserId ?? null,
        },
      });
    }
  }
}
