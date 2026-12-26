import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { getEffectivePrice } from '@aziyah/shared';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async getOrCreateCart(userId?: string, sessionToken?: string) {
    if (!userId && !sessionToken) {
      throw new BadRequestException('Provide authentication or x-cart-session header');
    }

    let cart = await this.prisma.cart.findFirst({
      where: userId ? { userId } : { sessionToken },
      include: this.cartInclude,
    });

    if (!cart) {
      cart = await this.prisma.cart.create({
        data: userId ? { userId } : { sessionToken },
        include: this.cartInclude,
      });
    }

    return this.formatCart(cart);
  }

  async addItem(variantId: string, quantity: number, userId?: string, sessionToken?: string) {
    const variant = await this.prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { inventory: true, product: true },
    });
    if (!variant || !variant.product.isPublished) {
      throw new NotFoundException('Product variant not found');
    }

    const availableStock = variant.inventory?.quantity ?? 0;
    const cartModel = await this.findOrCreateRawCart(userId, sessionToken);

    const existingItem = await this.prisma.cartItem.findUnique({
      where: { cartId_variantId: { cartId: cartModel.id, variantId } },
    });

    const newQuantity = (existingItem?.quantity ?? 0) + quantity;
    if (newQuantity > availableStock) {
      throw new BadRequestException(
        `Only ${availableStock} unit(s) available for ${variant.product.name} (${variant.size}/${variant.color})`,
      );
    }

    if (existingItem) {
      await this.prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newQuantity },
      });
    } else {
      await this.prisma.cartItem.create({
        data: {
          cartId: cartModel.id,
          variantId,
          quantity,
        },
      });
    }

    return this.getOrCreateCart(userId, sessionToken);
  }

  async updateItem(itemId: string, quantity: number, userId?: string, sessionToken?: string) {
    const cartModel = await this.findOrCreateRawCart(userId, sessionToken);
    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cartModel.id },
      include: { variant: { include: { inventory: true, product: true } } },
    });
    if (!item) throw new NotFoundException('Cart item not found');

    const availableStock = item.variant.inventory?.quantity ?? 0;
    if (quantity > availableStock) {
      throw new BadRequestException(
        `Only ${availableStock} unit(s) available for ${item.variant.product.name}`,
      );
    }

    await this.prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity },
    });

    return this.getOrCreateCart(userId, sessionToken);
  }

  async removeItem(itemId: string, userId?: string, sessionToken?: string) {
    const cartModel = await this.findOrCreateRawCart(userId, sessionToken);
    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cartModel.id },
    });
    if (!item) throw new NotFoundException('Cart item not found');

    await this.prisma.cartItem.delete({ where: { id: itemId } });
    return this.getOrCreateCart(userId, sessionToken);
  }

  async clearCart(userId?: string, sessionToken?: string) {
    const cartModel = await this.findOrCreateRawCart(userId, sessionToken);
    await this.prisma.cartItem.deleteMany({ where: { cartId: cartModel.id } });
    return this.getOrCreateCart(userId, sessionToken);
  }

  async mergeGuestCart(userId: string, sessionToken: string) {
    if (!sessionToken) return this.getOrCreateCart(userId);
    const guestCart = await this.prisma.cart.findUnique({
      where: { sessionToken },
      include: { items: { include: { variant: { include: { inventory: true } } } } },
    });
    if (!guestCart || guestCart.items.length === 0) {
      return this.getOrCreateCart(userId);
    }

    const userCart = await this.findOrCreateRawCart(userId);
    for (const item of guestCart.items) {
      const stock = item.variant.inventory?.quantity ?? 0;
      if (stock <= 0) continue;
      const existing = await this.prisma.cartItem.findUnique({
        where: { cartId_variantId: { cartId: userCart.id, variantId: item.variantId } },
      });
      const desired = Math.min(stock, (existing?.quantity ?? 0) + item.quantity);
      if (existing) {
        await this.prisma.cartItem.update({ where: { id: existing.id }, data: { quantity: desired } });
      } else {
        await this.prisma.cartItem.create({
          data: { cartId: userCart.id, variantId: item.variantId, quantity: desired },
        });
      }
    }

    await this.prisma.cart.delete({ where: { id: guestCart.id } });
    return this.getOrCreateCart(userId);
  }

  private async findOrCreateRawCart(userId?: string, sessionToken?: string) {
    if (!userId && !sessionToken) {
      throw new BadRequestException('Provide authentication or x-cart-session header');
    }
    const existing = await this.prisma.cart.findFirst({
      where: userId ? { userId } : { sessionToken },
    });
    if (existing) return existing;
    return this.prisma.cart.create({ data: userId ? { userId } : { sessionToken } });
  }

  private readonly cartInclude = {
    items: {
      orderBy: { createdAt: 'asc' as const },
      include: {
        variant: {
          include: {
            inventory: true,
            product: {
              include: {
                images: { orderBy: { sortOrder: 'asc' as const } },
              },
            },
          },
        },
      },
    },
  };

  private formatCart(cart: Awaited<ReturnType<typeof this.prisma.cart.findFirst>> & {
    items: Array<{
      id: string;
      quantity: number;
      variant: {
        id: string;
        sku: string;
        size: string;
        color: string;
        colorHex: string | null;
        material: string | null;
        priceOverride: unknown;
        inventory: { quantity: number; lowStockThreshold: number } | null;
        product: {
          id: string;
          name: string;
          slug: string;
          basePrice: unknown;
          salePrice: unknown;
          images: Array<{
            id: string;
            url: string;
            altText: string | null;
            isPrimary: boolean;
            sortOrder: number;
          }>;
        };
      };
    }>;
  }) {
    const items = cart.items.map((item) => {
      const basePrice = Number(item.variant.product.basePrice);
      const salePrice =
        item.variant.product.salePrice !== null ? Number(item.variant.product.salePrice) : null;
      const override =
        item.variant.priceOverride !== null ? Number(item.variant.priceOverride) : null;
      const unitPrice = getEffectivePrice(basePrice, salePrice, override);
      const lineTotal = unitPrice * item.quantity;

      return {
        id: item.id,
        quantity: item.quantity,
        unitPrice,
        lineTotal,
        variant: {
          id: item.variant.id,
          sku: item.variant.sku,
          size: item.variant.size,
          color: item.variant.color,
          colorHex: item.variant.colorHex,
          material: item.variant.material,
          priceOverride: override,
          stock: item.variant.inventory?.quantity ?? 0,
          lowStockThreshold: item.variant.inventory?.lowStockThreshold ?? 5,
          product: {
            id: item.variant.product.id,
            name: item.variant.product.name,
            slug: item.variant.product.slug,
            basePrice,
            salePrice,
            images: item.variant.product.images,
          },
        },
      };
    });

    const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
    const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

    return {
      id: cart.id,
      items,
      subtotal,
      itemCount,
    };
  }
}
