import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Public } from '../../common/decorators/auth.decorators';
import { CancelOrderDto, CreateOrderDto, PreviewCouponDto } from './dto/orders.dto';
import { OrdersService } from './orders.service';

@ApiTags('Orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Public()
  @Post('preview-coupon')
  previewCoupon(@Body() dto: PreviewCouponDto) {
    return this.ordersService.previewCoupon(dto.code, dto.subtotal);
  }

  @Public()
  @Get('track/:orderNumber')
  trackOrder(@Param('orderNumber') orderNumber: string) {
    return this.ordersService.trackOrder(orderNumber);
  }

  @ApiBearerAuth()
  @Post()
  createOrder(@CurrentUser('id') userId: string, @Body() dto: CreateOrderDto) {
    return this.ordersService.createOrder(userId, dto);
  }

  @ApiBearerAuth()
  @Get()
  listMyOrders(@CurrentUser('id') userId: string) {
    return this.ordersService.listMyOrders(userId);
  }

  @ApiBearerAuth()
  @Get(':id')
  getMyOrder(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.ordersService.getMyOrder(userId, id);
  }

  @ApiBearerAuth()
  @Post(':id/cancel')
  cancelMyOrder(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: CancelOrderDto,
  ) {
    return this.ordersService.cancelMyOrder(userId, id, dto.reason);
  }
}
