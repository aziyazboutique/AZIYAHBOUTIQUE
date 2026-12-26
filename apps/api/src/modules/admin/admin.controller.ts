import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { OrderStatus, RoleName, NotificationType } from '@prisma/client';
import { AuthenticatedUser, CurrentUser, Roles } from '../../common/decorators/auth.decorators';
import { AdminService } from './admin.service';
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
  UpdateSettingDto,
} from './dto/admin.dto';

@ApiTags('Admin')
@ApiBearerAuth()
@Roles(RoleName.ADMIN, RoleName.MANAGER)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  getDashboard() {
    return this.adminService.getDashboard();
  }

  @Get('products')
  listProducts() {
    return this.adminService.listProducts();
  }

  @Post('products')
  createProduct(@CurrentUser() actor: AuthenticatedUser, @Body() dto: CreateProductDto) {
    return this.adminService.createProduct(actor, dto);
  }

  @Patch('products/:id')
  updateProduct(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.adminService.updateProduct(actor, id, dto);
  }

  @Delete('products/:id')
  deleteProduct(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string) {
    return this.adminService.deleteProduct(actor, id);
  }

  @Get('categories')
  listCategories() {
    return this.adminService.listCategories();
  }

  @Post('categories')
  createCategory(@CurrentUser() actor: AuthenticatedUser, @Body() dto: AdminCategoryDto) {
    return this.adminService.createCategory(actor, dto);
  }

  @Patch('categories/:id')
  updateCategory(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: Partial<AdminCategoryDto>,
  ) {
    return this.adminService.updateCategory(actor, id, dto);
  }

  @Delete('categories/:id')
  deleteCategory(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string) {
    return this.adminService.deleteCategory(actor, id);
  }

  @Get('orders')
  listOrders(@Query('status') status?: OrderStatus) {
    return this.adminService.listOrders(status);
  }

  @Patch('orders/:id/status')
  updateOrderStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.adminService.updateOrderStatus(actor, id, dto);
  }

  @Get('orders/:id/invoice')
  getOrderInvoice(@Param('id') id: string) {
    return this.adminService.getOrderInvoice(id);
  }

  @Get('inventory')
  listInventory() {
    return this.adminService.listInventory();
  }

  @Post('inventory/adjust')
  adjustInventory(@CurrentUser() actor: AuthenticatedUser, @Body() dto: AdjustInventoryDto) {
    return this.adminService.adjustInventory(actor, dto);
  }

  @Get('inventory/movements')
  listStockMovements() {
    return this.adminService.listStockMovements();
  }

  @Get('customers')
  listCustomers() {
    return this.adminService.listCustomers();
  }

  @Get('customers/:id')
  getCustomer(@Param('id') id: string) {
    return this.adminService.getCustomerDetails(id);
  }

  @Patch('customers/:id')
  updateCustomer(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateCustomerDto,
  ) {
    return this.adminService.updateCustomer(actor, id, dto);
  }

  @Get('bookings')
  listBookings() {
    return this.adminService.listBookings();
  }

  @Patch('bookings/:id')
  updateBooking(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateBookingDto,
  ) {
    return this.adminService.updateBooking(actor, id, dto);
  }

  @Get('coupons')
  listCoupons() {
    return this.adminService.listCoupons();
  }

  @Post('coupons')
  createCoupon(@CurrentUser() actor: AuthenticatedUser, @Body() dto: AdminCouponDto) {
    return this.adminService.createCoupon(actor, dto);
  }

  @Patch('coupons/:id')
  updateCoupon(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: Partial<AdminCouponDto>,
  ) {
    return this.adminService.updateCoupon(actor, id, dto);
  }

  @Delete('coupons/:id')
  deleteCoupon(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string) {
    return this.adminService.deleteCoupon(actor, id);
  }

  @Get('banners')
  listBanners() {
    return this.adminService.listBanners();
  }

  @Post('banners')
  createBanner(@CurrentUser() actor: AuthenticatedUser, @Body() dto: AdminBannerDto) {
    return this.adminService.createBanner(actor, dto);
  }

  @Patch('banners/:id')
  updateBanner(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: Partial<AdminBannerDto>,
  ) {
    return this.adminService.updateBanner(actor, id, dto);
  }

  @Delete('banners/:id')
  deleteBanner(@CurrentUser() actor: AuthenticatedUser, @Param('id') id: string) {
    return this.adminService.deleteBanner(actor, id);
  }

  @Get('newsletter')
  listNewsletter() {
    return this.adminService.listNewsletterSubscribers();
  }

  @Get('analytics')
  getAnalytics() {
    return this.adminService.getAnalytics();
  }

  @Get('settings')
  getSettings() {
    return this.adminService.getSettings();
  }

  @Patch('settings/:key')
  @Roles(RoleName.ADMIN)
  updateSetting(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('key') key: string,
    @Body() dto: UpdateSettingDto,
  ) {
    return this.adminService.updateSetting(actor, key, dto.value);
  }

  @Get('audit-logs')
  listAuditLogs() {
    return this.adminService.listAuditLogs();
  }

  @Get('reviews')
  listReviews() {
    return this.adminService.listReviews();
  }

  @Patch('reviews/:id')
  moderateReview(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: { isApproved: boolean },
  ) {
    return this.adminService.moderateReview(actor, id, Boolean(body.isApproved));
  }

  @Get('notifications')
  listNotifications() {
    return this.adminService.listAllNotifications();
  }

  @Post('notifications/broadcast')
  broadcastNotification(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() body: { title: string; message: string; type?: NotificationType; linkUrl?: string },
  ) {
    return this.adminService.broadcastNotification(actor, body);
  }
}
