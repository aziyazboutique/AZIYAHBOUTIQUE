import { Body, Controller, Get, Injectable, Module, Post } from '@nestjs/common';
import { ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';
import { Public } from '../../common/decorators/auth.decorators';
import { PrismaService } from '../../prisma/prisma.service';
import { serializeProduct } from '../products/products.service';

export class NewsletterDto {
  @ApiProperty()
  @IsEmail()
  email!: string;
}

@Injectable()
export class StorefrontService {
  constructor(private readonly prisma: PrismaService) {}

  async getHomeData() {
    const productInclude = {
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
      variants: { include: { inventory: true } },
    };

    const [banners, categories, newArrivals, trending, bestSellers, testimonials, storeSettings] =
      await Promise.all([
        this.prisma.banner.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        }),
        this.prisma.category.findMany({
          where: { parentId: null, isActive: true },
          orderBy: { sortOrder: 'asc' },
          include: {
            children: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
          },
        }),
        this.prisma.product.findMany({
          where: { isPublished: true, isNewArrival: true },
          include: productInclude,
          orderBy: { createdAt: 'desc' },
          take: 8,
        }),
        this.prisma.product.findMany({
          where: { isPublished: true, isTrending: true },
          include: productInclude,
          orderBy: { createdAt: 'desc' },
          take: 8,
        }),
        this.prisma.product.findMany({
          where: { isPublished: true, isBestSeller: true },
          include: productInclude,
          orderBy: { ratingAverage: 'desc' },
          take: 8,
        }),
        this.prisma.review.findMany({
          where: { isApproved: true },
          orderBy: { createdAt: 'desc' },
          take: 6,
          include: {
            user: { select: { firstName: true, lastName: true } },
            product: { select: { id: true, name: true, slug: true } },
          },
        }),
        this.prisma.storeSetting.findMany(),
      ]);

    return {
      banners,
      categories,
      newArrivals: newArrivals.map(serializeProduct),
      trending: trending.map(serializeProduct),
      bestSellers: bestSellers.map(serializeProduct),
      testimonials: testimonials.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      })),
      settings: Object.fromEntries(storeSettings.map((s) => [s.key, s.value])),
    };
  }

  async subscribeNewsletter(email: string) {
    const normalized = email.trim().toLowerCase();
    await this.prisma.newsletterSubscriber.upsert({
      where: { email: normalized },
      update: { isActive: true },
      create: { email: normalized, isActive: true },
    });
    return { subscribed: true, email: normalized };
  }
}

@ApiTags('Storefront')
@Controller('storefront')
export class StorefrontController {
  constructor(private readonly storefrontService: StorefrontService) {}

  @Public()
  @Get('home')
  getHomeData() {
    return this.storefrontService.getHomeData();
  }

  @Public()
  @Post('newsletter')
  subscribe(@Body() dto: NewsletterDto) {
    return this.storefrontService.subscribeNewsletter(dto.email);
  }
}

@Module({
  controllers: [StorefrontController],
  providers: [StorefrontService],
})
export class StorefrontModule {}
