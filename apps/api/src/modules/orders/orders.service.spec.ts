import { ConflictException } from '@nestjs/common';
import { CouponType, PaymentMethod } from '@prisma/client';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  function createMockPrisma(overrides: Record<string, unknown> = {}) {
    const tx = {
      cart: { findUnique: jest.fn() },
      productVariant: { findUnique: jest.fn() },
      inventory: { updateMany: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
      coupon: { findUnique: jest.fn(), update: jest.fn() },
      storeSetting: { findUnique: jest.fn().mockResolvedValue(null) },
      order: { create: jest.fn() },
      stockMovement: { createMany: jest.fn() },
      cartItem: { deleteMany: jest.fn() },
      notification: { create: jest.fn() },
      ...overrides,
    };

    const prisma = {
      coupon: tx.coupon,
      $transaction: jest.fn(async (fn: (client: typeof tx) => Promise<unknown>) => fn(tx)),
    };

    return { prisma, tx };
  }

  it('prevents overselling when atomic inventory update returns count 0', async () => {
    const { prisma, tx } = createMockPrisma();
    tx.productVariant.findUnique.mockResolvedValue({
      id: 'var-1',
      productId: 'prod-1',
      sku: 'AZ-01',
      size: 'M',
      color: 'Ivory',
      priceOverride: null,
      product: {
        id: 'prod-1',
        name: 'Ivory Silk Dress',
        basePrice: 12000,
        salePrice: null,
        isPublished: true,
        images: [{ url: 'http://localhost:4000/catalog/women-ivory-dress.png' }],
      },
      inventory: { id: 'inv-1', quantity: 1 },
    });
    tx.inventory.updateMany.mockResolvedValue({ count: 0 });

    const service = new OrdersService(prisma as never);

    await expect(
      service.createOrder('user-1', {
        paymentMethod: PaymentMethod.COD,
        shippingAddress: {
          fullName: 'Ananya',
          phone: '9820144512',
          line1: 'Pali Hill',
          city: 'Mumbai',
          state: 'MH',
          postalCode: '400050',
        },
        items: [{ variantId: 'var-1', quantity: 2 }],
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('calculates percentage coupon discounts capped at maxDiscount', async () => {
    const { prisma, tx } = createMockPrisma();
    tx.coupon.findUnique.mockResolvedValue({
      id: 'coup-1',
      code: 'BOUTIQUE10',
      description: '10% off',
      type: CouponType.PERCENTAGE,
      value: 10,
      minOrderAmount: 5000,
      maxDiscount: 2000,
      usageLimit: 100,
      usedCount: 2,
      isActive: true,
      startsAt: null,
      expiresAt: null,
    });

    const service = new OrdersService(prisma as never);
    const result = await service.previewCoupon('boutique10', 30000);

    expect(result.code).toBe('BOUTIQUE10');
    expect(result.discountAmount).toBe(2000);
  });
});
