import {
  BookingStatus,
  BookingType,
  CouponType,
  NotificationType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  RoleName,
  ShipmentStatus,
  StockMovementType,
} from './enums';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type LocalizedCopyMap = Record<
  string,
  { name?: string; description?: string; shortDescription?: string }
>;

export interface UserSummary {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  role: RoleName;
  isActive: boolean;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: UserSummary;
  tokens: AuthTokens;
}

export interface AddressDto {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface CategoryDto {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  parentId?: string | null;
  sortOrder: number;
  isActive: boolean;
  translations?: LocalizedCopyMap | null;
  children?: CategoryDto[];
  _count?: { products: number };
}

export interface ProductImageDto {
  id: string;
  url: string;
  altText?: string | null;
  isPrimary: boolean;
  sortOrder: number;
}

export interface ProductVariantDto {
  id: string;
  sku: string;
  size: string;
  color: string;
  colorHex?: string | null;
  material?: string | null;
  priceOverride?: number | null;
  stock: number;
  lowStockThreshold: number;
}

export interface ProductDto {
  id: string;
  name: string;
  slug: string;
  shortDescription?: string | null;
  description: string;
  basePrice: number;
  salePrice?: number | null;
  material?: string | null;
  careInstructions?: string | null;
  collectionTag?: string | null;
  isNewArrival: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  isFeatured: boolean;
  isPublished: boolean;
  ratingAverage: number;
  reviewCount: number;
  translations?: LocalizedCopyMap | null;
  category: {
    id: string;
    name: string;
    slug: string;
    translations?: LocalizedCopyMap | null;
    parent?: { id: string; name: string; slug: string; translations?: LocalizedCopyMap | null } | null;
  };
  images: ProductImageDto[];
  variants: ProductVariantDto[];
  createdAt: string;
}

export interface CartItemDto {
  id: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  variant: ProductVariantDto & {
    product: {
      id: string;
      name: string;
      slug: string;
      basePrice: number;
      salePrice?: number | null;
      translations?: LocalizedCopyMap | null;
      images: ProductImageDto[];
    };
  };
}

export interface CartDto {
  id: string;
  items: CartItemDto[];
  subtotal: number;
  itemCount: number;
}

export interface OrderItemDto {
  id: string;
  productId: string;
  variantId: string;
  productName: string;
  variantLabel: string;
  sku: string;
  imageUrl?: string | null;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface ShipmentDto {
  id: string;
  status: ShipmentStatus;
  carrier?: string | null;
  trackingNumber?: string | null;
  estimatedDelivery?: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
}

export interface PaymentDto {
  id: string;
  method: PaymentMethod;
  status: PaymentStatus;
  provider: string;
  providerOrderId?: string | null;
  providerPaymentId?: string | null;
  amount: number;
  currency: string;
  paidAt?: string | null;
}

export interface OrderDto {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  taxAmount: number;
  totalAmount: number;
  couponCode?: string | null;
  shippingAddress: Record<string, string>;
  notes?: string | null;
  items: OrderItemDto[];
  payment?: PaymentDto | null;
  shipment?: ShipmentDto | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingDto {
  id: string;
  bookingNumber: string;
  type: BookingType;
  status: BookingStatus;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  preferredDate: string;
  assignedDate?: string | null;
  garmentCategory?: string | null;
  measurementsNotes?: string | null;
  customizationNotes?: string | null;
  adminNotes?: string | null;
  createdAt: string;
}

export interface ReviewDto {
  id: string;
  productId?: string;
  rating: number;
  title?: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  isApproved?: boolean;
  user: { firstName: string; lastName: string };
  product?: { id: string; name: string; slug: string };
  createdAt: string;
}

export interface CouponDto {
  id: string;
  code: string;
  description?: string | null;
  type: CouponType;
  value: number;
  minOrderAmount?: number | null;
  maxDiscount?: number | null;
  usageLimit?: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt?: string | null;
}

export interface NotificationDto {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  linkUrl?: string | null;
  createdAt: string;
}

export interface StockMovementDto {
  id: string;
  type: StockMovementType;
  quantityDelta: number;
  previousStock: number;
  newStock: number;
  reason?: string | null;
  createdAt: string;
  variant: {
    id: string;
    sku: string;
    size: string;
    color: string;
    product: { id: string; name: string };
  };
}

export interface AdminDashboardDto {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    pendingOrders: number;
    lowStockCount: number;
  };
  revenueSeries: Array<{ date: string; revenue: number; orders: number }>;
  bestSellingProducts: Array<{
    productId: string;
    name: string;
    slug: string;
    unitsSold: number;
    revenue: number;
    imageUrl?: string | null;
  }>;
  lowStockProducts: Array<{
    variantId: string;
    productId: string;
    productName: string;
    sku: string;
    size: string;
    color: string;
    stock: number;
    threshold: number;
  }>;
  recentOrders: OrderDto[];
}
