import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';
import { CurrentUser, Public } from '../../common/decorators/auth.decorators';
import { PrismaService } from '../../prisma/prisma.service';

export class CreateReviewDto {
  @ApiProperty()
  @IsUUID()
  productId!: string;

  @ApiProperty({ minimum: 1, maximum: 5 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty()
  @IsString()
  comment!: string;
}

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForProduct(productId: string) {
    return this.prisma.review.findMany({
      where: { productId, isApproved: true },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { firstName: true, lastName: true } } },
    });
  }

  async upsertReview(userId: string, dto: CreateReviewDto) {
    const product = await this.prisma.product.findUnique({ where: { id: dto.productId } });
    if (!product) throw new NotFoundException('Product not found');

    const purchased = await this.prisma.orderItem.findFirst({
      where: {
        productId: dto.productId,
        order: { userId },
      },
    });

    const review = await this.prisma.review.upsert({
      where: { productId_userId: { productId: dto.productId, userId } },
      update: {
        rating: dto.rating,
        title: dto.title?.trim(),
        comment: dto.comment.trim(),
        isVerifiedPurchase: Boolean(purchased),
      },
      create: {
        productId: dto.productId,
        userId,
        rating: dto.rating,
        title: dto.title?.trim(),
        comment: dto.comment.trim(),
        isVerifiedPurchase: Boolean(purchased),
      },
      include: { user: { select: { firstName: true, lastName: true } } },
    });

    const stats = await this.prisma.review.aggregate({
      where: { productId: dto.productId, isApproved: true },
      _avg: { rating: true },
      _count: true,
    });

    await this.prisma.product.update({
      where: { id: dto.productId },
      data: {
        ratingAverage: stats._avg.rating ?? 0,
        reviewCount: stats._count,
      },
    });

    return review;
  }
}

@ApiTags('Reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Public()
  @Get('product/:productId')
  listForProduct(@Param('productId') productId: string) {
    return this.reviewsService.listForProduct(productId);
  }

  @ApiBearerAuth()
  @Post()
  upsertReview(@CurrentUser('id') userId: string, @Body() dto: CreateReviewDto) {
    return this.reviewsService.upsertReview(userId, dto);
  }
}

@Module({
  controllers: [ReviewsController],
  providers: [ReviewsService],
})
export class ReviewsModule {}
