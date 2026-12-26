import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { slugify } from '@aziyah/shared';
import {
  BookingStatus,
  NotificationType,
  OrderStatus,
  PaymentStatus,
  Prisma,
  RoleName,
  ShipmentStatus,
  StockMovementType,
} from '@prisma/client';
import { AuthenticatedUser } from '../../common/decorators/auth.decorators';
import { PrismaService } from '../../prisma/prisma.service';
import { OrdersService, serializeOrder } from '../orders/orders.service';
import { serializeProduct } from '../products/products.service';
import {
  AdjustInventoryDto,
  AdminBannerDto,
  AdminCategoryDto,
  AdminCouponDto,
  CreateProductDto,
  UpdateBookingDto,
  UpdateCustomerDto,
  UpdateOrderStatusDto,
  UpdateProductDto,
} from './dto/admin.dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ordersService: OrdersService,
  ) {}

  private async logAudit(
    actor: AuthenticatedUser,
    action: string,
    entityType: string,
    entityId?: string,
    details?: unknown,
  ) {
    await this.prisma.auditLog.create({
      data: {
        actorUserId: actor.id,
        actorEmail: actor.email,
        action,
        entityType,
        entityId,
        details: details as Prisma.InputJsonValue,
      },
    });
  }

  // ==================== DASHBOARD ====================
  async getDashboard() {
    const [
      revenueAgg,
      totalOrders,
      pendingOrders,
      totalCustomers,
      totalProducts,
      inventories,
      recentOrders,
      orderItems,
    ] = await Promise.all([
      this.prisma.order.aggregate({
        where: { status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] } },
        _sum: { totalAmount: true },
      }),
      this.prisma.order.count(),
      this.prisma.order.count({
        where: { status: { in: [OrderStatus.PENDING, OrderStatus.CONFIRMED] } },
      }),
      this.prisma.user.count({ where: { role: { name: RoleName.CUSTOMER } } }),
      this.prisma.product.count(),
      this.prisma.inventory.findMany({
        include: {
          variant: {
            include: { product: { select: { id: true, name: true } } },
          },
        },
        orderBy: { quantity: 'asc' },
      }),
      this.prisma.order.findMany({
        include: { items: true, payment: true, shipment: true },
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
      this.prisma.orderItem.findMany({
        where: { order: { status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] } } },
        select: {
          productId: true,
          productName: true,
          quantity: true,
          totalPrice: true,
          imageUrl: true,
          product: { select: { slug: true } },
        },
      }),
    ]);

    const lowStockProducts = inventories
      .filter((inv) => inv.quantity <= inv.lowStockThreshold)
      .map((inv) => ({
        variantId: inv.variantId,
        productId: inv.variant.product.id,
        productName: inv.variant.product.name,
        sku: inv.variant.sku,
        size: inv.variant.size,
        color: inv.variant.color,
        stock: inv.quantity,
        threshold: inv.lowStockThreshold,
      }));

    // Best-selling products aggregation
    const productSales = new Map<
      string,
      { productId: string; name: string; slug: string; unitsSold: number; revenue: number; imageUrl?: string | null }
    >();
    for (const item of orderItems) {
      const prev = productSales.get(item.productId) ?? {
        productId: item.productId,
        name: item.productName,
        slug: item.product.slug,
        unitsSold: 0,
        revenue: 0,
        imageUrl: item.imageUrl,
      };
      prev.unitsSold += item.quantity;
      prev.revenue += Number(item.totalPrice);
      productSales.set(item.productId, prev);
    }
    const bestSellingProducts = Array.from(productSales.values())
      .sort((a, b) => b.unitsSold - a.unitsSold)
      .slice(0, 5);

    // 7-day revenue series
    const allOrdersForChart = await this.prisma.order.findMany({
      where: {
        status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] },
        createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
      },
      select: { createdAt: true, totalAmount: true },
      orderBy: { createdAt: 'asc' },
    });

    const dailyMap = new Map<string, { revenue: number; orders: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, { revenue: 0, orders: 0 });
    }
    for (const o of allOrdersForChart) {
      const key = o.createdAt.toISOString().slice(0, 10);
      const existing = dailyMap.get(key) ?? { revenue: 0, orders: 0 };
      existing.revenue += Number(o.totalAmount);
      existing.orders += 1;
      dailyMap.set(key, existing);
    }

    const revenueSeries = Array.from(dailyMap.entries()).map(([date, val]) => ({
      date,
      revenue: val.revenue,
      orders: val.orders,
    }));

    return {
      kpis: {
        totalRevenue: Number(revenueAgg._sum.totalAmount ?? 0),
        totalOrders,
        totalCustomers,
        totalProducts,
        pendingOrders,
        lowStockCount: lowStockProducts.length,
      },
      revenueSeries,
      bestSellingProducts,
      lowStockProducts,
      recentOrders: recentOrders.map(serializeOrder),
    };
  }

  // ==================== PRODUCTS ====================
  async listProducts() {
    const products = await this.prisma.product.findMany({
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
            parent: { select: { id: true, name: true, slug: true } },
          },
        },
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { include: { inventory: true }, orderBy: { createdAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return products.map(serializeProduct);
  }

  async createProduct(actor: AuthenticatedUser, dto: CreateProductDto) {
    const baseSlug = slugify(dto.slug || dto.name);
    const existingSlug = await this.prisma.product.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const product = await this.prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          name: dto.name.trim(),
          slug,
          shortDescription: dto.shortDescription?.trim(),
          description: dto.description.trim(),
          basePrice: dto.basePrice,
          salePrice: dto.salePrice ?? null,
          categoryId: dto.categoryId,
          material: dto.material?.trim(),
          careInstructions: dto.careInstructions?.trim(),
          collectionTag: dto.collectionTag?.trim(),
          isNewArrival: dto.isNewArrival ?? false,
          isTrending: dto.isTrending ?? false,
          isBestSeller: dto.isBestSeller ?? false,
          isFeatured: dto.isFeatured ?? false,
          isPublished: dto.isPublished ?? true,
          translations: dto.translations as Prisma.InputJsonValue,
          images: {
            create: (dto.images ?? []).map((img, idx) => ({
              url: img.url,
              altText: img.altText || dto.name,
              isPrimary: img.isPrimary ?? idx === 0,
              sortOrder: idx,
            })),
          },
          variants: {
            create: dto.variants.map((v) => ({
              sku: v.sku.trim(),
              size: v.size.trim(),
              color: v.color.trim(),
              colorHex: v.colorHex,
              material: v.material ?? dto.material,
              priceOverride: v.priceOverride ?? null,
              inventory: {
                create: {
                  quantity: v.stock,
                  lowStockThreshold: v.lowStockThreshold ?? 5,
                },
              },
            })),
          },
        },
        include: {
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
              parent: { select: { id: true, name: true, slug: true } },
            },
          },
          images: { orderBy: { sortOrder: 'asc' } },
          variants: { include: { inventory: true } },
        },
      });
      return created;
    });

    await this.logAudit(actor, 'CREATE_PRODUCT', 'Product', product.id, { name: product.name });
    return serializeProduct(product);
  }

  async updateProduct(actor: AuthenticatedUser, id: string, dto: UpdateProductDto) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Product not found');

    const updated = await this.prisma.$transaction(async (tx) => {
      if (dto.images) {
        await tx.productImage.deleteMany({ where: { productId: id } });
        await tx.productImage.createMany({
          data: dto.images.map((img, idx) => ({
            productId: id,
            url: img.url,
            altText: img.altText || dto.name || existing.name,
            isPrimary: img.isPrimary ?? idx === 0,
            sortOrder: idx,
          })),
        });
      }

      if (dto.variants) {
        for (const v of dto.variants) {
          if (v.id) {
            await tx.productVariant.update({
              where: { id: v.id },
              data: {
                sku: v.sku.trim(),
                size: v.size.trim(),
                color: v.color.trim(),
                colorHex: v.colorHex,
                material: v.material,
                priceOverride: v.priceOverride ?? null,
                inventory: {
                  upsert: {
                    create: { quantity: v.stock, lowStockThreshold: v.lowStockThreshold ?? 5 },
                    update: { quantity: v.stock, lowStockThreshold: v.lowStockThreshold ?? 5 },
                  },
                },
              },
            });
          } else {
            await tx.productVariant.create({
              data: {
                productId: id,
                sku: v.sku.trim(),
                size: v.size.trim(),
                color: v.color.trim(),
                colorHex: v.colorHex,
                material: v.material,
                priceOverride: v.priceOverride ?? null,
                inventory: {
                  create: { quantity: v.stock, lowStockThreshold: v.lowStockThreshold ?? 5 },
                },
              },
            });
          }
        }
      }

      return tx.product.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.shortDescription !== undefined ? { shortDescription: dto.shortDescription } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.basePrice !== undefined ? { basePrice: dto.basePrice } : {}),
          ...(dto.salePrice !== undefined ? { salePrice: dto.salePrice } : {}),
          ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
          ...(dto.material !== undefined ? { material: dto.material } : {}),
          ...(dto.careInstructions !== undefined ? { careInstructions: dto.careInstructions } : {}),
          ...(dto.collectionTag !== undefined ? { collectionTag: dto.collectionTag } : {}),
          ...(dto.isNewArrival !== undefined ? { isNewArrival: dto.isNewArrival } : {}),
          ...(dto.isTrending !== undefined ? { isTrending: dto.isTrending } : {}),
          ...(dto.isBestSeller !== undefined ? { isBestSeller: dto.isBestSeller } : {}),
          ...(dto.isFeatured !== undefined ? { isFeatured: dto.isFeatured } : {}),
          ...(dto.isPublished !== undefined ? { isPublished: dto.isPublished } : {}),
          ...(dto.translations !== undefined
            ? { translations: dto.translations as Prisma.InputJsonValue }
            : {}),
        },
        include: {
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
              parent: { select: { id: true, name: true, slug: true } },
            },
          },
          images: { orderBy: { sortOrder: 'asc' } },
          variants: { include: { inventory: true } },
        },
      });
    });

    await this.logAudit(actor, 'UPDATE_PRODUCT', 'Product', id, { name: updated.name });
    return serializeProduct(updated);
  }

  async deleteProduct(actor: AuthenticatedUser, id: string) {
    const orderItemCount = await this.prisma.orderItem.count({ where: { productId: id } });
    if (orderItemCount > 0) {
      await this.prisma.product.update({ where: { id }, data: { isPublished: false } });
      await this.logAudit(actor, 'UNPUBLISH_PRODUCT', 'Product', id, { reason: 'Referenced in orders' });
      return { deleted: false, unpublished: true };
    }
    await this.prisma.product.delete({ where: { id } });
    await this.logAudit(actor, 'DELETE_PRODUCT', 'Product', id);
    return { deleted: true };
  }

  // ==================== CATEGORIES ====================
  async listCategories() {
    return this.prisma.category.findMany({
      where: { parentId: null },
      orderBy: { sortOrder: 'asc' },
      include: {
        children: {
          orderBy: { sortOrder: 'asc' },
          include: { _count: { select: { products: true } } },
        },
        _count: { select: { products: true } },
      },
    });
  }

  async createCategory(actor: AuthenticatedUser, dto: AdminCategoryDto) {
    const slug = slugify(dto.slug || dto.name);
    const created = await this.prisma.category.create({
      data: {
        name: dto.name.trim(),
        slug,
        description: dto.description?.trim(),
        imageUrl: dto.imageUrl?.trim(),
        parentId: dto.parentId ?? null,
        sortOrder: dto.sortOrder ?? 0,
        isActive: dto.isActive ?? true,
      },
    });
    await this.logAudit(actor, 'CREATE_CATEGORY', 'Category', created.id, { name: created.name });
    return created;
  }

  async updateCategory(actor: AuthenticatedUser, id: string, dto: Partial<AdminCategoryDto>) {
    const updated = await this.prisma.category.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.slug !== undefined ? { slug: slugify(dto.slug) } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.imageUrl !== undefined ? { imageUrl: dto.imageUrl } : {}),
        ...(dto.parentId !== undefined ? { parentId: dto.parentId } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
    await this.logAudit(actor, 'UPDATE_CATEGORY', 'Category', id);
    return updated;
  }

  async deleteCategory(actor: AuthenticatedUser, id: string) {
    const productsCount = await this.prisma.product.count({ where: { categoryId: id } });
    if (productsCount > 0) {
      throw new BadRequestException('Cannot delete a category that still has products assigned');
    }
    await this.prisma.category.delete({ where: { id } });
    await this.logAudit(actor, 'DELETE_CATEGORY', 'Category', id);
    return { deleted: true };
  }

  // ==================== ORDERS ====================
  async listOrders(status?: OrderStatus) {
    const orders = await this.prisma.order.findMany({
      where: status ? { status } : undefined,
      include: {
        items: true,
        payment: true,
        shipment: true,
        user: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return orders.map((o) => ({
      ...serializeOrder(o),
      customer: o.user,
    }));
  }

  async updateOrderStatus(actor: AuthenticatedUser, orderId: string, dto: UpdateOrderStatusDto) {
    const updated = await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true, payment: true, shipment: true },
      });
      if (!order) throw new NotFoundException('Order not found');

      const isTransitionToCancelledOrRefunded =
        (dto.status === OrderStatus.CANCELLED || dto.status === OrderStatus.REFUNDED) &&
        order.status !== OrderStatus.CANCELLED &&
        order.status !== OrderStatus.REFUNDED;

      if (isTransitionToCancelledOrRefunded) {
        await this.ordersService.restoreStockForOrder(
          tx,
          order.id,
          order.orderNumber,
          order.items,
          actor.id,
        );
      }

      const nextShipmentStatus =
        dto.shipmentStatus ??
        (dto.status === OrderStatus.PROCESSING
          ? ShipmentStatus.PACKED
          : dto.status === OrderStatus.SHIPPED
            ? ShipmentStatus.IN_TRANSIT
            : dto.status === OrderStatus.DELIVERED
              ? ShipmentStatus.DELIVERED
              : isTransitionToCancelledOrRefunded
                ? ShipmentStatus.CANCELLED
                : undefined);

      const nextPaymentStatus =
        dto.paymentStatus ??
        (dto.status === OrderStatus.REFUNDED
          ? PaymentStatus.REFUNDED
          : dto.status === OrderStatus.DELIVERED && order.paymentStatus === PaymentStatus.PENDING
            ? PaymentStatus.PAID
            : undefined);

      const res = await tx.order.update({
        where: { id: orderId },
        data: {
          status: dto.status,
          ...(nextPaymentStatus ? { paymentStatus: nextPaymentStatus } : {}),
          ...(dto.cancelledReason ? { cancelledReason: dto.cancelledReason } : {}),
          payment: nextPaymentStatus
            ? {
                update: {
                  status: nextPaymentStatus,
                  ...(nextPaymentStatus === PaymentStatus.PAID ? { paidAt: new Date() } : {}),
                  ...(nextPaymentStatus === PaymentStatus.REFUNDED ? { refundedAt: new Date() } : {}),
                },
              }
            : undefined,
          shipment: order.shipment
            ? {
                update: {
                  ...(nextShipmentStatus ? { status: nextShipmentStatus } : {}),
                  ...(dto.carrier ? { carrier: dto.carrier } : {}),
                  ...(dto.trackingNumber ? { trackingNumber: dto.trackingNumber } : {}),
                  ...(dto.status === OrderStatus.SHIPPED ? { shippedAt: new Date() } : {}),
                  ...(dto.status === OrderStatus.DELIVERED ? { deliveredAt: new Date() } : {}),
                },
              }
            : undefined,
        },
        include: { items: true, payment: true, shipment: true },
      });

      await tx.notification.create({
        data: {
          userId: order.userId,
          type: NotificationType.ORDER,
          title: `Order ${order.orderNumber} — ${dto.status}`,
          message: dto.trackingNumber
            ? `Your order is ${dto.status.toLowerCase()}. Tracking: ${dto.trackingNumber}`
            : `Your Boutique Moments order status updated to ${dto.status}.`,
          linkUrl: `/orders/${order.id}`,
        },
      });

      return res;
    });

    await this.logAudit(actor, 'UPDATE_ORDER_STATUS', 'Order', orderId, { status: dto.status });
    return serializeOrder(updated);
  }

  async getOrderInvoice(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        payment: true,
        shipment: true,
        user: { select: { firstName: true, lastName: true, email: true, phone: true } },
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    const storeSetting = await this.prisma.storeSetting.findUnique({ where: { key: 'store_info' } });
    return {
      invoiceNumber: `INV-${order.orderNumber}`,
      issuedAt: new Date().toISOString(),
      seller: storeSetting?.value ?? {
        brandName: 'Aziyah Boutique',
        collectionTagline: 'Boutique Moments',
        address: '14 Kala Ghoda Heritage Lane, Fort, Mumbai 400001',
      },
      customer: order.user,
      order: serializeOrder(order),
    };
  }

  // ==================== INVENTORY ====================
  async listInventory() {
    const rows = await this.prisma.inventory.findMany({
      include: {
        variant: {
          include: {
            product: {
              select: { id: true, name: true, slug: true, isPublished: true },
            },
          },
        },
      },
      orderBy: { quantity: 'asc' },
    });

    return rows.map((r) => ({
      id: r.id,
      variantId: r.variantId,
      sku: r.variant.sku,
      size: r.variant.size,
      color: r.variant.color,
      productId: r.variant.product.id,
      productName: r.variant.product.name,
      isPublished: r.variant.product.isPublished,
      quantity: r.quantity,
      reservedQuantity: r.reservedQuantity,
      lowStockThreshold: r.lowStockThreshold,
      isLowStock: r.quantity <= r.lowStockThreshold,
      updatedAt: r.updatedAt.toISOString(),
    }));
  }

  async adjustInventory(actor: AuthenticatedUser, dto: AdjustInventoryDto) {
    const result = await this.prisma.$transaction(async (tx) => {
      const inv = await tx.inventory.findUnique({ where: { variantId: dto.variantId } });
      if (!inv) throw new NotFoundException('Inventory record not found for variant');

      const newStock = inv.quantity + dto.quantityDelta;
      if (newStock < 0) {
        throw new BadRequestException('Adjustment would result in negative stock');
      }

      const updated = await tx.inventory.update({
        where: { id: inv.id },
        data: { quantity: newStock },
      });

      await tx.stockMovement.create({
        data: {
          inventoryId: inv.id,
          variantId: dto.variantId,
          type: dto.type,
          quantityDelta: dto.quantityDelta,
          previousStock: inv.quantity,
          newStock,
          reason: dto.reason || 'Admin manual adjustment',
          createdByUserId: actor.id,
        },
      });

      return updated;
    });

    await this.logAudit(actor, 'ADJUST_INVENTORY', 'Inventory', result.id, dto);
    return result;
  }

  async listStockMovements() {
    const movements = await this.prisma.stockMovement.findMany({
      include: {
        variant: {
          select: {
            id: true,
            sku: true,
            size: true,
            color: true,
            product: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return movements.map((m) => ({
      ...m,
      createdAt: m.createdAt.toISOString(),
    }));
  }

  // ==================== CUSTOMERS & TEAM ====================
  async listCustomers() {
    const users = await this.prisma.user.findMany({
      include: {
        role: true,
        _count: { select: { orders: true } },
        orders: {
          where: { status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] } },
          select: { totalAmount: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return users.map((u) => ({
      id: u.id,
      email: u.email,
      firstName: u.firstName,
      lastName: u.lastName,
      phone: u.phone,
      role: u.role.name,
      segment: u.segment,
      isActive: u.isActive,
      orderCount: u._count.orders,
      totalSpent: u.orders.reduce((sum, o) => sum + Number(o.totalAmount), 0),
      createdAt: u.createdAt.toISOString(),
    }));
  }

  async getCustomerDetails(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        role: true,
        addresses: true,
        orders: {
          include: { items: true, payment: true, shipment: true },
          orderBy: { createdAt: 'desc' },
        },
        bookings: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      role: user.role.name,
      segment: user.segment,
      isActive: user.isActive,
      createdAt: user.createdAt.toISOString(),
      addresses: user.addresses,
      orders: user.orders.map(serializeOrder),
      bookings: user.bookings,
    };
  }

  async updateCustomer(actor: AuthenticatedUser, id: string, dto: UpdateCustomerDto) {
    let roleId: string | undefined;
    if (dto.role) {
      const role = await this.prisma.role.findUnique({ where: { name: dto.role } });
      if (!role) throw new NotFoundException('Role not found');
      roleId = role.id;
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.segment !== undefined ? { segment: dto.segment } : {}),
        ...(roleId ? { roleId } : {}),
      },
      include: { role: true },
    });

    await this.logAudit(actor, 'UPDATE_USER', 'User', id, dto);
    return {
      id: updated.id,
      email: updated.email,
      role: updated.role.name,
      segment: updated.segment,
      isActive: updated.isActive,
    };
  }

  // ==================== BOOKINGS ====================
  async listBookings() {
    return this.prisma.booking.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async updateBooking(actor: AuthenticatedUser, id: string, dto: UpdateBookingDto) {
    const existing = await this.prisma.booking.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Booking not found');

    const updated = await this.prisma.booking.update({
      where: { id },
      data: {
        status: dto.status,
        ...(dto.assignedDate ? { assignedDate: new Date(dto.assignedDate) } : {}),
        ...(dto.adminNotes !== undefined ? { adminNotes: dto.adminNotes } : {}),
      },
    });

    if (existing.userId) {
      await this.prisma.notification.create({
        data: {
          userId: existing.userId,
          type: NotificationType.BOOKING,
          title: `Appointment ${existing.bookingNumber} ${dto.status}`,
          message:
            dto.status === BookingStatus.CONFIRMED
              ? 'Your bespoke Atelier styling appointment is confirmed.'
              : `Your appointment request status changed to ${dto.status}.`,
          linkUrl: '/appointments',
        },
      });
    }

    await this.logAudit(actor, 'UPDATE_BOOKING', 'Booking', id, dto);
    return updated;
  }

  // ==================== MARKETING ====================
  listCoupons() {
    return this.prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async createCoupon(actor: AuthenticatedUser, dto: AdminCouponDto) {
    const coupon = await this.prisma.coupon.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        description: dto.description,
        type: dto.type,
        value: dto.value,
        minOrderAmount: dto.minOrderAmount ?? null,
        maxDiscount: dto.maxDiscount ?? null,
        usageLimit: dto.usageLimit ?? null,
        isActive: dto.isActive ?? true,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      },
    });
    await this.logAudit(actor, 'CREATE_COUPON', 'Coupon', coupon.id, { code: coupon.code });
    return coupon;
  }

  async updateCoupon(actor: AuthenticatedUser, id: string, dto: Partial<AdminCouponDto>) {
    const updated = await this.prisma.coupon.update({
      where: { id },
      data: {
        ...(dto.code ? { code: dto.code.trim().toUpperCase() } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.type ? { type: dto.type } : {}),
        ...(dto.value !== undefined ? { value: dto.value } : {}),
        ...(dto.minOrderAmount !== undefined ? { minOrderAmount: dto.minOrderAmount } : {}),
        ...(dto.maxDiscount !== undefined ? { maxDiscount: dto.maxDiscount } : {}),
        ...(dto.usageLimit !== undefined ? { usageLimit: dto.usageLimit } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.expiresAt !== undefined
          ? { expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null }
          : {}),
      },
    });
    await this.logAudit(actor, 'UPDATE_COUPON', 'Coupon', id);
    return updated;
  }

  async deleteCoupon(actor: AuthenticatedUser, id: string) {
    await this.prisma.coupon.delete({ where: { id } });
    await this.logAudit(actor, 'DELETE_COUPON', 'Coupon', id);
    return { deleted: true };
  }

  listBanners() {
    return this.prisma.banner.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  async createBanner(actor: AuthenticatedUser, dto: AdminBannerDto) {
    const banner = await this.prisma.banner.create({
      data: {
        title: dto.title,
        subtitle: dto.subtitle,
        imageUrl: dto.imageUrl,
        ctaLabel: dto.ctaLabel,
        ctaUrl: dto.ctaUrl,
        placement: dto.placement || 'HOME_HERO',
        isActive: dto.isActive ?? true,
        sortOrder: dto.sortOrder ?? 0,
      },
    });
    await this.logAudit(actor, 'CREATE_BANNER', 'Banner', banner.id);
    return banner;
  }

  async updateBanner(actor: AuthenticatedUser, id: string, dto: Partial<AdminBannerDto>) {
    const updated = await this.prisma.banner.update({ where: { id }, data: dto });
    await this.logAudit(actor, 'UPDATE_BANNER', 'Banner', id);
    return updated;
  }

  async deleteBanner(actor: AuthenticatedUser, id: string) {
    await this.prisma.banner.delete({ where: { id } });
    await this.logAudit(actor, 'DELETE_BANNER', 'Banner', id);
    return { deleted: true };
  }

  listNewsletterSubscribers() {
    return this.prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: 'desc' } });
  }

  // ==================== BUSINESS INTELLIGENCE ====================
  async getAnalytics() {
    const [orders, categories, customersWithOrders] = await Promise.all([
      this.prisma.order.findMany({
        include: { items: { include: { product: { include: { category: { include: { parent: true } } } } } } },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.category.findMany({ where: { parentId: null } }),
      this.prisma.user.findMany({
        where: { role: { name: RoleName.CUSTOMER } },
        select: { id: true, _count: { select: { orders: true } } },
      }),
    ]);

    const totalOrders = orders.length;
    const cancelledOrders = orders.filter(
      (o) => o.status === OrderStatus.CANCELLED || o.status === OrderStatus.REFUNDED,
    ).length;
    const validOrders = orders.filter(
      (o) => o.status !== OrderStatus.CANCELLED && o.status !== OrderStatus.REFUNDED,
    );

    const totalRevenue = validOrders.reduce((s, o) => s + Number(o.totalAmount), 0);
    const averageOrderValue = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;

    // Monthly revenue breakdown
    const monthlyMap = new Map<string, { month: string; revenue: number; orders: number }>();
    for (const o of validOrders) {
      const month = o.createdAt.toISOString().slice(0, 7);
      const entry = monthlyMap.get(month) ?? { month, revenue: 0, orders: 0 };
      entry.revenue += Number(o.totalAmount);
      entry.orders += 1;
      monthlyMap.set(month, entry);
    }

    // Category performance
    const categoryPerf = new Map<string, { category: string; revenue: number; units: number }>();
    for (const c of categories) {
      categoryPerf.set(c.name, { category: c.name, revenue: 0, units: 0 });
    }
    for (const o of validOrders) {
      for (const item of o.items) {
        const topName = item.product.category.parent?.name || item.product.category.name;
        const entry = categoryPerf.get(topName) ?? { category: topName, revenue: 0, units: 0 };
        entry.revenue += Number(item.totalPrice);
        entry.units += item.quantity;
        categoryPerf.set(topName, entry);
      }
    }

    const totalCustomers = customersWithOrders.length;
    const repeatCustomers = customersWithOrders.filter((c) => c._count.orders > 1).length;

    return {
      summary: {
        totalRevenue,
        totalOrders,
        validOrderCount: validOrders.length,
        cancelledOrderCount: cancelledOrders,
        cancellationRate: totalOrders > 0 ? Number(((cancelledOrders / totalOrders) * 100).toFixed(1)) : 0,
        averageOrderValue,
        retentionRate:
          totalCustomers > 0 ? Number(((repeatCustomers / totalCustomers) * 100).toFixed(1)) : 0,
      },
      monthlyRevenue: Array.from(monthlyMap.values()),
      categoryPerformance: Array.from(categoryPerf.values()),
    };
  }

  // ==================== SETTINGS & AUDIT ====================
  async getSettings() {
    const rows = await this.prisma.storeSetting.findMany();
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }

  async updateSetting(actor: AuthenticatedUser, key: string, value: Record<string, unknown>) {
    const updated = await this.prisma.storeSetting.upsert({
      where: { key },
      update: { value: value as Prisma.InputJsonValue },
      create: { key, value: value as Prisma.InputJsonValue },
    });
    await this.logAudit(actor, 'UPDATE_SETTING', 'StoreSetting', updated.id, { key });
    return updated;
  }

  listAuditLogs() {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 60,
    });
  }

  // ==================== REVIEWS & NOTIFICATIONS ====================
  async listReviews() {
    const reviews = await this.prisma.review.findMany({
      include: {
        user: { select: { firstName: true, lastName: true } },
        product: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return reviews.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
  }

  async moderateReview(actor: AuthenticatedUser, id: string, isApproved: boolean) {
    const updated = await this.prisma.review.update({
      where: { id },
      data: { isApproved },
    });
    const stats = await this.prisma.review.aggregate({
      where: { productId: updated.productId, isApproved: true },
      _avg: { rating: true },
      _count: true,
    });
    await this.prisma.product.update({
      where: { id: updated.productId },
      data: {
        ratingAverage: stats._avg.rating ?? 0,
        reviewCount: stats._count,
      },
    });
    await this.logAudit(actor, 'MODERATE_REVIEW', 'Review', id, { isApproved });
    return updated;
  }

  async listAllNotifications() {
    return this.prisma.notification.findMany({
      include: { user: { select: { email: true, firstName: true, lastName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async broadcastNotification(
    actor: AuthenticatedUser,
    payload: { title: string; message: string; type?: NotificationType; linkUrl?: string },
  ) {
    const users = await this.prisma.user.findMany({
      where: { isActive: true },
      select: { id: true },
    });
    if (users.length > 0) {
      await this.prisma.notification.createMany({
        data: users.map((u) => ({
          userId: u.id,
          type: payload.type || NotificationType.PROMO,
          title: payload.title,
          message: payload.message,
          linkUrl: payload.linkUrl || '/new-arrivals',
        })),
      });
    }
    await this.logAudit(actor, 'BROADCAST_NOTIFICATION', 'Notification', undefined, {
      count: users.length,
      title: payload.title,
    });
    return { sentCount: users.length };
  }
}
