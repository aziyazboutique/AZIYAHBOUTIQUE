import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ProductQueryDto } from './dto/products.dto';

export function serializeProduct(product: {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string;
  basePrice: Prisma.Decimal;
  salePrice: Prisma.Decimal | null;
  material: string | null;
  careInstructions: string | null;
  collectionTag: string | null;
  isNewArrival: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  isFeatured: boolean;
  isPublished: boolean;
  ratingAverage: Prisma.Decimal;
  reviewCount: number;
  translations?: Prisma.JsonValue | null;
  createdAt: Date;
  category: {
    id: string;
    name: string;
    slug: string;
    translations?: Prisma.JsonValue | null;
    parent?: { id: string; name: string; slug: string; translations?: Prisma.JsonValue | null } | null;
  };
  images: Array<{
    id: string;
    url: string;
    altText: string | null;
    isPrimary: boolean;
    sortOrder: number;
  }>;
  variants: Array<{
    id: string;
    sku: string;
    size: string;
    color: string;
    colorHex: string | null;
    material: string | null;
    priceOverride: Prisma.Decimal | null;
    inventory: { quantity: number; lowStockThreshold: number } | null;
  }>;
}) {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    shortDescription: product.shortDescription,
    description: product.description,
    basePrice: Number(product.basePrice),
    salePrice: product.salePrice !== null ? Number(product.salePrice) : null,
    material: product.material,
    careInstructions: product.careInstructions,
    collectionTag: product.collectionTag,
    isNewArrival: product.isNewArrival,
    isTrending: product.isTrending,
    isBestSeller: product.isBestSeller,
    isFeatured: product.isFeatured,
    isPublished: product.isPublished,
    ratingAverage: Number(product.ratingAverage),
    reviewCount: product.reviewCount,
    translations: product.translations ?? null,
    category: product.category,
    images: product.images,
    variants: product.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      size: v.size,
      color: v.color,
      colorHex: v.colorHex,
      material: v.material,
      priceOverride: v.priceOverride !== null ? Number(v.priceOverride) : null,
      stock: v.inventory?.quantity ?? 0,
      lowStockThreshold: v.inventory?.lowStockThreshold ?? 5,
    })),
    createdAt: product.createdAt.toISOString(),
  };
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly productInclude = {
    category: {
      select: {
        id: true,
        name: true,
        slug: true,
        translations: true,
        parent: { select: { id: true, name: true, slug: true, translations: true } },
      },
    },
    images: { orderBy: { sortOrder: 'asc' as const } },
    variants: {
      orderBy: { createdAt: 'asc' as const },
      include: { inventory: true },
    },
  };

  async list(query: ProductQueryDto, includeUnpublished = false) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 12, 50);
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {};
    if (!includeUnpublished) {
      where.isPublished = true;
    }

    if (query.q) {
      const q = query.q.trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { shortDescription: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { material: { contains: q, mode: 'insensitive' } },
        { collectionTag: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (query.category) {
      const catSlug = query.category.toLowerCase();
      if (catSlug === 'new-arrivals') {
        where.isNewArrival = true;
      } else if (catSlug === 'sale') {
        where.salePrice = { not: null };
      } else {
        const cat = await this.prisma.category.findUnique({
          where: { slug: catSlug },
          include: { children: { select: { id: true } } },
        });
        if (cat) {
          const categoryIds = [cat.id, ...cat.children.map((c) => c.id)];
          where.categoryId = { in: categoryIds };
        } else {
          where.category = { slug: catSlug };
        }
      }
    }

    if (query.collection) {
      const col = query.collection.toLowerCase();
      if (col === 'new-arrivals') where.isNewArrival = true;
      else if (col === 'trending') where.isTrending = true;
      else if (col === 'best-sellers') where.isBestSeller = true;
      else if (col === 'sale') where.salePrice = { not: null };
      else if (col === 'featured') where.isFeatured = true;
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.basePrice = {
        ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
        ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
      };
    }

    if (query.size || query.color || query.inStockOnly) {
      where.variants = {
        some: {
          ...(query.size ? { size: { equals: query.size, mode: 'insensitive' } } : {}),
          ...(query.color ? { color: { contains: query.color, mode: 'insensitive' } } : {}),
          ...(query.inStockOnly ? { inventory: { quantity: { gt: 0 } } } : {}),
        },
      };
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' };
    switch (query.sort) {
      case 'price-asc':
        orderBy = { basePrice: 'asc' };
        break;
      case 'price-desc':
        orderBy = { basePrice: 'desc' };
        break;
      case 'rating':
        orderBy = { ratingAverage: 'desc' };
        break;
      case 'popular':
        orderBy = { isBestSeller: 'desc' };
        break;
      default:
        orderBy = { createdAt: 'desc' };
    }

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        include: this.productInclude,
        orderBy,
        skip,
        take: limit,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items: items.map(serializeProduct),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async search(q: string, limit = 12) {
    return this.list({ q, limit, page: 1 });
  }

  async findByIdOrSlug(idOrSlug: string) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);
    const product = await this.prisma.product.findFirst({
      where: isUuid ? { id: idOrSlug } : { slug: idOrSlug },
      include: {
        ...this.productInclude,
        reviews: {
          where: { isApproved: true },
          orderBy: { createdAt: 'desc' },
          include: { user: { select: { firstName: true, lastName: true } } },
        },
      },
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    return {
      ...serializeProduct(product),
      reviews: product.reviews.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }
}
