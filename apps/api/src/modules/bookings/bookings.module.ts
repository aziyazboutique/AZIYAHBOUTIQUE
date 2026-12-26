import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { BookingType } from '@prisma/client';
import { IsDateString, IsEmail, IsEnum, IsOptional, IsString } from 'class-validator';
import * as crypto from 'crypto';
import { CurrentUser, Public } from '../../common/decorators/auth.decorators';
import { OptionalJwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PrismaService } from '../../prisma/prisma.service';

export class CreateBookingDto {
  @ApiProperty({ enum: BookingType })
  @IsEnum(BookingType)
  type!: BookingType;

  @ApiProperty()
  @IsString()
  customerName!: string;

  @ApiProperty()
  @IsEmail()
  customerEmail!: string;

  @ApiProperty()
  @IsString()
  customerPhone!: string;

  @ApiProperty()
  @IsDateString()
  preferredDate!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  garmentCategory?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  measurementsNotes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customizationNotes?: string;
}

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateBookingDto, userId?: string) {
    const bookingNumber = `BKG-${new Date().getFullYear()}-${crypto.randomInt(100, 999)}`;
    return this.prisma.booking.create({
      data: {
        bookingNumber,
        userId: userId ?? null,
        type: dto.type,
        customerName: dto.customerName.trim(),
        customerEmail: dto.customerEmail.toLowerCase(),
        customerPhone: dto.customerPhone.trim(),
        preferredDate: new Date(dto.preferredDate),
        garmentCategory: dto.garmentCategory?.trim(),
        measurementsNotes: dto.measurementsNotes?.trim(),
        customizationNotes: dto.customizationNotes?.trim(),
      },
    });
  }

  async listMine(userId: string) {
    return this.prisma.booking.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }
}

@ApiTags('Bookings')
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Post()
  create(@Body() dto: CreateBookingDto, @CurrentUser('id') userId?: string) {
    return this.bookingsService.create(dto, userId);
  }

  @ApiBearerAuth()
  @Get('me')
  listMine(@CurrentUser('id') userId: string) {
    return this.bookingsService.listMine(userId);
  }
}

@Module({
  controllers: [BookingsController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
