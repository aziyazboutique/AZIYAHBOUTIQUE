import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Public } from '../../common/decorators/auth.decorators';
import { OptionalJwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CartService } from './cart.service';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart.dto';

@ApiTags('Cart')
@Public()
@UseGuards(OptionalJwtAuthGuard)
@ApiHeader({ name: 'x-cart-session', required: false })
@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  getCart(
    @CurrentUser('id') userId?: string,
    @Headers('x-cart-session') sessionToken?: string,
  ) {
    return this.cartService.getOrCreateCart(userId, sessionToken);
  }

  @Post('items')
  addItem(
    @Body() dto: AddCartItemDto,
    @CurrentUser('id') userId?: string,
    @Headers('x-cart-session') sessionToken?: string,
  ) {
    return this.cartService.addItem(dto.variantId, dto.quantity, userId, sessionToken);
  }

  @Patch('items/:itemId')
  updateItem(
    @Param('itemId') itemId: string,
    @Body() dto: UpdateCartItemDto,
    @CurrentUser('id') userId?: string,
    @Headers('x-cart-session') sessionToken?: string,
  ) {
    return this.cartService.updateItem(itemId, dto.quantity, userId, sessionToken);
  }

  @Delete('items/:itemId')
  removeItem(
    @Param('itemId') itemId: string,
    @CurrentUser('id') userId?: string,
    @Headers('x-cart-session') sessionToken?: string,
  ) {
    return this.cartService.removeItem(itemId, userId, sessionToken);
  }

  @Delete()
  clearCart(
    @CurrentUser('id') userId?: string,
    @Headers('x-cart-session') sessionToken?: string,
  ) {
    return this.cartService.clearCart(userId, sessionToken);
  }

  @ApiBearerAuth()
  @Post('merge')
  mergeGuestCart(
    @CurrentUser('id') userId: string,
    @Headers('x-cart-session') sessionToken: string,
  ) {
    return this.cartService.mergeGuestCart(userId, sessionToken);
  }
}
